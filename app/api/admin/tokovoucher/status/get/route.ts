import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TokoVoucherService } from '@/lib/tokovoucher';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const refId = searchParams.get('refId');

    if (!refId) {
      return NextResponse.json({ error: 'Missing refId parameter' }, { status: 400 });
    }

    // Get TokoVoucher configuration
    const config = await prisma.tokoVoucherConfig.findFirst({
      where: { isActive: true }
    });

    if (!config) {
      return NextResponse.json({ error: 'TokoVoucher not configured' }, { status: 400 });
    }

    const tokoVoucher = new TokoVoucherService({
      memberCode: config.memberCode,
      secretKey: config.secretKey
    });

    const result = await tokoVoucher.checkTransactionStatusGET(refId);

    // Update transaction in database if found
    const existingTransaction = await prisma.transaction.findFirst({
      where: { refId }
    });

    if (existingTransaction) {
      await prisma.transaction.update({
        where: { id: existingTransaction.id },
        data: {
          status: result.status === 'sukses' ? 'SUKSES' : result.status === 'gagal' ? 'GAGAL' : 'PENDING',
          sn: result.sn || '',
          message: result.message || '',
          trxId: result.trx_id || existingTransaction.trxId
        }
      });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error checking transaction status:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
