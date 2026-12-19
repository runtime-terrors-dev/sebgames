/**
 * Razer Gold Distribution Hub (RGDH) client.
 *
 * Razer has no official API for MLBB direct top-up, so this talks to the same
 * internal endpoints the hub website uses. They are undocumented and can change
 * without notice: every caller must be ready to fall back to another supplier.
 *
 * Flow for one order (captured from a real purchase on 2026-12-09):
 *   1. GET  /v1/cms/DirectTopupGame/{gameId}/sku         -> product + prices
 *   2. POST /v1/directtopup/DirectTopupTransaction/pinless/validation
 *   3. POST /v1/directtopup/DirectTopupTransaction/pinless   (spends the wallet)
 *   4. GET  /v1/directtopup/DirectTopupTransaction?RgdhTransactionId=...
 */

const API_BASE = 'https://api-distribution.gold.razer.com/api';
// Token refresh is served from the website's own origin, not the API host.
const SITE_BASE = 'https://distribution.gold.razer.com/api';
const SITE_ORIGIN = 'https://distribution.gold.razer.com';

/** Mobile Legends Bang Bang in the hub's Direct Top-Up catalogue. */
export const RAZER_MLBB_GAME_ID = '4cc1ec22-fc45-4094-9aa1-f2d443a5bb6c';

/** Refresh when the token has less than this long to live. */
const REFRESH_MARGIN_MS = 2 * 60 * 1000;

/** Give up on a token refresh request after this long. */
const REFRESH_TIMEOUT_MS = 12 * 1000;

export const RAZER_STATUS = {
  PENDING: 1,
  FAILED_SUBMISSION: 2,
  SUCCESS: 3,
  FAILED_FULFILMENT: 4,
  SUBMITTED: 5,
} as const;

export interface RazerSessionData {
  token: string;
  refreshToken: string;
  expiresAt: Date;
}

/** Where the rotating session tokens are kept. */
export interface RazerSessionStore {
  load(): Promise<RazerSessionData | null>;
  save(session: RazerSessionData): Promise<void>;
  /**
   * Optional. Runs `fn` while holding a lock shared by every server instance, so two
   * instances (for example two serverless functions) never refresh the token at once.
   */
  withRefreshLock?<T>(fn: () => Promise<T>): Promise<T>;
}

interface RazerMoney {
  amount: number;
  currency?: string;
}

export interface RazerProduct {
  sku: string;
  name: string;
  productType: string;
  supplierId: number;
  status: number;
  standardRetailPrice: RazerMoney;
  discountedPrice: RazerMoney;
  discountPercentage: number;
  taxPercentage: number;
  taxAmount: number;
  stockLevel?: string;
  exchangeRateUsd: number;
  isTaxable: boolean;
  isIof: boolean;
  iofSurchargeAmount: number;
  isCpf: boolean;
}

export interface RazerGame {
  uniqueId: string;
  title: string;
  isActive: boolean;
  supplier: { uniqueId: string; name: string; supplierId: number };
}

export interface RazerCatalog {
  game: RazerGame;
  products: RazerProduct[];
}

interface RazerMerchantPrice {
  amount: number;
  currency: string;
  minAmount: number;
  maxAmount: number;
  markupAdjustedAmount: number;
}

export interface RazerTransaction {
  id: number;
  rgdhTransactionId: string;
  paymentOrderId: string;
  gameItemName: string;
  transactionStatusId: number;
  paymentStatus: string;
  remark: string;
  finalAmount: number;
  finalCurrencyCode: string;
  commissionAmount: number;
}

export interface RazerOrderInput {
  gameId: string;
  sku: string;
  userId: string;
  serverId: string;
  /** Do not buy if Razer would charge more than this. */
  maxCost?: number;
  currency?: string;
}

export type RazerOrderResult =
  /** Razer accepted and paid the order. `pending` means delivery is not confirmed yet. */
  | {
      outcome: 'success' | 'pending';
      transactionId: string;
      statusId: number;
      cost: number;
      message: string;
    }
  /** Nothing was charged. Safe to send the order to another supplier. */
  | { outcome: 'rejected'; stage: 'session' | 'catalog' | 'validation' | 'payment'; message: string }
  /** The pay request was sent but no clear answer came back. Do NOT retry or fall back. */
  | { outcome: 'unknown'; message: string };

