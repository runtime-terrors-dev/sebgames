import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TokoVoucherService } from '@/lib/tokovoucher';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const operator = await prisma.gameOperator.findUnique({
      where: { id: params.id },
      include: {
        products: true
      }
    });

    if (!operator) {
      return NextResponse.json({ error: 'Operator not found' }, { status: 404 });
    }

    return NextResponse.json(operator.products);
  } catch (error) {
    console.error('Error fetching operator products:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { products } = await request.json();

    if (!Array.isArray(products)) {
      return NextResponse.json(
        { error: 'Products must be an array' },
        { status: 400 }
      );
    }

    // Create products for this operator
    const createdProducts = await Promise.all(
      products.map((product: any) =>
        prisma.gameProduct.create({
          data: {
            operatorId: params.id,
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

    return NextResponse.json(createdProducts);
  } catch (error) {
    console.error('Error creating operator products:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
