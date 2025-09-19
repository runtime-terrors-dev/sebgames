import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const operatorId = searchParams.get('operatorId');

    if (!operatorId) {
      return NextResponse.json({ error: 'Operator ID required' }, { status: 400 });
    }

    // Get the game operator and its products
    const operator = await prisma.gameOperator.findUnique({
      where: { id: operatorId },
      include: { products: true }
    });

    if (!operator) {
      return NextResponse.json({ error: 'Operator not found' }, { status: 404 });
    }

    // Get all product overrides for this operator
    const overrides = await prisma.productOverride.findMany({
      where: { operatorId }
    });

    // Create a map of overrides by product ID
    const overrideMap = new Map(overrides.map(override => [override.productId, override]));

    // Process products and apply overrides
    const visibleProducts = operator.products
      .map(product => {
        const override = overrideMap.get(product.id);
        
        // If there's an override and it's set to not visible, exclude the product
        if (override && !override.isVisible) {
          return null;
        }

        // Apply override values if they exist
        return {
          ...product,
          displayName: override?.customName || product.originalName,
          displayPrice: override?.customPrice || product.price,
          hasOverride: Boolean(override),
          marginPercentage: override?.marginPercentage || 0
        };
      })
      .filter(product => product !== null) // Remove hidden products
      .filter(product => product.status === 1); // Only show active products

    return NextResponse.json({
      operator: {
        id: operator.id,
        name: operator.customName || operator.originalName,
        description: operator.description,
        imageUrl: operator.imageUrl,
        logoUrl: operator.logoUrl
      },
      products: visibleProducts
    });

  } catch (error) {
    console.error('Homepage products fetch error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