export class RazerError extends Error {
  constructor(
    message: string,
    public readonly httpStatus?: number,
    public readonly code?: string
  ) {
    super(message);
    this.name = 'RazerError';
  }
}

interface Envelope<T> {
  code: string;
  message: string;
  data: T;
}

function decodeJwtClaims(token: string): Record<string, unknown> {
  try {
    const payload = token.split('.')[1];
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return {};
  }
}

/** Expiry time of a hub login token, read from the token itself. */
export function tokenExpiry(token: string): Date | null {
  const exp = decodeJwtClaims(token).exp;
  return typeof exp === 'number' ? new Date(exp * 1000) : null;
}

// The website sends these with every product line; the server expects them back as-is.
const PRICE_SETTINGS = {
  unitRetailSellingPrice: { name: 'unitRetailSellingPrice', digits: 2, mode: 'natural' },
  discountAmount: { name: 'discountAmount', digits: 2, mode: 'natural' },
  taxAmount: { name: 'taxAmount', digits: 2, mode: 'natural' },
  subtotalOfTaxAmount: { name: 'subtotalOfTaxAmount', digits: 2, mode: 'natural' },
  subtotal: { name: 'subtotal', digits: 2, mode: null },
};

function customColumns(userId: string, serverId: string) {
  return [
    { fieldName: 'userName', fieldDescription: 'User Id', valueDescription: userId, valueCode: userId },
    { fieldName: 'serverId', fieldDescription: 'Server Id', valueDescription: serverId, valueCode: serverId },
  ];
}

export class RazerClient {
  private refreshing: Promise<RazerSessionData> | null = null;

  constructor(
    private readonly store: RazerSessionStore,
    private readonly securityPin?: string
  ) {}

  // ---------------------------------------------------------------- session

