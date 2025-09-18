import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TokoVoucherService } from '@/lib/tokovoucher';

export async function POST(request: NextRequest) {
  try {
    const { refId, productCode, target, serverId } = await request.json();

    if (!refId || !productCode || !target) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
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

    const result = await tokoVoucher.createTransactionGET(refId, productCode, target, serverId);

    // Save transaction to database
    await prisma.transaction.create({
      data: {
        refId,
        productCode,
        target,
        serverId: serverId || '',
        amount: result.price || 0,
        status: (result.status === 'sukses' ? 'SUKSES' : result.status === 'gagal' ? 'GAGAL' : 'PENDING') as 'PENDING' | 'SUKSES' | 'GAGAL' | 'CANCELLED',
        sn: result.sn || '',
        message: result.message || '',
        trxId: result.trx_id || '',
        userId: 'system' // You might want to get this from auth
      }
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error creating GET transaction:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
