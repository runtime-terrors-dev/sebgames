import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';
import { TokoVoucherService } from '@/lib/tokovoucher';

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

    const balance = await api.checkBalance();

    return NextResponse.json(balance);

  } catch (error) {
    console.error('Check balance error:', error);
    return NextResponse.json(
      { error: 'Failed to check balance' },
      { status: 500 }
    );
  }
}