  private async refresh(current: RazerSessionData): Promise<RazerSessionData> {
    const response = await fetch(`${SITE_BASE}/v1/reselleruser/Token/RefreshToken`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Origin: SITE_ORIGIN,
        Referer: `${SITE_ORIGIN}/`,
      },
      body: JSON.stringify({ refreshToken: current.refreshToken }),
      cache: 'no-store',
      // Keeps a hung request from holding the cross-instance refresh lock.
      signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
    });

    const body = (await response.json().catch(() => null)) as Envelope<{
      token: string;
      refreshToken: string;
      expires: string;
    }> | null;

    if (!response.ok || body?.code !== '0' || !body.data?.token) {
      throw new RazerError(
        `Razer session refresh failed (${body?.message || `HTTP ${response.status}`}). ` +
          'Log in to the hub again and re-seed the session.',
        response.status,
        body?.code
      );
    }

    const next: RazerSessionData = {
      token: body.data.token,
      refreshToken: body.data.refreshToken,
      expiresAt: new Date(body.data.expires),
    };
    // The old refresh token is dead as soon as this call succeeds: save before anything else.
    await this.store.save(next);
    return next;
  }

  /** Returns a valid login token, refreshing it first if it is about to expire. */
  async getToken(forceRefresh = false): Promise<string> {
    if (this.refreshing) return (await this.refreshing).token;

    const session = await this.store.load();
    if (!session) {
      throw new RazerError('No Razer session stored. Run: npm run razer -- seed-session');
    }

    const fresh = session.expiresAt.getTime() - Date.now() > REFRESH_MARGIN_MS;
    if (fresh && !forceRefresh) return session.token;

    // One refresh at a time: a second concurrent refresh would use an already-rotated token.
    this.refreshing = this.refreshExclusive(session, forceRefresh).finally(() => {
      this.refreshing = null;
    });
    return (await this.refreshing).token;
  }

  /**
   * Refreshes under the store's cross-instance lock (when it has one). After getting the
   * lock, the session is read again: if another instance already rotated it, that one is used.
   */
  private async refreshExclusive(seen: RazerSessionData, forceRefresh: boolean): Promise<RazerSessionData> {
    const run = async () => {
      const latest = (await this.store.load()) ?? seen;
      const fresh = latest.expiresAt.getTime() - Date.now() > REFRESH_MARGIN_MS;
      const rotatedElsewhere = latest.refreshToken !== seen.refreshToken;
      if (fresh && (!forceRefresh || rotatedElsewhere)) return latest;
      return this.refresh(latest);
    };
    return this.store.withRefreshLock ? this.store.withRefreshLock(run) : run();
  }

  private async request<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    const send = async (token: string) =>
      fetch(`${API_BASE}${path}`, {
        method,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
          Origin: SITE_ORIGIN,
          Referer: `${SITE_ORIGIN}/`,
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        cache: 'no-store',
      });

    let response = await send(await this.getToken());
    // A 401 means the request was refused before any processing, so one retry is safe.
    if (response.status === 401) {
      response = await send(await this.getToken(true));
    }

    const json = (await response.json().catch(() => null)) as T | null;
    if (!response.ok || json === null) {
      const message = (json as { message?: string } | null)?.message;
      throw new RazerError(message || `Razer request failed with HTTP ${response.status}`, response.status);
    }
    return json;
  }

  // ---------------------------------------------------------------- catalogue

  async getCatalog(gameId: string, currency = 'PHP'): Promise<RazerCatalog> {
    const res = await this.request<Envelope<{ directTopupGame: RazerGame; razerProducts: RazerProduct[] }>>(
      'GET',
      `/v1/cms/DirectTopupGame/${gameId}/sku?currency=${encodeURIComponent(currency)}`
    );
    if (res.code !== '0' || !res.data?.razerProducts) {
      throw new RazerError(res.message || 'Could not load the Razer catalogue', undefined, res.code);
    }
    return { game: res.data.directTopupGame, products: res.data.razerProducts };
  }

  // ---------------------------------------------------------------- orders

  /** Looks up one transaction by its Razer ID. Returns null if it is not found. */
  async getTransaction(transactionId: string, currency = 'PHP'): Promise<RazerTransaction | null> {
    // The listing endpoint needs a date window; the hub allows up to 3 months.
    const end = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const start = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
    const day = (d: Date) => d.toISOString().slice(0, 10);

    const query = new URLSearchParams({
      pageNumber: '1',
      pageSize: '10',
      Currency: currency,
      TransactionStartTime: `${day(start)}T00:00:00+0800`,
      TransactionEndTime: `${day(end)}T23:59:59+0800`,
      RgdhTransactionId: transactionId,
      OrderBy: 'desc',
    });
    const res = await this.request<Envelope<RazerTransaction[]>>(
      'GET',
      `/v1/directtopup/DirectTopupTransaction?${query.toString()}`
    );
    if (res.code !== '0') {
      throw new RazerError(res.message || 'Could not load the Razer transaction', undefined, res.code);
    }
    return res.data?.find((t) => t.rgdhTransactionId === transactionId) ?? null;
  }

  /**
   * Validates and pays for one direct top-up.
   * Never throws: every failure is reported through the returned outcome so the
   * caller can tell "nothing charged" apart from "may have been charged".
   */
  async placeOrder(input: RazerOrderInput): Promise<RazerOrderResult> {
    const currency = input.currency ?? 'PHP';
    const userId = input.userId.trim();
    const serverId = input.serverId.trim();

    if (!this.securityPin) {
      return { outcome: 'rejected', stage: 'session', message: 'RAZER_SECURITY_PIN is not set' };
    }
    if (!userId || !serverId) {
      return { outcome: 'rejected', stage: 'validation', message: 'User ID and Server ID are both required' };
    }

    // ---- 1. product details
    let catalog: RazerCatalog;
    let token: string;
    try {
      token = await this.getToken();
      catalog = await this.getCatalog(input.gameId, currency);
    } catch (error) {
      const stage = error instanceof RazerError && !error.httpStatus ? 'session' : 'catalog';
      return { outcome: 'rejected', stage, message: errorMessage(error) };
    }

    const product = catalog.products.find((p) => p.sku === input.sku);
    if (!product || product.status !== 1 || !catalog.game.isActive) {
      return { outcome: 'rejected', stage: 'catalog', message: `Razer SKU ${input.sku} is not available` };
    }

    // ---- 2. validation (no money moves)
    let merchantPrice: RazerMerchantPrice;
    try {
      const res = await this.request<
        Envelope<Array<{ transactionIndex: number; isSuccess: boolean; message?: string; merchantPrice: RazerMerchantPrice }>>
      >('POST', '/v1/directtopup/DirectTopupTransaction/pinless/validation', {
        currencyCode: currency,
        products: [
          {
            transactionIndex: 0,
            sku: product.sku,
            discountedPrice: product.discountedPrice.amount,
            customColumns: customColumns(userId, serverId),
          },
        ],
      });
      const line = res.data?.[0];
      if (res.code !== '0' || !line?.isSuccess || !line.merchantPrice) {
        return {
          outcome: 'rejected',
          stage: 'validation',
          message: line?.message || res.message || 'Razer rejected the User ID / Server ID',
        };
      }
      merchantPrice = line.merchantPrice;
    } catch (error) {
      return { outcome: 'rejected', stage: 'validation', message: errorMessage(error) };
    }

    if (input.maxCost !== undefined && merchantPrice.amount > input.maxCost) {
      return {
        outcome: 'rejected',
        stage: 'validation',
        message: `Razer price ${merchantPrice.amount} is above the allowed ${input.maxCost}`,
      };
    }

    // ---- 3. payment (spends the Razer wallet)
    const commissionId = Number(decodeJwtClaims(token).CommissionTypeLookupCodeId) || undefined;
    const payload = {
      grandTotal: merchantPrice.amount,
      currencyCode: currency,
      directTopupGameUniqueId: catalog.game.uniqueId,
      gameTitle: catalog.game.title,
      supplierId: catalog.game.supplier.supplierId,
      supplierName: catalog.game.supplier.name,
      commissionId,
      products: [
        {
          transactionIndex: 0,
          sku: product.sku,
          name: product.name,
          merchantPrice,
          standardRetailPrice: { amount: product.standardRetailPrice.amount },
          discountedPrice: { amount: product.discountedPrice.amount },
          discountPercentage: product.discountPercentage,
          taxPercentage: product.taxPercentage,
          taxAmount: product.taxAmount,
          customColumns: customColumns(userId, serverId),
          exchangeRateUsd: product.exchangeRateUsd,
          isTaxable: product.isTaxable,
          priceSettings: PRICE_SETTINGS,
          isIof: product.isIof,
          iofSurchargeAmount: product.iofSurchargeAmount,
          isCpf: product.isCpf,
          cpf: '',
          cpfName: '',
          cpfDob: '',
        },
      ],
      characterDdl: [null],
      securityPin: this.securityPin,
      configurationCategory: 1,
    };

    let res: Envelope<RazerTransaction[]>;
    try {
      res = await this.request<Envelope<RazerTransaction[]>>(
        'POST',
        '/v1/directtopup/DirectTopupTransaction/pinless',
        payload
      );
    } catch (error) {
      // 4xx: Razer read the request and refused it, so nothing was charged.
      const status = error instanceof RazerError ? error.httpStatus : undefined;
      if (status !== undefined && status >= 400 && status < 500) {
        return { outcome: 'rejected', stage: 'payment', message: errorMessage(error) };
      }
      // Timeout, dropped connection or 5xx: the order may or may not exist.
      return { outcome: 'unknown', message: `Razer payment gave no clear answer: ${errorMessage(error)}` };
    }

    const txn = res.data?.[0];
    if (res.code !== '0' || !txn?.rgdhTransactionId) {
      return {
        outcome: 'rejected',
        stage: 'payment',
        message: res.message || `Razer refused the payment (code ${res.code})`,
      };
    }

    return toOrderResult(txn);
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Turns a Razer transaction record into an order outcome. */
export function toOrderResult(txn: RazerTransaction): RazerOrderResult {
  const base = { transactionId: txn.rgdhTransactionId, statusId: txn.transactionStatusId, cost: txn.finalAmount };
  switch (txn.transactionStatusId) {
    case RAZER_STATUS.SUCCESS:
      return { ...base, outcome: 'success', message: 'Top-up delivered by Razer' };
    case RAZER_STATUS.FAILED_SUBMISSION:
    case RAZER_STATUS.FAILED_FULFILMENT:
      return { outcome: 'rejected', stage: 'payment', message: txn.remark || 'Razer could not fulfil the order' };
    default:
      return { ...base, outcome: 'pending', message: txn.remark || 'Razer is processing the order' };
  }
}
