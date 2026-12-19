import { prisma } from '@/lib/prisma';
import { findRazerStorefrontSku } from '@/lib/razer-catalog';
import {
  RazerClient,
  RazerSessionStore,
  RAZER_STATUS,
  toOrderResult,
  type RazerOrderResult,
} from '@/lib/razer';

/** Keeps the rotating Razer session in the single-row razer_session table. */
export const prismaRazerSessionStore: RazerSessionStore = {
  async load() {
    const row = await prisma.razerSession.findUnique({ where: { id: 'default' } });
    return row ? { token: row.token, refreshToken: row.refreshToken, expiresAt: row.expiresAt } : null;
  },
  async save(session) {
    await prisma.razerSession.upsert({
      where: { id: 'default' },
      create: { id: 'default', ...session },
      update: session,
    });
  },
  // A Postgres advisory lock held for the length of one transaction. It works through
  // Neon's pooled connection and is released automatically if this instance dies.
  async withRefreshLock(fn) {
    return prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(727039001)::text AS locked`;
        return fn();
      },
      { maxWait: 10_000, timeout: 20_000 }
    );
  },
};

// One client per process so concurrent orders share a single token refresh.
const globalForRazer = globalThis as unknown as { razerClient?: RazerClient };

export function getRazerClient(): RazerClient {
  if (!globalForRazer.razerClient) {
    globalForRazer.razerClient = new RazerClient(prismaRazerSessionStore, process.env.RAZER_SECURITY_PIN);
  }
  return globalForRazer.razerClient;
}

export function isRazerEnabled(): boolean {
  return process.env.RAZER_ENABLED === 'true';
}

/**
 * Splits a storefront account entry into User ID and Server ID.
 * Accepts "1471033403 (14302)", "1471033403(14302)" or the two values separately.
 */
export function parseGameAccount(userId: string, secondaryForm?: string | null) {
  const raw = (userId ?? '').trim();
  const match = raw.match(/^(\d+)\s*\(\s*(\d+)\s*\)$/);
  return {
    userId: match ? match[1] : raw,
    serverId: (secondaryForm ?? '').trim() || (match ? match[2] : ''),
  };
}

export interface RazerRouteInput {
  /** The SKU the storefront sold (TapTopUp SKU). */
  sku: string | number;
  userId: string;
  secondaryForm?: string | null;
  /** What the customer paid. Razer is skipped if it would cost more than this. */
  price?: number;
  /** Set to refuse the Razer purchase for this caller (for example, not signed in). */
  blockedReason?: string;
}

export type RazerRouteResult =
  /** Razer took the order. Do not send it to another supplier. */
  | {
      used: true;
      status: 'SUKSES' | 'PENDING';
      transactionId: string | null;
      cost: number | null;
      message: string;
      /** True when the pay request got no clear answer and someone must check the hub. */
      needsReview: boolean;
    }
  /**
   * Razer did not take the order and charged nothing.
   * `razerOnly` is true when the SKU exists only in Razer's catalogue: the order must
   * then fail (and be refunded), because the same SKU number means something else at TapTopUp.
   */
  | { used: false; reason: string; razerOnly: boolean };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Sends the order to Razer when the SKU is mapped and Razer can take it.
 * Returns `used: false` in every case where it is safe to fall back to TapTopUp.
 */
export async function tryRazerOrder(input: RazerRouteInput): Promise<RazerRouteResult> {
  const sku = String(input.sku);

  // An explicit mapping row means the storefront SKU is a TapTopUp SKU with a Razer
  // equivalent, so TapTopUp stays available as a fallback. Every other SKU comes from
  // the Razer-sourced storefront catalogue and can only be bought from Razer.
  let target: { razerGameId: string; razerSku: string } | null = null;
  let razerOnly = true;
  try {
    const mapping = await prisma.razerSkuMap.findUnique({ where: { tapTopUpSku: sku } });
    if (mapping?.isActive) {
      target = { razerGameId: mapping.razerGameId, razerSku: mapping.razerSku };
      razerOnly = false;
    }
  } catch (error) {
    return { used: false, razerOnly, reason: `SKU mapping lookup failed: ${error instanceof Error ? error.message : error}` };
  }

  if (!isRazerEnabled()) return { used: false, razerOnly, reason: 'Razer ordering is switched off' };
  if (input.blockedReason) return { used: false, razerOnly, reason: input.blockedReason };

  if (!target) {
    try {
      target = await findRazerStorefrontSku(sku);
    } catch (error) {
      return { used: false, razerOnly, reason: `Razer catalogue unavailable: ${error instanceof Error ? error.message : error}` };
    }
    if (!target) return { used: false, razerOnly, reason: `Item ${sku} is not available` };
  }

  const account = parseGameAccount(input.userId, input.secondaryForm);
  const client = getRazerClient();

  let result: RazerOrderResult = await client.placeOrder({
    gameId: target.razerGameId,
    sku: target.razerSku,
    userId: account.userId,
    serverId: account.serverId,
    maxCost: input.price && input.price > 0 ? input.price : undefined,
  });

  // Razer sometimes answers "submitted" first; give it a few seconds to settle.
  for (let attempt = 0; result.outcome === 'pending' && attempt < 3; attempt++) {
    await sleep(2000);
    try {
      const txn = await client.getTransaction(result.transactionId);
      if (!txn) continue;
      // A failure reported here becomes "rejected", which falls back to the next supplier.
      // Nothing was delivered, so there is no double top-up; the Razer charge (if any)
      // should be checked against this transaction ID in the hub.
      if (
        txn.transactionStatusId === RAZER_STATUS.FAILED_SUBMISSION ||
        txn.transactionStatusId === RAZER_STATUS.FAILED_FULFILMENT
      ) {
        console.error(`[Razer] order ${txn.rgdhTransactionId} failed after submission: ${txn.remark}`);
      }
      result = toOrderResult(txn);
    } catch {
      // Status lookup failed; keep the pending result.
    }
  }

  switch (result.outcome) {
    case 'success':
    case 'pending':
      console.log(`[Razer] order ${result.transactionId} ${result.outcome} (cost ${result.cost})`);
      return {
        used: true,
        status: result.outcome === 'success' ? 'SUKSES' : 'PENDING',
        transactionId: result.transactionId,
        cost: result.cost,
        message: result.message,
        needsReview: false,
      };
    case 'unknown':
      console.error(`[Razer] payment outcome unknown, manual check needed: ${result.message}`);
      return {
        used: true,
        status: 'PENDING',
        transactionId: null,
        cost: null,
        message: result.message,
        needsReview: true,
      };
    case 'rejected':
      console.warn(`[Razer] not used (${result.stage}): ${result.message}`);
      return { used: false, razerOnly, reason: result.message };
  }
}
