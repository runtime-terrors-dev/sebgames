import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';
import { TokoVoucherService } from '@/lib/tokovoucher';

export async function GET(request: NextRequest) {
  try {
    // Add authentication check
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

    console.log('Fetching TokoVoucher configuration...');
    
    // Get TokoVoucher configuration
    const config = await prisma.tokoVoucherConfig.findFirst({
      where: { isActive: true }
    });

    if (!config) {
      console.log('No TokoVoucher configuration found');
      return NextResponse.json({ error: 'TokoVoucher not configured' }, { status: 400 });
    }

    console.log('Found config:', { memberCode: config.memberCode, hasSecretKey: !!config.secretKey });

    const tokoVoucher = new TokoVoucherService({
      memberCode: config.memberCode,
      secretKey: config.secretKey
    });

    console.log('Getting product categories...');
    
    // Get all product categories first
    const categories = await tokoVoucher.getProductCategories();
    console.log('Categories response:', { status: categories.status, dataLength: categories.data?.length });
    
    if (categories.status !== 1 || !categories.data) {
      console.log('Failed to fetch categories:', categories);
      return NextResponse.json({ 
        error: 'Failed to fetch categories', 
        details: categories.message || 'Unknown error' 
      }, { status: 500 });
    }

    console.log('Found categories:', categories.data.map(c => ({ id: c.id, name: c.nama })));

    // Get operators for each category
    const allOperators = new Map();
    
    for (const category of categories.data) {
      try {
        console.log(`Fetching operators for category ${category.id} (${category.nama})...`);
        const operators = await tokoVoucher.getOperatorsByCategory(category.id.toString());
        console.log(`Operators for ${category.nama}:`, { status: operators.status, dataLength: operators.data?.length });
        
        if (operators.status === 1 && operators.data) {
          operators.data.forEach((operator: any) => {
            if (!allOperators.has(operator.id)) {
              allOperators.set(operator.id, {
                id: operator.id,
                name: operator.nama,
                category: operator.nama_category,
                logo: operator.logo,
                minCharacters: operator.min_karakter,
                maxCharacters: operator.max_karakter,
                status: operator.status
              });
            }
          });
        } else {
          console.log(`No operators found for category ${category.nama}:`, operators);
        }
      } catch (error) {
        console.error(`Error fetching operators for category ${category.id}:`, error);
        // Continue with other categories
      }
    }

    // Convert map to array and sort by name
    const operatorsList = Array.from(allOperators.values()).sort((a, b) => 
      a.name.localeCompare(b.name)
    );

    console.log(`Found ${operatorsList.length} total operators`);

    return NextResponse.json({
      success: true,
      data: operatorsList
    });

  } catch (error) {
    console.error('Error fetching operators:', error);
    return NextResponse.json({ 
      error: 'Internal Server Error', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 });
  }
}
