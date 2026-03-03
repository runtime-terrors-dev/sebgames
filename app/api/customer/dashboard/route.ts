import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    // Get token from cookie
    const token = request.cookies.get('customerToken')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any;
    } catch (jwtError) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // Get user with wallet
    let user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        wallet: {
          include: {
            transactions: {
              orderBy: { createdAt: 'desc' },
              take: 10
            }
          }
        }
      }
    });

    if (!user || !user.isActive) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Create wallet if it doesn't exist
    if (!user.wallet) {
      user.wallet = await prisma.wallet.create({
        data: {
          userId: user.id,
          balance: 0
        },
        include: {
          transactions: {
            orderBy: { createdAt: 'desc' },
            take: 10
          }
        }
      });
    }

    // Get recent transactions
    const recentTransactions = await prisma.transaction.findMany({
      where: { userId: user.id },
      include: {
        gameProduct: {
          include: {
            operator: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    // Get transaction statistics
    const totalTransactions = await prisma.transaction.count({
      where: { userId: user.id }
    });

    const successfulTransactions = await prisma.transaction.count({
      where: { 
        userId: user.id,
        status: 'SUKSES'
      }
    });

    const totalSpent = await prisma.transaction.aggregate({
      where: { 
        userId: user.id,
        status: 'SUKSES'
      },
      _sum: {
        amount: true
      }
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        wallet: user.wallet
      },
      recentTransactions,
      statistics: {
        totalTransactions,
        successfulTransactions,
        totalSpent: totalSpent._sum.amount || 0
      }
    });
  } catch (error) {
    console.error('Customer dashboard error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
