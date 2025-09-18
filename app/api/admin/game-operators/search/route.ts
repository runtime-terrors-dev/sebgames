import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TokoVoucherService } from '@/lib/tokovoucher';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';

    // Get TokoVoucher configuration
    const config = await prisma.tokoVoucherConfig.findFirst({
      where: { isActive: true }
    });

    if (!config) {
      return NextResponse.json({ error: 'TokoVoucher not configured' }, { status: 400 });
    }

    const tokoVoucher = new TokoVoucherService({
      memberCode: config.memberCode,
      secretKey: config.secretKey
    });

    // Search for products by code/prefix
    const result = await tokoVoucher.searchProducts(query);

    if (result.status === 1 && result.data) {
      // Group products by operator
      const operatorsMap = new Map();
      
      result.data.forEach((product: any) => {
        const operatorName = product.operator_produk;
        if (!operatorsMap.has(operatorName)) {
          operatorsMap.set(operatorName, {
            name: operatorName,
            products: []
          });
        }
        operatorsMap.get(operatorName).products.push(product);
      });

      const operators = Array.from(operatorsMap.values());

      return NextResponse.json({
        success: true,
        data: operators
      });
    }

    return NextResponse.json({
      success: false,
      data: [],
      message: result.message || 'No products found'
    });

  } catch (error) {
    console.error('Error searching operators:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
