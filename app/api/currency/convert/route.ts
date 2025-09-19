import { NextRequest, NextResponse } from 'next/server';
import { convertIdrToPhp, convertPhpToIdr, getCurrencyDisplay } from '@/lib/currency';

export async function POST(request: NextRequest) {
  try {
    const { amount, from, to } = await request.json();

    if (typeof amount !== 'number' || amount < 0) {
      return NextResponse.json({ 
        error: 'Invalid amount. Must be a positive number.' 
      }, { status: 400 });
    }

    if (!from || !to) {
      return NextResponse.json({ 
        error: 'Missing currency types. Both "from" and "to" are required.' 
      }, { status: 400 });
    }

    let conversion;
    
    if (from === 'IDR' && to === 'PHP') {
      conversion = await convertIdrToPhp(amount);
    } else if (from === 'PHP' && to === 'IDR') {
      conversion = await convertPhpToIdr(amount);
    } else {
      return NextResponse.json({ 
        error: 'Unsupported currency conversion. Only IDR to PHP and PHP to IDR are supported.' 
      }, { status: 400 });
    }

    if (!conversion) {
      return NextResponse.json({ 
        error: 'Currency conversion failed. Please check if currency settings are configured.' 
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      conversion: {
        fromAmount: conversion.idrAmount,
        toAmount: conversion.phpAmount,
        rate: conversion.rate,
        lastUpdated: conversion.lastUpdated.toISOString()
      }
    });

  } catch (error) {
    console.error('Error converting currency:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const amount = parseFloat(searchParams.get('amount') || '0');
    const currency = searchParams.get('currency') || 'IDR';

    if (amount <= 0) {
      return NextResponse.json({ 
        error: 'Invalid amount. Must be a positive number.' 
      }, { status: 400 });
    }

    const display = await getCurrencyDisplay(amount);
    
    if (!display) {
      return NextResponse.json({ 
        error: 'Currency conversion failed. Please check if currency settings are configured.' 
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      display: display
    });

  } catch (error) {
    console.error('Error getting currency display:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
