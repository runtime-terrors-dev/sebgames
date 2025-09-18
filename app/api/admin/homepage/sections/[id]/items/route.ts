import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Verify admin authentication
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any;
      if (decoded.role !== 'admin') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    } catch (jwtError) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { operatorId } = await request.json();

    if (!operatorId) {
      return NextResponse.json(
        { error: 'Operator ID is required' },
        { status: 400 }
      );
    }

    // Check if operator exists
    const operator = await prisma.gameOperator.findUnique({
      where: { id: operatorId }
    });

    if (!operator) {
      return NextResponse.json(
        { error: 'Operator not found' },
        { status: 404 }
      );
    }

    // Check if section exists
    const section = await prisma.homepageSection.findUnique({
      where: { id: params.id }
    });

    if (!section) {
      return NextResponse.json(
        { error: 'Section not found' },
        { status: 404 }
      );
    }

    // Check if operator is already in this section
    const existingItem = await prisma.homepageSectionItem.findUnique({
      where: {
        sectionId_operatorId: {
          sectionId: params.id,
          operatorId: operatorId
        }
      }
    });

    if (existingItem) {
      return NextResponse.json(
        { error: 'Operator is already in this section' },
        { status: 400 }
      );
    }

    // Get the next order number for this section
    const lastItem = await prisma.homepageSectionItem.findFirst({
      where: { sectionId: params.id },
      orderBy: { order: 'desc' }
    });
    const nextOrder = (lastItem?.order || 0) + 1;

    const item = await prisma.homepageSectionItem.create({
      data: {
        sectionId: params.id,
        operatorId: operatorId,
        order: nextOrder
      },
      include: {
        operator: true
      }
    });

    return NextResponse.json(item);
  } catch (error) {
    console.error('Error adding operator to section:', error);
    return NextResponse.json(
      { error: 'Failed to add operator to section' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Verify admin authentication
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any;
      if (decoded.role !== 'admin') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    } catch (jwtError) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { operatorId } = await request.json();

    if (!operatorId) {
      return NextResponse.json(
        { error: 'Operator ID is required' },
        { status: 400 }
      );
    }

    await prisma.homepageSectionItem.deleteMany({
      where: {
        sectionId: params.id,
        operatorId: operatorId
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error removing operator from section:', error);
    return NextResponse.json(
      { error: 'Failed to remove operator from section' },
      { status: 500 }
    );
  }
}
