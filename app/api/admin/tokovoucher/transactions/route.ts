import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';
import { TokoVoucherService } from '@/lib/tokovoucher';

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any;

    if (decoded.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const config = await prisma.tokoVoucherConfig.findFirst({
      where: { isActive: true }
    });

    if (!config) {
      return NextResponse.json({ error: 'TokoVoucher configuration not found' }, { status: 404 });
    }

    const { refId, productCode, target, serverId, userId } = await request.json();

    if (!refId || !productCode || !target || !userId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const api = new TokoVoucherService({
      memberCode: config.memberCode,
      secretKey: config.secretKey,
      webhookUrl: config.webhookUrl || undefined
    });

    // Create transaction in database first
    const transaction = await prisma.transaction.create({
      data: {
        userId,
        refId,
        productCode,
        target,
        serverId: serverId || null,
        amount: 0, // Will be updated from API response
        status: 'PENDING'
      }
    });

    // Process transaction with TokoVoucher
    const result = await api.createTransaction({
      ref_id: refId,
      produk: productCode,
      tujuan: target,
      server_id: serverId || ''
    });

    // Update transaction with API response
    await prisma.transaction.update({
      where: { id: transaction.id },
      data: {
        trxId: result.trx_id || null,
        amount: result.price || 0,
        status: result.status === 'sukses' ? 'SUKSES' : 
                result.status === 'gagal' ? 'GAGAL' : 'PENDING',
        sn: result.sn || null,
        message: result.message || null
      }
    });

    return NextResponse.json({
      ...result,
      transactionId: transaction.id
    });

  } catch (error) {
    console.error('Create transaction error:', error);
    return NextResponse.json(
      { error: 'Failed to create transaction' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any;

    if (decoded.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const refId = searchParams.get('refId');

    if (!refId) {
      return NextResponse.json(
        { error: 'Ref ID is required' },
        { status: 400 }
      );
    }

    const config = await prisma.tokoVoucherConfig.findFirst({
      where: { isActive: true }
    });

    if (!config) {
      return NextResponse.json({ error: 'TokoVoucher configuration not found' }, { status: 404 });
    }

    const api = new TokoVoucherService({
      memberCode: config.memberCode,
      secretKey: config.secretKey,
      webhookUrl: config.webhookUrl || undefined
    });

    const result = await api.checkTransactionStatus(refId);

    // Update transaction status in database
    const transaction = await prisma.transaction.findUnique({
      where: { refId }
    });

    if (transaction) {
      await prisma.transaction.update({
        where: { id: transaction.id },
        data: {
          trxId: result.trx_id || transaction.trxId,
          status: result.status === 'sukses' ? 'SUKSES' : 
                  result.status === 'gagal' ? 'GAGAL' : 'PENDING',
          sn: result.sn || transaction.sn,
          message: result.message || transaction.message
        }
      });
    }

    return NextResponse.json(result);

  } catch (error) {
    console.error('Check transaction status error:', error);
    return NextResponse.json(
      { error: 'Failed to check transaction status' },
      { status: 500 }
    );
  }
}
