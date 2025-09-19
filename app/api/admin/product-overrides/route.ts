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

    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');
    const operatorId = searchParams.get('operatorId');

    if (productId) {
      // Get specific product override
      const override = await prisma.productOverride.findUnique({
        where: { productId }
      });
      return NextResponse.json(override);
    }

    if (operatorId) {
      // Get all overrides for an operator
      const overrides = await prisma.productOverride.findMany({
        where: { operatorId },
        orderBy: { updatedAt: 'desc' }
      });
      return NextResponse.json(overrides);
    }

    // Get all overrides
    const overrides = await prisma.productOverride.findMany({
      orderBy: { updatedAt: 'desc' }
    });
    return NextResponse.json(overrides);

  } catch (error) {
    console.error('Product overrides fetch error:', error);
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

    const {
      productId,
      productCode,
      operatorId,
      customName,
      customPrice,
      isVisible,
      originalPrice,
      originalName
    } = await request.json();

    // Calculate margin if custom price is provided
    let marginAmount = null;
    let marginPercentage = null;
    
    if (customPrice && originalPrice) {
      marginAmount = customPrice - originalPrice;
      marginPercentage = ((marginAmount / originalPrice) * 100);
    }

    const override = await prisma.productOverride.upsert({
      where: { productId },
      update: {
        customName,
        customPrice,
        isVisible,
        marginAmount,
        marginPercentage,
        updatedAt: new Date()
      },
      create: {
        productId,
        productCode,
        operatorId,
        customName,
        customPrice,
        isVisible,
        originalPrice,
        originalName,
        marginAmount,
        marginPercentage
      }
    });

    return NextResponse.json(override);

  } catch (error) {
    console.error('Product override save error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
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

    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');

    if (!productId) {
      return NextResponse.json({ error: 'Product ID required' }, { status: 400 });
    }

    await prisma.productOverride.delete({
      where: { productId }
    });

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Product override delete error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
