import { NextRequest, NextResponse } from 'next/server';
import { getStorefrontGame } from '@/lib/razer-catalog';

/**
 * Game details and items for the top-up page.
 * The catalogue comes from the Razer Gold Distribution Hub (see lib/razer-catalog.ts).
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ gameCode: string }> }
) {
  try {
    const { gameCode } = await params;

    const game = await getStorefrontGame(gameCode);
    if (!game) {
      return NextResponse.json({ error: 'Game not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      game: {
        ...game,
        skus: game.skus.map(({ sku, skuName, status, price }) => ({ sku, skuName, status, price })),
      },
    });
  } catch (error) {
    console.error('Error fetching game:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : 'Failed to load game information.',
      },
      { status: 500 }
    );
  }
}
