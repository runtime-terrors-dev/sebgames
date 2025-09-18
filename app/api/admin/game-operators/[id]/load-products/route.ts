import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TokoVoucherService } from '@/lib/tokovoucher';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { tokoVoucherId } = await request.json();

    if (!tokoVoucherId) {
      return NextResponse.json({ error: 'TokoVoucher ID is required' }, { status: 400 });
    }

    // Get the operator
    const operator = await prisma.gameOperator.findUnique({
      where: { id: params.id }
    });

    if (!operator) {
      return NextResponse.json({ error: 'Operator not found' }, { status: 404 });
    }

    // Get TokoVoucher configuration
    const config = await prisma.tokoVoucherConfig.findFirst({
      where: { isActive: true }
    });

    if (!config) {
      return NextResponse.json({ error: 'TokoVoucher not configured' }, { status: 400 });
    }

    // Initialize TokoVoucher service
    const tokoVoucher = new TokoVoucherService({
      memberCode: config.memberCode,
      secretKey: config.secretKey
    });

    // Get products from TokoVoucher
    const productsResponse = await tokoVoucher.getProductsByOperator(tokoVoucherId.toString());
    
    if (productsResponse.status !== 1 || !productsResponse.data) {
      return NextResponse.json({ 
        error: 'Failed to fetch products from TokoVoucher',
        details: productsResponse.message || 'Unknown error'
      }, { status: 500 });
    }

    // Clear existing products for this operator
    await prisma.gameProduct.deleteMany({
      where: { operatorId: params.id }
    });

    // Create new products
    const createdProducts = await Promise.all(
      productsResponse.data.map((product: any) =>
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

    console.log(`Loaded ${createdProducts.length} products for operator ${params.id}`);

    return NextResponse.json(createdProducts);
  } catch (error) {
    console.error('Error loading products from TokoVoucher:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
