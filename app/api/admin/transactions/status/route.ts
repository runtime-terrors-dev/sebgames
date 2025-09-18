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

    const { refId } = await request.json();

    if (!refId) {
      return NextResponse.json({ error: 'refId is required' }, { status: 400 });
    }

    // Get transaction from database
    const transaction = await prisma.transaction.findUnique({
      where: { refId },
      include: {
        gameProduct: {
          include: {
            operator: true
          }
        }
      }
    });

    if (!transaction) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }

    // Get TokoVoucher configuration
    const config = await prisma.tokoVoucherConfig.findFirst({
      where: { isActive: true }
    });

    if (!config) {
      return NextResponse.json({ error: 'TokoVoucher not configured' }, { status: 400 });
    }

    try {
      // Initialize TokoVoucher service
      const tokoVoucher = new TokoVoucherService({
        memberCode: config.memberCode,
        secretKey: config.secretKey
      });

      // Check status with TokoVoucher
      const statusResponse = await tokoVoucher.checkStatus(refId);

      // Update transaction status based on response
      let newStatus = transaction.status;
      let message = transaction.message || '';
      let sn = transaction.sn || '';

      if (statusResponse.status === 'sukses') {
        newStatus = 'SUKSES';
        message = statusResponse.message || 'Transaction successful';
        sn = statusResponse.sn || '';
      } else if (statusResponse.status === 'gagal') {
        newStatus = 'GAGAL';
        message = statusResponse.message || 'Transaction failed';
      } else if (statusResponse.status === 'pending') {
        newStatus = 'PENDING';
        message = statusResponse.message || 'Transaction pending';
      } else if (String(statusResponse.status) === '0') {
        newStatus = 'GAGAL';
        message = statusResponse.error_msg || 'Transaction failed';
      }

      // Update transaction in database if status changed
      if (newStatus !== transaction.status) {
        await prisma.transaction.update({
          where: { id: transaction.id },
          data: {
            status: newStatus as any,
            trxId: statusResponse.trx_id || transaction.trxId,
            sn: sn,
            message: message
          }
        });
      }

      return NextResponse.json({
        refId: refId,
        trxId: statusResponse.trx_id || transaction.trxId,
        status: newStatus,
        message: message,
        sn: sn,
        price: statusResponse.price || transaction.amount,
        sisa_saldo: statusResponse.sisa_saldo
      });

    } catch (tokoVoucherError) {
      console.error('TokoVoucher status check error:', tokoVoucherError);
      
      return NextResponse.json({
        refId: refId,
        status: transaction.status,
        message: transaction.message || 'Status check failed',
        error: 'Failed to check status with TokoVoucher'
      }, { status: 500 });
    }

  } catch (error) {
    console.error('Error checking transaction status:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
