import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { getCurrencySettings, updateCurrencySettings } from '@/lib/currency';

export async function GET(request: NextRequest) {
  try {
    // Admin authentication check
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

    const settings = await getCurrencySettings();
    
    if (!settings) {
      return NextResponse.json({ 
        error: 'Currency settings not found',
        settings: {
          idrToPhpRate: 0.0027,
          lastUpdated: new Date().toISOString(),
          autoUpdate: false,
          isActive: true
        }
      }, { status: 404 });
    }

    return NextResponse.json({
      settings: {
        idrToPhpRate: settings.idrToPhpRate,
        lastUpdated: settings.lastUpdated.toISOString(),
        autoUpdate: settings.autoUpdate,
        isActive: settings.isActive
      }
    });

  } catch (error) {
    console.error('Error fetching currency settings:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Admin authentication check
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

    const { idrToPhpRate, autoUpdate } = await request.json();

    if (typeof idrToPhpRate !== 'number' || idrToPhpRate <= 0) {
      return NextResponse.json({ 
        error: 'Invalid exchange rate. Must be a positive number.' 
      }, { status: 400 });
    }

    const settings = await updateCurrencySettings({
      idrToPhpRate,
      autoUpdate: autoUpdate || false
    });

    if (!settings) {
      return NextResponse.json({ error: 'Failed to update currency settings' }, { status: 500 });
    }

    return NextResponse.json({
      message: 'Currency settings updated successfully',
      settings: {
        idrToPhpRate: settings.idrToPhpRate,
        lastUpdated: settings.lastUpdated.toISOString(),
        autoUpdate: settings.autoUpdate,
        isActive: settings.isActive
      }
    });

  } catch (error) {
    console.error('Error updating currency settings:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
