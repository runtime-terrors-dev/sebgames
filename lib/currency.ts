import { prisma } from './prisma';

export interface CurrencySettings {
  id: string;
  idrToPhpRate: number;
  lastUpdated: Date;
  autoUpdate: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CurrencyConversion {
  idrAmount: number;
  phpAmount: number;
  rate: number;
  lastUpdated: Date;
}

/**
 * Get the current currency settings from the database
 */
export async function getCurrencySettings(): Promise<CurrencySettings | null> {
  try {
    const settings = await prisma.currencySettings.findFirst({
      where: { isActive: true },
      orderBy: { updatedAt: 'desc' }
    });
    return settings;
  } catch (error) {
    console.error('Error fetching currency settings:', error);
    return null;
  }
}

/**
 * Update currency settings in the database
 */
export async function updateCurrencySettings(data: {
  idrToPhpRate: number;
  autoUpdate?: boolean;
}): Promise<CurrencySettings | null> {
  try {
    // First, deactivate all existing settings
    await prisma.currencySettings.updateMany({
      where: { isActive: true },
      data: { isActive: false }
    });

    // Create new active settings
    const settings = await prisma.currencySettings.create({
      data: {
        idrToPhpRate: data.idrToPhpRate,
        autoUpdate: data.autoUpdate || false,
        isActive: true,
        lastUpdated: new Date()
      }
    });

    return settings;
  } catch (error) {
    console.error('Error updating currency settings:', error);
    return null;
  }
}

/**
 * Convert IDR to PHP using current exchange rate
 */
export async function convertIdrToPhp(idrAmount: number): Promise<CurrencyConversion | null> {
  try {
    const settings = await getCurrencySettings();
    if (!settings) {
      return null;
    }

    const phpAmount = idrAmount * settings.idrToPhpRate;

    return {
      idrAmount,
      phpAmount,
      rate: settings.idrToPhpRate,
      lastUpdated: settings.lastUpdated
    };
  } catch (error) {
    console.error('Error converting currency:', error);
    return null;
  }
}

/**
 * Convert PHP to IDR using current exchange rate
 */
export async function convertPhpToIdr(phpAmount: number): Promise<CurrencyConversion | null> {
  try {
    const settings = await getCurrencySettings();
    if (!settings) {
      return null;
    }

    const idrAmount = phpAmount / settings.idrToPhpRate;

    return {
      idrAmount,
      phpAmount,
      rate: settings.idrToPhpRate,
      lastUpdated: settings.lastUpdated
    };
  } catch (error) {
    console.error('Error converting currency:', error);
    return null;
  }
}

/**
 * Format currency amounts for display
 */
export function formatCurrency(amount: number, currency: 'IDR' | 'PHP', showSymbol: boolean = true): string {
  const symbol = currency === 'IDR' ? 'Rp' : '₱';
  
  if (currency === 'PHP') {
    // Format PHP with periods for decimals and commas for thousands
    const formatted = Math.abs(amount).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    // Keep the standard US format: commas for thousands, periods for decimals
    return showSymbol ? `${symbol} ${formatted}` : formatted;
  } else {
    // Keep IDR formatting as is for now (though we won't show it)
    const formatted = Math.abs(amount).toLocaleString('id-ID', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });
    return showSymbol ? `${symbol} ${formatted}` : formatted;
  }
}

/**
 * Format dual currency display (PHP only)
 */
export function formatDualCurrency(
  idrAmount: number, 
  phpAmount: number, 
  showSymbols: boolean = true
): string {
  const phpFormatted = formatCurrency(phpAmount, 'PHP', showSymbols);
  
  return phpFormatted;
}

/**
 * Get currency conversion for display in components
 */
export async function getCurrencyDisplay(amount: number): Promise<{
  idr: string;
  php: string;
  dual: string;
  rate: number;
  lastUpdated: Date;
} | null> {
  try {
    const conversion = await convertIdrToPhp(amount);
    if (!conversion) {
      return null;
    }

    const phpFormatted = formatCurrency(conversion.phpAmount, 'PHP');

    return {
      idr: formatCurrency(conversion.idrAmount, 'IDR'),
      php: phpFormatted,
      dual: phpFormatted, // Show only PHP
      rate: conversion.rate,
      lastUpdated: conversion.lastUpdated
    };
  } catch (error) {
    console.error('Error getting currency display:', error);
    return null;
  }
}
