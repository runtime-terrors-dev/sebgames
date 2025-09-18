import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TokoVoucherService } from '@/lib/tokovoucher';

export async function POST(request: NextRequest) {
  try {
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

    const result = await tokoVoucher.rotateAPIKey();

    // Update the secret key in database
    if (result.status === 1 && result.data?.newSecretKey) {
      await prisma.tokoVoucherConfig.update({
        where: { id: config.id },
        data: { secretKey: result.data.newSecretKey }
      });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error rotating API key:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
