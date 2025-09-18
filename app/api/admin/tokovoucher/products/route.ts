import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';
import { TokoVoucherService } from '@/lib/tokovoucher';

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

    const config = await prisma.tokoVoucherConfig.findFirst({
      where: { isActive: true }
    });

    if (!config) {
      return NextResponse.json({ error: 'TokoVoucher configuration not found' }, { status: 404 });
    }

    const api = new TokoVoucherService({
      memberCode: config.memberCode,
      secretKey: config.secretKey,
      webhookUrl: config.webhookUrl || undefined
    });

    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';
    const type = searchParams.get('type') || 'search';

    let result;

    switch (type) {
      case 'categories':
        result = await api.getCategories();
        break;
      case 'operators':
        result = await api.getOperators();
        break;
      case 'types':
        result = await api.getProductTypes();
        break;
      case 'all':
        result = await api.getAllProducts();
        break;
      default:
        result = await api.searchProducts(query);
    }

    return NextResponse.json(result);

  } catch (error) {
    console.error('Get products error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    );
  }
}
