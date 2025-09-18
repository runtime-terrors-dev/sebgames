import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TokoVoucherService } from '@/lib/tokovoucher';

export async function POST(request: NextRequest) {
  try {
    const { transactions } = await request.json();

    if (!transactions || !Array.isArray(transactions)) {
      return NextResponse.json({ error: 'Invalid transactions array' }, { status: 400 });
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

    const results = await tokoVoucher.createBulkTransactions(transactions);

    // Save all transactions to database
    const dbTransactions = results.map((result, index) => ({
      refId: result.ref_id,
      productCode: result.produk,
      target: transactions[index].target,
      serverId: transactions[index].serverId || '',
      amount: result.price || 0,
      status: (result.status === 'sukses' ? 'SUKSES' : result.status === 'gagal' ? 'GAGAL' : 'PENDING') as 'PENDING' | 'SUKSES' | 'GAGAL' | 'CANCELLED',
      sn: result.sn || '',
      message: result.message || '',
      trxId: result.trx_id || '',
      userId: 'system' // You might want to get this from auth
    }));

    await prisma.transaction.createMany({
      data: dbTransactions
    });

    return NextResponse.json({ results });
  } catch (error) {
    console.error('Error processing bulk transactions:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
