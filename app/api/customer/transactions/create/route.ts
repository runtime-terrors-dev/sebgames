import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TokoVoucherService } from '@/lib/tokovoucher';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  try {
    // Customer authentication check
    const token = request.cookies.get('customerToken')?.value;
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let customerId: string;
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any;
      if (decoded.role !== 'USER') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      customerId = decoded.userId;
    } catch (jwtError) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { productId, productCode, playerId, serverId, amount } = await request.json();

    if (!productId || !productCode || !playerId || !amount) {
      return NextResponse.json({ 
        error: 'Missing required fields: productId, productCode, playerId, amount' 
      }, { status: 400 });
    }

    // Get customer and wallet
    const customer = await prisma.user.findUnique({
      where: { id: customerId },
      include: { wallet: true }
    });

    if (!customer || !customer.wallet) {
      return NextResponse.json({ error: 'Customer wallet not found' }, { status: 400 });
    }

    // Check wallet balance
    if (customer.wallet.balance < amount) {
      return NextResponse.json({ 
        error: 'Insufficient wallet balance',
        currentBalance: customer.wallet.balance,
        requiredAmount: amount,
        shortfall: amount - customer.wallet.balance
      }, { status: 400 });
    }

    // Get TokoVoucher configuration
    const config = await prisma.tokoVoucherConfig.findFirst({
      where: { isActive: true }
    });

    if (!config) {
      return NextResponse.json({ error: 'TokoVoucher not configured' }, { status: 400 });
    }

    // Generate unique reference ID
    const refId = `CUST${Date.now()}${Math.random().toString(36).substr(2, 9)}`;

    // Start a database transaction to ensure atomicity
    const result = await prisma.$transaction(async (tx) => {
      // Create transaction record in database
      const transaction = await tx.transaction.create({
        data: {
          userId: customerId,
          gameProductId: productId,
          refId: refId,
          productCode: productCode,
          target: playerId,
          serverId: serverId || '',
          amount: amount,
          status: 'PENDING'
        }
      });

      // Deduct amount from wallet
      const updatedWallet = await tx.wallet.update({
        where: { id: customer.wallet.id },
        data: {
          balance: {
            decrement: amount
          }
        }
      });

      // Record wallet transaction
      await tx.walletTransaction.create({
        data: {
          walletId: customer.wallet.id,
          type: 'DEBIT',
          amount: amount,
          description: `Purchase: ${productCode}`,
          reference: refId
        }
      });

      return { transaction, updatedWallet };
    });

    try {
      // Initialize TokoVoucher service
      const tokoVoucher = new TokoVoucherService({
        memberCode: config.memberCode,
        secretKey: config.secretKey
      });

      // Process transaction with TokoVoucher
      const transactionResponse = await tokoVoucher.createTransaction({
        ref_id: refId,
        produk: productCode,
        tujuan: serverId ? `${playerId}:${serverId}` : playerId,
        server_id: serverId || ''
      });

      // Update transaction status based on response
      let newStatus = 'PENDING';
      let message = '';
      let sn = '';

      if (transactionResponse.status === 'sukses') {
        newStatus = 'SUKSES';
        message = transactionResponse.message || 'Transaction successful';
        sn = transactionResponse.sn || '';
      } else if (transactionResponse.status === 'gagal') {
        newStatus = 'GAGAL';
        message = transactionResponse.message || 'Transaction failed';
        
        // Refund the wallet if transaction failed
        await prisma.$transaction(async (tx) => {
          await tx.wallet.update({
            where: { id: customer.wallet.id },
            data: {
              balance: {
                increment: amount
              }
            }
          });

          await tx.walletTransaction.create({
            data: {
              walletId: customer.wallet.id,
              type: 'REFUND',
              amount: amount,
              description: `Refund for failed transaction: ${productCode}`,
              reference: refId
            }
          });
        });
      } else if (transactionResponse.status === 'pending') {
        newStatus = 'PENDING';
        message = transactionResponse.message || 'Transaction pending';
      } else if (String(transactionResponse.status) === '0') {
        newStatus = 'GAGAL';
        message = transactionResponse.error_msg || 'Transaction failed';
        
        // Refund the wallet if transaction failed
        await prisma.$transaction(async (tx) => {
          await tx.wallet.update({
            where: { id: customer.wallet.id },
            data: {
              balance: {
                increment: amount
              }
            }
          });

          await tx.walletTransaction.create({
            data: {
              walletId: customer.wallet.id,
              type: 'REFUND',
              amount: amount,
              description: `Refund for failed transaction: ${productCode}`,
              reference: refId
            }
          });
        });
      }

      // Update transaction in database
      const updatedTransaction = await prisma.transaction.update({
        where: { id: result.transaction.id },
        data: {
          status: newStatus as any,
          trxId: transactionResponse.trx_id || null,
          sn: sn,
          message: message
        }
      });

      return NextResponse.json({
        success: true,
        refId: refId,
        trxId: transactionResponse.trx_id,
        status: newStatus,
        message: message,
        sn: sn,
        transaction: updatedTransaction,
        newWalletBalance: result.updatedWallet.balance
      });

    } catch (tokoVoucherError) {
      console.error('TokoVoucher API error:', tokoVoucherError);
      
      // Refund the wallet if TokoVoucher fails
      await prisma.$transaction(async (tx) => {
        await tx.wallet.update({
          where: { id: customer.wallet.id },
          data: {
            balance: {
              increment: amount
            }
          }
        });

        await tx.walletTransaction.create({
          data: {
            walletId: customer.wallet.id,
            type: 'REFUND',
            amount: amount,
            description: `Refund for API error: ${productCode}`,
            reference: refId
          }
        });

        await tx.transaction.update({
          where: { id: result.transaction.id },
          data: {
            status: 'GAGAL',
            message: 'TokoVoucher API error'
          }
        });
      });

      return NextResponse.json({
        success: false,
        refId: refId,
        status: 'GAGAL',
        message: 'Failed to process transaction with TokoVoucher. Amount refunded to wallet.'
      }, { status: 500 });
    }

  } catch (error) {
    console.error('Error creating customer transaction:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
