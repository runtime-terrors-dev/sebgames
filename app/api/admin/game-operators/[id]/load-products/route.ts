import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TokoVoucherService } from '@/lib/tokovoucher';

// Helper function to add timeout to promises
function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('Operation timed out')), timeoutMs)
    )
  ]);
}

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

    // Get products from TokoVoucher with timeout
    const productsResponse = await withTimeout(
      tokoVoucher.getProductsByOperator(tokoVoucherId.toString()),
      30000 // 30 second timeout
    );
    
    if (productsResponse.status !== 1 || !productsResponse.data) {
      return NextResponse.json({ 
        error: 'Failed to fetch products from TokoVoucher',
        details: productsResponse.message || 'Unknown error'
      }, { status: 500 });
    }

    // Clear existing products for this operator with timeout
    await withTimeout(
      prisma.gameProduct.deleteMany({
        where: { operatorId: params.id }
      }),
      10000 // 10 second timeout
    );

    // Prepare data for bulk creation
    const productsData = productsResponse.data.map((product: any) => ({
      operatorId: params.id,
      tokoVoucherId: product.id.toString(),
      code: product.code,
      originalName: product.nama_produk,
      categoryName: product.category_name,
      jenisName: product.jenis_name,
      price: product.price,
      description: product.deskripsi,
      status: product.status
    }));

    console.log(`Preparing to create ${productsData.length} products for operator ${params.id}`);

    // Process in batches to avoid overwhelming the database
    const BATCH_SIZE = 100;
    let totalCreated = 0;

    for (let i = 0; i < productsData.length; i += BATCH_SIZE) {
      const batch = productsData.slice(i, i + BATCH_SIZE);
      
      try {
        const result = await withTimeout(
          prisma.gameProduct.createMany({
            data: batch,
            skipDuplicates: true
          }),
          15000 // 15 second timeout per batch
        );
        
        totalCreated += result.count;
        console.log(`Batch ${Math.floor(i / BATCH_SIZE) + 1}: Created ${result.count} products`);
        
        // Small delay between batches to reduce connection pressure
        if (i + BATCH_SIZE < productsData.length) {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      } catch (batchError) {
        console.error(`Error in batch ${Math.floor(i / BATCH_SIZE) + 1}:`, batchError);
        // Continue with next batch instead of failing completely
      }
    }

    console.log(`Successfully created ${totalCreated} products for operator ${params.id}`);

    // Return the created products by fetching them with timeout
    const createdProducts = await withTimeout(
      prisma.gameProduct.findMany({
        where: { operatorId: params.id },
        orderBy: { createdAt: 'desc' }
      }),
      10000 // 10 second timeout
    );

    return NextResponse.json(createdProducts);
  } catch (error) {
    console.error('Error loading products from TokoVoucher:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
