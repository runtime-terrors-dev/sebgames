import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const {
      customName,
      description,
      instructions,
      imageUrl
    } = await request.json();

    const operator = await prisma.gameOperator.update({
      where: { id: params.id },
      data: {
        customName,
        description,
        instructions,
        imageUrl
      },
      include: {
        products: true
      }
    });

    return NextResponse.json(operator);
  } catch (error) {
    console.error('Error updating game operator:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // First delete all associated products
    await prisma.gameProduct.deleteMany({
      where: { operatorId: params.id }
    });

    // Then delete the operator
    await prisma.gameOperator.delete({
      where: { id: params.id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting game operator:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
