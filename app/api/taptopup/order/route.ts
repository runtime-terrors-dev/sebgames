import { NextRequest, NextResponse } from 'next/server';
import { tryRazerOrder } from '@/lib/razer-routing';

// A Razer order waits for the delivery status, so allow more than the serverless default.
export const maxDuration = 60;

/**
 * TapTopUp Order Creation API (No Authentication Required)
 * 
 * This route proxies requests to TapTopUp API.
 * Uses the production endpoint: /order
 * Returns TapTopUp response directly (including "Not enough balance" and other business logic responses)
 */
export async function POST(request: NextRequest) {
  console.log('\n========================================');
  console.log('🚀 TapTopUp Order Creation (No Auth)');
  console.log('========================================\n');

  try {
    const apiKey = process.env.TAPTOPUP_API_KEY;

    if (!apiKey) {
      console.error('❌ ERROR: TAPTOPUP_API_KEY is not set');
      return NextResponse.json({
        success: false,
        error: 'TAPTOPUP_API_KEY is not configured',
        message: 'Please set TAPTOPUP_API_KEY in your .env file'
      }, { status: 500 });
    }

    const body = await request.json();
    console.log('📥 Request received:', {
      sku: body.sku,
      userId: body.userId ? `${body.userId.substring(0, 10)}...` : 'missing',
      secondaryForm: body.secondaryForm || 'empty',
      price: body.price || 0,
      merchantTxnId: body.merchantTxnId,
      timestamp: new Date().toISOString()
    });

    const { sku, userId, secondaryForm, price, merchantTxnId } = body;

    // Validate required fields
    if (!sku || !userId) {
      console.error('❌ Validation failed: Missing required fields');
      return NextResponse.json({
        success: false,
        error: 'Missing required fields',
        required: ['sku', 'userId'],
        received: { sku, userId, secondaryForm, price }
      }, { status: 400 });
    }

    // Generate unique merchant transaction ID if not provided
    let finalMerchantTxnId = merchantTxnId;
    if (!finalMerchantTxnId) {
      const timestamp = Date.now();
      const randomStr = Math.random().toString(36).substring(2, 11).toUpperCase();
      finalMerchantTxnId = `TTU${timestamp}${randomStr}`;
    }

    console.log('✅ Validation passed');
    console.log('📋 Order details:', {
      sku: Number(sku),
      userId: userId.trim(),
      secondaryForm: secondaryForm?.trim() || '',
      price: price || 0,
      merchantTxnId: finalMerchantTxnId
    });

    // Razer first. This route takes no payment and no login, so Razer is only used here
    // when guest orders are explicitly allowed; otherwise anyone could spend the Razer wallet.
    const razer = await tryRazerOrder({
      sku,
      userId,
      secondaryForm,
      price,
      blockedReason: process.env.RAZER_GUEST_ORDERS === 'true' ? undefined : 'Please sign in to place this order',
    });
    if (razer.used === false && razer.razerOnly) {
      // Razer-catalogue item that Razer did not take: never pass its SKU on to TapTopUp.
      return NextResponse.json({
        success: false,
        message: `Order could not be completed: ${razer.reason}`,
        error: { code: 'RAZER_ORDER_FAILED', message: razer.reason },
        merchantTxnId: finalMerchantTxnId
      }, { status: 200 });
    }
    if (razer.used) {
      return NextResponse.json({
        success: true,
        message: razer.status === 'SUKSES' ? 'Order created successfully' : 'Order is being processed',
        response: {
          orderId: razer.transactionId,
          merchantTxnId: finalMerchantTxnId,
          status: razer.status === 'SUKSES' ? 'success' : 'pending',
          message: razer.message,
        },
        supplier: 'RAZER',
        merchantTxnId: finalMerchantTxnId
      }, { status: 200 });
    }

    // Call TapTopUp API directly
    const tapTopUpUrl = 'https://taptopup.net/api/order';
    
    const payload = {
      payload: {
        sku: Number(sku),
        userId: userId.trim(),
        secondaryForm: secondaryForm?.trim() || '',
        price: price || 0,
        merchantTxnId: finalMerchantTxnId,
      }
    };

    console.log('⏳ Calling TapTopUp API directly (production endpoint)...');
    console.log('🌐 URL:', tapTopUpUrl);
    console.log('📦 Payload:', JSON.stringify(payload, null, 2));
    
    const response = await fetch(tapTopUpUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    // Return TapTopUp response directly (including "Not enough balance" and other responses)
    // TapTopUp may return success: false for business logic reasons, which is valid
    console.log('📦 TapTopUp API response:', {
      status: response.status,
      success: data.success,
      message: data.message,
      response: data.response,
      error: data.error,
      timestamp: new Date().toISOString()
    });

    if (data.success) {
      console.log('✅ Order created successfully:', {
        merchantTxnId: finalMerchantTxnId,
        orderId: data.response?.orderId,
        uuid: data.response?.uuid,
        status: data.response?.status
      });
    } else {
      console.log('⚠️ Order response (success: false):', {
        merchantTxnId: finalMerchantTxnId,
        message: data.message,
        error: data.error
      });
    }

    // Return the exact response from TapTopUp
    // Use 200 status even if success is false, as this is a valid business logic response
    return NextResponse.json({
      success: data.success,
      message: data.message,
      response: data.response,
      error: data.error,
      merchantTxnId: finalMerchantTxnId
    }, { status: 200 });

  } catch (error: any) {
    console.error('💥 Unexpected error:', {
      error: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString()
    });

    return NextResponse.json({
      success: false,
      error: 'Internal Server Error',
      message: error?.message || 'An unexpected error occurred',
      errorDetails: process.env.NODE_ENV === 'development' ? {
        type: error?.constructor?.name,
        message: error?.message,
        stack: error?.stack
      } : undefined
    }, { status: 500 });
  }
}

