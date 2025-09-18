import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TokoVoucherService } from '@/lib/tokovoucher';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  try {
    // Authentication check
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const token = authHeader.substring(7);
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any;
      if (decoded.role !== 'admin') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    } catch (jwtError) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { productId, productCode, playerId, serverId, amount } = await request.json();

    if (!productId || !productCode || !playerId || !amount) {
      return NextResponse.json({ 
        error: 'Missing required fields: productId, productCode, playerId, amount' 
      }, { status: 400 });
    }

    // Get TokoVoucher configuration
    const config = await prisma.tokoVoucherConfig.findFirst({
      where: { isActive: true }
    });

    if (!config) {
      return NextResponse.json({ error: 'TokoVoucher not configured' }, { status: 400 });
    }

    // Generate unique reference ID
    const refId = `TX${Date.now()}${Math.random().toString(36).substr(2, 9)}`;

    // Create transaction record in database
    const transaction = await prisma.transaction.create({
      data: {
        userId: null, // Admin transactions don't require a user
        gameProductId: productId,
        refId: refId,
        productCode: productCode,
        target: playerId,
        serverId: serverId || '',
        amount: amount,
        status: 'PENDING'
      }
    });

    try {
      // Initialize TokoVoucher service
      const tokoVoucher = new TokoVoucherService({
        memberCode: config.memberCode,
        secretKey: config.secretKey
      });

      // Process transaction with TokoVoucher
      const transactionResponse = await tokoVoucher.createTransaction({
        ref_id: refId,
        produk: productCode,
        tujuan: serverId ? `${playerId}:${serverId}` : playerId,
        server_id: serverId || ''
      });

      // Update transaction status based on response
      let newStatus = 'PENDING';
      let message = '';
      let sn = '';

      if (transactionResponse.status === 'sukses') {
        newStatus = 'SUKSES';
        message = transactionResponse.message || 'Transaction successful';
        sn = transactionResponse.sn || '';
      } else if (transactionResponse.status === 'gagal') {
        newStatus = 'GAGAL';
        message = transactionResponse.message || 'Transaction failed';
      } else if (transactionResponse.status === 'pending') {
        newStatus = 'PENDING';
        message = transactionResponse.message || 'Transaction pending';
      } else if (String(transactionResponse.status) === '0') {
        newStatus = 'GAGAL';
        message = transactionResponse.error_msg || 'Transaction failed';
      }

      // Update transaction in database
      const updatedTransaction = await prisma.transaction.update({
        where: { id: transaction.id },
        data: {
          status: newStatus as any,
          trxId: transactionResponse.trx_id || null,
          sn: sn,
          message: message
        }
      });

      return NextResponse.json({
        success: true,
        refId: refId,
        trxId: transactionResponse.trx_id,
        status: newStatus,
        message: message,
        sn: sn,
        transaction: updatedTransaction
      });

    } catch (tokoVoucherError) {
      console.error('TokoVoucher API error:', tokoVoucherError);
      
      // Update transaction as failed
      await prisma.transaction.update({
        where: { id: transaction.id },
        data: {
          status: 'GAGAL',
          message: 'TokoVoucher API error'
        }
      });

      return NextResponse.json({
        success: false,
        refId: refId,
        status: 'GAGAL',
        message: 'Failed to process transaction with TokoVoucher'
      }, { status: 500 });
    }

  } catch (error) {
    console.error('Error creating transaction:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    // Authentication check
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const token = authHeader.substring(7);
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any;
      if (decoded.role !== 'admin') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    } catch (jwtError) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const status = searchParams.get('status');

    // Build where clause
    const where: any = {};
    if (status) {
      where.status = status;
    }

    // Get transactions with pagination
    const transactions = await prisma.transaction.findMany({
      where,
      include: {
        gameProduct: {
          include: {
            operator: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit
    });

    // Get total count
    const totalCount = await prisma.transaction.count({ where });

    return NextResponse.json({
      transactions,
      pagination: {
        page,
        limit,
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching transactions:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
