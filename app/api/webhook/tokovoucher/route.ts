import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const authHeader = request.headers.get('x-tokovoucher-authorization');

    if (!authHeader) {
      return NextResponse.json({ error: 'Missing authorization header' }, { status: 401 });
    }

    // Get the configuration
    const config = await prisma.tokoVoucherConfig.findFirst({
      where: { isActive: true }
    });

    if (!config) {
      return NextResponse.json({ error: 'Configuration not found' }, { status: 404 });
    }

    // Verify signature
    const expectedSignature = crypto
      .createHash('md5')
      .update(`${config.memberCode}:${config.secretKey}:${body.ref_id}`)
      .digest('hex');

    if (authHeader !== expectedSignature) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    // Update transaction status
    const transaction = await prisma.transaction.findUnique({
      where: { refId: body.ref_id }
    });

    if (transaction) {
      await prisma.transaction.update({
        where: { id: transaction.id },
        data: {
          trxId: body.trx_id || transaction.trxId,
          status: body.status === 'sukses' ? 'SUKSES' : 
                  body.status === 'gagal' ? 'GAGAL' : 'PENDING',
          sn: body.sn || transaction.sn,
          message: body.message || transaction.message,
          amount: body.price || transaction.amount
        }
      });
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const refId = searchParams.get('ref_id');
    const status = searchParams.get('status');
    const trxId = searchParams.get('trx_id');
    const sn = searchParams.get('sn');
    const message = searchParams.get('message');
    const price = searchParams.get('price');

    if (!refId) {
      return NextResponse.json({ error: 'Missing ref_id' }, { status: 400 });
    }

    // Update transaction status
    const transaction = await prisma.transaction.findUnique({
      where: { refId }
    });

    if (transaction) {
      await prisma.transaction.update({
        where: { id: transaction.id },
        data: {
          trxId: trxId || transaction.trxId,
          status: status === 'sukses' ? 'SUKSES' : 
                  status === 'gagal' ? 'GAGAL' : 'PENDING',
          sn: sn || transaction.sn,
          message: message || transaction.message,
          amount: price ? parseFloat(price) : transaction.amount
        }
      });
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Webhook GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
