import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TapTopUpService } from '@/lib/taptopup';
import { tryRazerOrder } from '@/lib/razer-routing';
import jwt from 'jsonwebtoken';

// A Razer order waits for the delivery status, so allow more than the serverless default.
export const maxDuration = 60;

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

    const { sku, userId, secondaryForm, price, amount } = await request.json();

    // Validate required fields
    if (!sku || !userId || !amount) {
      return NextResponse.json({ 
        error: 'Missing required fields: sku, userId, amount' 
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

    // TapTopUp is only used for SKUs explicitly mapped as a fallback (see lib/razer-routing.ts)
    const apiKey = process.env.TAPTOPUP_API_KEY || '';

    // Generate unique merchant transaction ID
    // Format: SEB + timestamp + random string + counter (if needed)
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substr(2, 9).toUpperCase();
    const counter = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    const merchantTxnId = `SEB${timestamp}${randomStr}${counter}`;

    // Start a database transaction to ensure atomicity
    const result = await prisma.$transaction(async (tx) => {
      // Create transaction record in database
      const transaction = await tx.transaction.create({
        data: {
          userId: customerId,
          refId: merchantTxnId,
          productCode: `SKU-${sku}`, // Store SKU as product code
          target: userId,
          serverId: secondaryForm || '',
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
          description: `Top-up purchase: SKU ${sku}`,
          reference: merchantTxnId
        }
      });

      return { transaction, updatedWallet };
    });

    // Razer first: if this SKU is mapped and Razer takes the order, TapTopUp is not called.
    // tryRazerOrder only reports `used: false` when Razer charged nothing.
    const razer = await tryRazerOrder({ sku, userId, secondaryForm, price: price || amount });
    if (razer.used) {
      const updatedTransaction = await prisma.transaction.update({
        where: { id: result.transaction.id },
        data: {
          status: razer.status,
          supplier: 'RAZER',
          trxId: razer.transactionId,
          message: razer.needsReview ? `NEEDS REVIEW: ${razer.message}` : razer.message,
        },
      });

      return NextResponse.json({
        success: true,
        refId: merchantTxnId,
        orderId: razer.transactionId,
        status: razer.status,
        message: razer.status === 'SUKSES' ? 'Order created successfully' : 'Order is being processed',
        transaction: updatedTransaction,
        newWalletBalance: result.updatedWallet.balance,
      });
    }

    if (razer.used === false && razer.razerOnly) {
      const razerFailure = razer.reason;
      // This item exists only at Razer, so there is no other supplier to try: refund and fail.
      await prisma.$transaction(async (tx) => {
        await tx.wallet.update({
          where: { id: customer.wallet!.id },
          data: { balance: { increment: amount } }
        });
        await tx.walletTransaction.create({
          data: {
            walletId: customer.wallet!.id,
            type: 'REFUND',
            amount: amount,
            description: `Refund for failed order: ${razerFailure}`,
            reference: merchantTxnId
          }
        });
        await tx.transaction.update({
          where: { id: result.transaction.id },
          data: { status: 'GAGAL', supplier: 'RAZER', message: razerFailure }
        });
      });

      return NextResponse.json({
        success: false,
        error: razerFailure,
        refId: merchantTxnId,
        status: 'GAGAL',
        message: `Order could not be completed: ${razerFailure}. Amount refunded to wallet.`
      }, { status: 400 });
    }

    try {
      // Initialize TapTopUp service
      const tapTopUp = new TapTopUpService({
        apiKey: apiKey,
        baseUrl: process.env.TAPTOPUP_API_BASE_URL || 'https://taptopup.net/api'
      });

      // Create order with TapTopUp and verify status
      // Note: TapTopUp validates User ID/Server ID asynchronously, so we check status after creation
      const orderResponse = await tapTopUp.createOrderAndVerify({
        sku: Number(sku),
        userId: userId.trim(),
        secondaryForm: secondaryForm?.trim() || '',
        price: price || 0,
        merchantTxnId: merchantTxnId,
      }, 2000, 3); // Wait 2 seconds, retry 3 times

      // Handle TapTopUp response
      if (!orderResponse.success) {
        // Parse the error to provide user-friendly message
        const validationError = tapTopUp.parseError(orderResponse.error, orderResponse.message);

        // Refund the wallet if order creation failed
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
              description: `Refund for failed TapTopUp order: ${validationError.error}`,
              reference: merchantTxnId
            }
          });

          await tx.transaction.update({
            where: { id: result.transaction.id },
            data: {
              status: 'GAGAL',
              message: validationError.error
            }
          });
        });

        return NextResponse.json({
          success: false,
          error: validationError.error,
          errorCode: validationError.errorCode,
          field: validationError.field,
          merchantTxnId: merchantTxnId,
        }, { status: 400 });
      }

      // Determine transaction status based on TapTopUp response
      let newStatus = 'PENDING';
      if (orderResponse.response?.status?.toLowerCase() === 'success' || 
          orderResponse.response?.status?.toLowerCase() === 'completed' ||
          orderResponse.response?.status?.toLowerCase() === 'processed') {
        newStatus = 'SUKSES';
      } else if (orderResponse.response?.status?.toLowerCase() === 'failed' ||
                 orderResponse.response?.status?.toLowerCase() === 'error' ||
                 orderResponse.response?.status?.toLowerCase() === 'rejected') {
        newStatus = 'GAGAL';
        
        // Refund if failed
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
              description: `Refund for failed TapTopUp order`,
              reference: merchantTxnId
            }
          });
        });
      }

      // Update transaction with TapTopUp response
      const updatedTransaction = await prisma.transaction.update({
        where: { id: result.transaction.id },
        data: {
          status: newStatus as any,
          trxId: orderResponse.response?.uuid || orderResponse.response?.orderId || null,
          message: orderResponse.message || 'Order created successfully'
        }
      });

      return NextResponse.json({
        success: true,
        refId: merchantTxnId,
        orderId: orderResponse.response?.uuid || orderResponse.response?.orderId,
        status: newStatus,
        message: orderResponse.message || 'Order created successfully',
        transaction: updatedTransaction,
        newWalletBalance: result.updatedWallet.balance
      });

    } catch (tapTopUpError: any) {
      console.error('TapTopUp API error:', tapTopUpError);
      
      // Refund the wallet if TapTopUp fails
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
            description: `Refund for TapTopUp API error`,
            reference: merchantTxnId
          }
        });

        await tx.transaction.update({
          where: { id: result.transaction.id },
          data: {
            status: 'GAGAL',
            message: 'TapTopUp API error'
          }
        });
      });

      return NextResponse.json({
        success: false,
        refId: merchantTxnId,
        status: 'GAGAL',
        message: 'Failed to process order with TapTopUp. Amount refunded to wallet.'
      }, { status: 500 });
    }

  } catch (error) {
    console.error('Error creating customer transaction:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
