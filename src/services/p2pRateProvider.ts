import { BUSINESS_CONFIG } from '@/src/config/business';
import { P2PRateSnapshot } from '@/src/types';

export interface P2PRateProvider {
  readonly id: string;
  fetchRates(signal: AbortSignal): Promise<P2PRateSnapshot>;
}

interface FutureBybitP2PProxyResponse {
  merchantSellUsdtNgn?: number;
  merchantBuyUsdtNgn?: number;
  lastUpdated?: string;
}

/**
 * Adapter prepared for a future authenticated backend service wrapping the
 * official Bybit P2P advertisement endpoint:
 *   POST /v5/p2p/item/online
 * Docs:
 *   https://bybit-exchange.github.io/docs/p2p/guide
 *   https://bybit-exchange.github.io/docs/p2p/ad/online-ad-list
 *
 * SECURITY BOUNDARY:
 * - Never sends authenticated Bybit P2P requests directly from the browser.
 * - Never stores or requests the operator's API key/secret in client code.
 * - Never scrapes or calls undocumented Bybit website endpoints.
 */
export class BybitP2PRateProvider implements P2PRateProvider {
  readonly id = 'bybit-p2p-adapter';

  async fetchRates(signal: AbortSignal): Promise<P2PRateSnapshot> {
    const proxyUrl = BUSINESS_CONFIG.marketProviders.bybitP2pProxyUrl.trim();
    if (!proxyUrl) {
      return {
        merchantSellUsdtNgn: null,
        merchantBuyUsdtNgn: null,
        source: 'bybit-p2p-adapter',
        sourceLabel: 'Bybit P2P (Endpoint Pending)',
        freshness: 'unavailable',
        available: false,
        lastUpdated: null,
        statusMessage: 'Request a live quote',
      };
    }

    try {
      const response = await fetch(proxyUrl, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal,
      });

      if (!response.ok) {
        throw new Error(`P2P adapter endpoint returned HTTP ${response.status}`);
      }

      const data = (await response.json()) as FutureBybitP2PProxyResponse;
      const buySideCustomer =
        typeof data.merchantSellUsdtNgn === 'number' &&
        Number.isFinite(data.merchantSellUsdtNgn) &&
        data.merchantSellUsdtNgn > 0
          ? data.merchantSellUsdtNgn
          : null;
      const sellSideCustomer =
        typeof data.merchantBuyUsdtNgn === 'number' &&
        Number.isFinite(data.merchantBuyUsdtNgn) &&
        data.merchantBuyUsdtNgn > 0
          ? data.merchantBuyUsdtNgn
          : null;

      if (buySideCustomer === null && sellSideCustomer === null) {
        throw new Error('P2P adapter returned no active USDT/NGN advertisements.');
      }

      return {
        merchantSellUsdtNgn: buySideCustomer,
        merchantBuyUsdtNgn: sellSideCustomer,
        source: 'bybit-p2p-adapter',
        sourceLabel: 'Bybit P2P Reference',
        freshness: 'live',
        available: true,
        lastUpdated: data.lastUpdated ?? new Date().toISOString(),
        statusMessage: 'Live Bybit P2P reference loaded (non-binding).',
      };
    } catch {
      return {
        merchantSellUsdtNgn: null,
        merchantBuyUsdtNgn: null,
        source: 'bybit-p2p-adapter',
        sourceLabel: 'Bybit P2P Unavailable',
        freshness: 'unavailable',
        available: false,
        lastUpdated: null,
        statusMessage: 'Request a live quote',
      };
    }
  }
}

/**
 * Operator-supplied manual USDT/NGN fallback rate provider.
 * Strictly returns null / unavailable unless explicitly populated by the
 * operator in BUSINESS_CONFIG.manualP2PRates — never fabricates current prices.
 */
export class ManualRateProvider implements P2PRateProvider {
  readonly id = 'manual-operator';

  async fetchRates(): Promise<P2PRateSnapshot> {
    const cfg = BUSINESS_CONFIG.manualP2PRates;
    const customerBuy =
      typeof cfg.customerBuyUsdtNgn === 'number' &&
      Number.isFinite(cfg.customerBuyUsdtNgn) &&
      cfg.customerBuyUsdtNgn > 0
        ? cfg.customerBuyUsdtNgn
        : null;
    const customerSell =
      typeof cfg.customerSellUsdtNgn === 'number' &&
      Number.isFinite(cfg.customerSellUsdtNgn) &&
      cfg.customerSellUsdtNgn > 0
        ? cfg.customerSellUsdtNgn
        : null;

    if (customerBuy === null && customerSell === null) {
      return {
        merchantSellUsdtNgn: null,
        merchantBuyUsdtNgn: null,
        source: 'unavailable',
        sourceLabel: 'Rate Confirmed on Request',
        freshness: 'unavailable',
        available: false,
        lastUpdated: null,
        statusMessage: 'Request a live quote',
      };
    }

    return {
      merchantSellUsdtNgn: customerBuy,
      merchantBuyUsdtNgn: customerSell,
      source: 'manual-operator',
      sourceLabel: 'Reference Rate',
      freshness: 'manual',
      available: true,
      lastUpdated: cfg.updatedAt,
      statusMessage: cfg.note,
    };
  }
}

export function getUnavailableP2PSnapshot(): P2PRateSnapshot {
  return {
    merchantSellUsdtNgn: null,
    merchantBuyUsdtNgn: null,
    source: 'unavailable',
    sourceLabel: 'Rate Confirmed on Request',
    freshness: 'unavailable',
    available: false,
    lastUpdated: null,
    statusMessage: 'Request a live quote',
  };
}

export async function resolveP2PRateSnapshot(
  signal: AbortSignal
): Promise<P2PRateSnapshot> {
  const bybitAdapter = new BybitP2PRateProvider();
  const bybitRates = await bybitAdapter.fetchRates(signal);
  if (bybitRates.available) {
    return bybitRates;
  }

  const manualProvider = new ManualRateProvider();
  const manualRates = await manualProvider.fetchRates();
  if (manualRates.available) {
    return manualRates;
  }

  return getUnavailableP2PSnapshot();
}
