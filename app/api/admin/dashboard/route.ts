import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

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

    // Fetch dashboard statistics
    const [
      totalUsers,
      totalGames,
      totalTransactions,
      completedTransactions,
      recentTransactions,
      recentUsers
    ] = await Promise.all([
      prisma.user.count(),
      prisma.game.count(),
      prisma.transaction.count(),
      prisma.transaction.findMany({
        where: { status: 'SUKSES' },
        select: { amount: true }
      }),
      prisma.transaction.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true, email: true } },
          game: { select: { name: true } }
        }
      }),
      prisma.user.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        select: { id: true, name: true, email: true, createdAt: true }
      })
    ]);

    const totalRevenue = completedTransactions.reduce((sum, transaction) => sum + transaction.amount, 0);

    return NextResponse.json({
      totalUsers,
      totalGames,
      totalTransactions,
      totalRevenue,
      recentTransactions,
      recentUsers
    });

  } catch (error) {
    console.error('Dashboard error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
