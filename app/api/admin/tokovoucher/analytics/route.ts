import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TokoVoucherService } from '@/lib/tokovoucher';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') as 'daily' | 'weekly' | 'monthly' || 'daily';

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

    const result = await tokoVoucher.getTransactionAnalytics(period);

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching transaction analytics:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
