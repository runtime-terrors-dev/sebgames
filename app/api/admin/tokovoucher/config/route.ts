import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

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
      return NextResponse.json({ error: 'No configuration found' }, { status: 404 });
    }

    // Don't return the secret key for security
    return NextResponse.json({
      id: config.id,
      memberCode: config.memberCode,
      webhookUrl: config.webhookUrl,
      isActive: config.isActive,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt
    });

  } catch (error) {
    console.error('Get config error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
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

    const { memberCode, secretKey, webhookUrl } = await request.json();

    if (!memberCode) {
      return NextResponse.json(
        { error: 'Member code is required' },
        { status: 400 }
      );
    }

    // Deactivate existing configs
    await prisma.tokoVoucherConfig.updateMany({
      where: { isActive: true },
      data: { isActive: false }
    });

    // Use upsert to handle existing memberCode
    const updateData: any = {
      webhookUrl: webhookUrl || null,
      isActive: true,
      updatedAt: new Date()
    };
    
    // Only update secretKey if provided
    if (secretKey) {
      updateData.secretKey = secretKey;
    }
    
    const config = await prisma.tokoVoucherConfig.upsert({
      where: { memberCode },
      update: updateData,
      create: {
        memberCode,
        secretKey: secretKey || '', // Use provided secretKey or empty string
        webhookUrl: webhookUrl || null,
        isActive: true
      }
    });

    return NextResponse.json({
      id: config.id,
      memberCode: config.memberCode,
      webhookUrl: config.webhookUrl,
      isActive: config.isActive,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt
    });

  } catch (error) {
    console.error('Create config error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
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

    const { id, memberCode, secretKey, webhookUrl } = await request.json();

    if (!id) {
      return NextResponse.json(
        { error: 'Config ID is required' },
        { status: 400 }
      );
    }

    const config = await prisma.tokoVoucherConfig.update({
      where: { id },
      data: {
        memberCode,
        secretKey,
        webhookUrl: webhookUrl || null,
        updatedAt: new Date()
      }
    });

    return NextResponse.json({
      id: config.id,
      memberCode: config.memberCode,
      webhookUrl: config.webhookUrl,
      isActive: config.isActive,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt
    });

  } catch (error) {
    console.error('Update config error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
