import { RAZER_MLBB_GAME_ID, type RazerCatalog } from '@/lib/razer';
import { getRazerClient } from '@/lib/razer-routing';

/** A game as the storefront components expect it (same shape the TapTopUp catalogue had). */
export interface StorefrontGame {
  code: string;
  name: string;
  category: string;
  status: string;
  imageUrl: string;
  secondaryForm?: Array<{ value: string; name: string }>;
  skus: Array<{ gameCode: string; sku: string; skuName: string; status: string; price: number }>;
}

/** Games the storefront sells from the Razer hub. Add a row here to list another game. */
export const RAZER_STOREFRONT_GAMES = [
  {
    code: 'mlbb',
    razerGameId: RAZER_MLBB_GAME_ID,
    name: 'Mobile Legends: Bang Bang',
    category: 'Game Credits',
    imageUrl: '/images/mlbb.jpg',
  },
] as const;

export const RAZER_CATALOG_SOURCE = 'Razer Gold Distribution Hub';

const CACHE_MS = 5 * 60 * 1000;
const globalForCatalog = globalThis as unknown as {
  razerCatalogCache?: Map<string, { at: number; catalog: RazerCatalog }>;
};
const cache = (globalForCatalog.razerCatalogCache ??= new Map());

/** Razer catalogue for one game, cached briefly so page views do not each hit the hub. */
export async function getRazerCatalogCached(razerGameId: string, maxAgeMs = CACHE_MS): Promise<RazerCatalog> {
  const hit = cache.get(razerGameId);
  if (hit && Date.now() - hit.at < maxAgeMs) return hit.catalog;
  const catalog = await getRazerClient().getCatalog(razerGameId);
  cache.set(razerGameId, { at: Date.now(), catalog });
  return catalog;
}

/** "10+1 Diamonds (PHP)" -> "10+1 Diamonds" */
function displayName(name: string): string {
  return name.replace(/\s*\((PHP|PH)\)\s*$/i, '').trim();
}

/**
 * Games and items to show on the storefront, read from Razer.
 * Selling price is Razer's standard retail price; the reseller margin is Razer's commission.
 */
export async function getStorefrontGames(): Promise<StorefrontGame[]> {
  return Promise.all(
    RAZER_STOREFRONT_GAMES.map(async (game) => {
      const catalog = await getRazerCatalogCached(game.razerGameId);
      return {
        code: game.code,
        name: game.name,
        category: game.category,
        status: catalog.game.isActive ? 'On' : 'Off',
        imageUrl: game.imageUrl,
        skus: catalog.products
          .map((p) => ({
            gameCode: game.code,
            sku: p.sku,
            skuName: displayName(p.name),
            status: p.status === 1 ? 'On' : 'Off',
            price: p.standardRetailPrice.amount,
          }))
          .sort((a, b) => a.price - b.price),
      };
    })
  );
}

export async function getStorefrontGame(code: string): Promise<StorefrontGame | null> {
  if (!RAZER_STOREFRONT_GAMES.some((g) => g.code === code)) return null;
  return (await getStorefrontGames()).find((g) => g.code === code) ?? null;
}

/**
 * Finds a storefront SKU in the Razer catalogue.
 * Returns null when the SKU is not one the storefront sells from Razer.
 */
export async function findRazerStorefrontSku(sku: string) {
  for (const game of RAZER_STOREFRONT_GAMES) {
    const catalog = await getRazerCatalogCached(game.razerGameId);
    const product = catalog.products.find((p) => p.sku === sku);
    if (product) {
      return { razerGameId: game.razerGameId, razerSku: product.sku, price: product.standardRetailPrice.amount };
    }
  }
  return null;
}
