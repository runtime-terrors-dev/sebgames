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

    const banks = await api.getBankList();

    return NextResponse.json(banks);

  } catch (error) {
    console.error('Get bank list error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch bank list' },
      { status: 500 }
    );
  }
}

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

    const { amount, bankCode, accountNumber, accountName } = await request.json();

    if (!amount || !bankCode || !accountNumber || !accountName) {
      return NextResponse.json(
        { error: 'All fields are required' },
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

    const result = await api.createBankTransfer(amount, bankCode, accountNumber, accountName);

    return NextResponse.json(result);

  } catch (error) {
    console.error('Create bank transfer error:', error);
    return NextResponse.json(
      { error: 'Failed to create bank transfer' },
      { status: 500 }
    );
  }
}
