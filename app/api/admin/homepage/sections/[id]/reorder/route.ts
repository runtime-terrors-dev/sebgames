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

    const { itemIds } = await request.json();

    if (!Array.isArray(itemIds)) {
      return NextResponse.json(
        { error: 'Item IDs must be an array' },
        { status: 400 }
      );
    }

    // Update the order of items
    const updatePromises = itemIds.map((itemId: string, index: number) =>
      prisma.homepageSectionItem.update({
        where: { id: itemId },
        data: { order: index + 1 }
      })
    );

    await Promise.all(updatePromises);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error reordering section items:', error);
    return NextResponse.json(
      { error: 'Failed to reorder section items' },
      { status: 500 }
    );
  }
}
