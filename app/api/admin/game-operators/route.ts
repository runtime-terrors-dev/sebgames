import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const operators = await prisma.gameOperator.findMany({
      include: {
        products: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return NextResponse.json(operators);
  } catch (error) {
    console.error('Error fetching game operators:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const {
      tokoVoucherId,
      originalName,
      customName,
      description,
      instructions,
      imageUrl,
      logoUrl,
      minCharacters,
      maxCharacters,
      categoryId
    } = await request.json();

    if (!tokoVoucherId || !originalName) {
      return NextResponse.json(
        { error: 'TokoVoucher ID and original name are required' },
        { status: 400 }
      );
    }

    console.log('Creating game operator with data:', {
      tokoVoucherId: tokoVoucherId.toString(),
      originalName,
      customName,
      imageUrl,
      logoUrl
    });

    const operator = await prisma.gameOperator.create({
      data: {
        tokoVoucherId: tokoVoucherId.toString(),
        originalName,
        customName,
        description,
        instructions,
        imageUrl,
        logoUrl,
        minCharacters,
        maxCharacters,
        categoryId
      },
      include: {
        products: true
      }
    });

    // Automatically fetch and store products from TokoVoucher
    try {
      const { TokoVoucherService } = await import('@/lib/tokovoucher');
      const config = await prisma.tokoVoucherConfig.findFirst({
        where: { isActive: true }
      });

      if (config) {
        const tokoVoucher = new TokoVoucherService({
          memberCode: config.memberCode,
          secretKey: config.secretKey
        });

        // Get products for this operator
        const productsResponse = await tokoVoucher.getProductsByType(tokoVoucherId.toString());
        
        if (productsResponse.status === 1 && productsResponse.data) {
          // Store products in database
          const createdProducts = await Promise.all(
            productsResponse.data.map((product: any) =>
              prisma.gameProduct.create({
                data: {
                  operatorId: operator.id,
                  tokoVoucherId: product.id.toString(),
                  code: product.code,
                  originalName: product.nama_produk,
                  categoryName: product.category_name,
                  jenisName: product.jenis_name,
                  price: product.price,
                  description: product.deskripsi,
                  status: product.status
                }
              })
            )
          );

          console.log(`Created ${createdProducts.length} products for operator ${operator.id}`);
        }
      }
    } catch (error) {
      console.error('Error fetching products for new operator:', error);
      // Don't fail the operator creation if products fail
    }

    // Fetch the operator with updated products
    const operatorWithProducts = await prisma.gameOperator.findUnique({
      where: { id: operator.id },
      include: {
        products: true
      }
    });

    console.log('Game operator created successfully:', operator.id);
    return NextResponse.json(operatorWithProducts);
  } catch (error) {
    console.error('Error creating game operator:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
