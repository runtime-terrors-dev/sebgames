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

    const result = await tokoVoucher.createTransactionW38s(refId, productCode, target, serverId);

    // Parse the text response to extract transaction details
    const statusMatch = result.match(/status:(\w+)/i);
    const trxIdMatch = result.match(/TRXID:([A-Z0-9]+)/i);
    const priceMatch = result.match(/HRG:(\d+)/i);
    const saldoMatch = result.match(/SALDO:(\d+)/i);
    const snMatch = result.match(/SN:([^\.]+)/i);

    const status = statusMatch ? statusMatch[1].toLowerCase() : 'pending';
    const trxId = trxIdMatch ? trxIdMatch[1] : '';
    const price = priceMatch ? parseInt(priceMatch[1]) : 0;
    const saldo = saldoMatch ? parseInt(saldoMatch[1]) : 0;
    const sn = snMatch ? snMatch[1].trim() : '';

    // Save transaction to database
    await prisma.transaction.create({
      data: {
        refId,
        productCode,
        target,
        serverId: serverId || '',
        amount: price,
        status: (status === 'sukses' ? 'SUKSES' : status === 'gagal' ? 'GAGAL' : 'PENDING') as 'PENDING' | 'SUKSES' | 'GAGAL' | 'CANCELLED',
        sn,
        message: result,
        trxId,
        userId: 'system' // You might want to get this from auth
      }
    });

    return NextResponse.json({
      status,
      message: result,
      trx_id: trxId,
      price,
      sisa_saldo: saldo,
      sn
    });
  } catch (error) {
    console.error('Error creating W38s transaction:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
