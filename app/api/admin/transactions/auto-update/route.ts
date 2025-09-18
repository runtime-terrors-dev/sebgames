import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';
import { TokoVoucherService } from '@/lib/tokovoucher';

export async function POST(request: NextRequest) {
  try {
    // Verify admin authentication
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

    // Get TokoVoucher configuration
    const config = await prisma.tokoVoucherConfig.findFirst();
    if (!config) {
      return NextResponse.json({ error: 'TokoVoucher not configured' }, { status: 400 });
    }

    // Initialize TokoVoucher service
    const tokoVoucher = new TokoVoucherService({
      memberCode: config.memberCode,
      secretKey: config.secretKey,
      webhookUrl: config.webhookUrl
    });

    // Get all pending transactions
    const pendingTransactions = await prisma.transaction.findMany({
      where: {
        status: 'PENDING'
      },
      include: {
        gameProduct: {
          include: {
            operator: true
          }
        }
      }
    });

    const updateResults = {
      total: pendingTransactions.length,
      updated: 0,
      errors: 0,
      details: [] as any[]
    };

    // Process each pending transaction
    for (const transaction of pendingTransactions) {
      try {
        // Check status with TokoVoucher
        const statusResponse = await tokoVoucher.checkStatus(transaction.refId);
        
        let newStatus = 'PENDING';
        let message = '';
        let sn = '';

        // Map TokoVoucher status to our status
        if (String(statusResponse.status) === '0') {
          newStatus = 'SUCCESS';
          message = statusResponse.message || 'Transaction successful';
          sn = statusResponse.sn || '';
        } else if (String(statusResponse.status) === '1') {
          newStatus = 'PENDING';
          message = statusResponse.message || 'Transaction pending';
        } else {
          newStatus = 'FAILED';
          message = statusResponse.error_msg || statusResponse.message || 'Transaction failed';
        }

        // Update transaction in database
        const updatedTransaction = await prisma.transaction.update({
          where: { id: transaction.id },
          data: {
            status: newStatus as any,
            message: message,
            sn: sn,
            trxId: statusResponse.trx_id || transaction.trxId,
            updatedAt: new Date()
          }
        });

        updateResults.updated++;
        updateResults.details.push({
          refId: transaction.refId,
          status: newStatus,
          message: message,
          sn: sn
        });

      } catch (error) {
        console.error(`Error updating transaction ${transaction.refId}:`, error);
        updateResults.errors++;
        updateResults.details.push({
          refId: transaction.refId,
          status: 'ERROR',
          message: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: `Updated ${updateResults.updated} transactions`,
      results: updateResults
    });

  } catch (error) {
    console.error('Error in auto-update transactions:', error);
    return NextResponse.json(
      { error: 'Failed to update transactions' },
      { status: 500 }
    );
  }
}
