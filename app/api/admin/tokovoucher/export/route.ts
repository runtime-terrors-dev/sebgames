import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TokoVoucherService } from '@/lib/tokovoucher';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const format = searchParams.get('format') as 'json' | 'csv' || 'json';

    if (!startDate || !endDate) {
      return NextResponse.json({ error: 'Missing startDate or endDate parameters' }, { status: 400 });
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

    const result = await tokoVoucher.exportTransactionHistory(startDate, endDate, format);

    if (format === 'csv') {
      return new NextResponse(result, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="transactions-${startDate}-to-${endDate}.csv"`
        }
      });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error exporting transaction history:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
