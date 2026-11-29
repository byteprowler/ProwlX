import { BUSINESS_CONFIG } from '@/src/config/business';
import {
  CryptoAssetConfig,
  CryptoSymbol,
  MarketPriceEntry,
  SpotMarketSource,
} from '@/src/types';

export interface SpotMarketSnapshot {
  prices: Record<CryptoSymbol, MarketPriceEntry>;
  spotSource: SpotMarketSource;
  spotSourceLabel: string;
  usdtUsdRate: number | null;
  fetchedAt: string;
}

export interface SpotMarketProvider {
  readonly id: SpotMarketSource;
  readonly label: string;
  fetchSpotMarkets(
    assets: CryptoAssetConfig[],
    signal?: AbortSignal
  ): Promise<SpotMarketSnapshot>;
}

const BYBIT_USDT_PAIRS: Partial<Record<CryptoSymbol, string>> = {
  BTC: 'BTCUSDT',
  ETH: 'ETHUSDT',
  SOL: 'SOLUSDT',
  BNB: 'BNBUSDT',
  USDC: 'USDCUSDT',
};

interface BybitTickerItem {
  symbol?: string;
  lastPrice?: string;
  price24hPcnt?: string;
}

interface BybitTickersResponse {
  retCode?: number;
  retMsg?: string;
  time?: number;
  result?: {
    category?: string;
    list?: BybitTickerItem[];
  };
}

export function createEmptySpotPrices(
  assets: CryptoAssetConfig[] = BUSINESS_CONFIG.cryptoAssets
): Record<CryptoSymbol, MarketPriceEntry> {
  const entries = {} as Record<CryptoSymbol, MarketPriceEntry>;
  for (const asset of assets) {
    entries[asset.symbol] = {
      symbol: asset.symbol,
      coingeckoId: asset.coingeckoId,
      spotPair: BYBIT_USDT_PAIRS[asset.symbol] ?? null,
      priceUsdt: null,
      priceUsd: null,
      change24h: null,
      lastUpdated: null,
      source: 'unavailable',
    };
  }
  return entries;
}

function parseFinitePositive(raw: string | undefined): number | null {
  if (!raw) return null;
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function parseFiniteNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

async function fetchWithTimeout(
  url: string,
  timeoutMs: number,
  parentSignal?: AbortSignal
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const onParentAbort = () => controller.abort();

  if (parentSignal) {
    if (parentSignal.aborted) {
      controller.abort();
    } else {
      parentSignal.addEventListener('abort', onParentAbort, { once: true });
    }
  }

  try {
    return await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
  } finally {
    window.clearTimeout(timer);
    parentSignal?.removeEventListener('abort', onParentAbort);
  }
}

/**
 * Primary browser-safe public spot market provider (CoinGecko v3 simple/price).
 * Returns CORS-enabled JSON (`Access-Control-Allow-Origin: *`) reliably across
 * browsers without API credentials, and supplies live USDT/USD pricing so
 * USDT is never assumed to equal 1.0000 USD.
 */
export class CoinGeckoSpotMarketProvider implements SpotMarketProvider {
  readonly id: SpotMarketSource = 'coingecko-reference';
  readonly label = 'CoinGecko Spot';

  async fetchSpotMarkets(
    assets: CryptoAssetConfig[],
    signal?: AbortSignal
  ): Promise<SpotMarketSnapshot> {
    const ids = assets.map((a) => a.coingeckoId).join(',');
    const endpoint = `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(
      ids
    )}&vs_currencies=usd&include_24hr_change=true&include_last_updated_at=true`;

    const response = await fetchWithTimeout(endpoint, 6000, signal);

    if (!response.ok) {
      throw new Error(`CoinGecko spot feed returned HTTP ${response.status}`);
    }

    const json = (await response.json()) as Record<
      string,
      {
        usd?: number;
        usd_24h_change?: number;
        last_updated_at?: number;
      }
    >;

    const tetherRecord = json.tether;
    const usdtUsdRate =
      tetherRecord && typeof tetherRecord.usd === 'number' && tetherRecord.usd > 0
        ? tetherRecord.usd
        : null;

    const prices = createEmptySpotPrices(assets);
    let hasAtLeastOnePrice = false;
    const nowIso = new Date().toISOString();

    for (const asset of assets) {
      const record = json[asset.coingeckoId];
      if (record && typeof record.usd === 'number' && record.usd > 0) {
        hasAtLeastOnePrice = true;
        const priceUsdt =
          asset.symbol === 'USDT'
            ? 1
            : usdtUsdRate !== null
              ? record.usd / usdtUsdRate
              : null;

        prices[asset.symbol] = {
          symbol: asset.symbol,
          coingeckoId: asset.coingeckoId,
          spotPair: asset.symbol === 'USDT' ? 'USDT/USD' : `${asset.symbol}/USDT`,
          priceUsdt,
          priceUsd: record.usd,
          change24h:
            typeof record.usd_24h_change === 'number' ? record.usd_24h_change : null,
          lastUpdated:
            typeof record.last_updated_at === 'number'
              ? new Date(record.last_updated_at * 1000).toISOString()
              : nowIso,
          source: 'coingecko-reference',
        };
      }
    }

    if (!hasAtLeastOnePrice) {
      throw new Error('CoinGecko spot feed returned empty dataset.');
    }

    return {
      prices,
      spotSource: 'coingecko-reference',
      spotSourceLabel: this.label,
      usdtUsdRate,
      fetchedAt: nowIso,
    };
  }
}

/**
 * Secondary public Bybit V5 spot provider (GET /v5/market/tickers?category=spot).
 * Note: api.bybit.com may enforce regional WAF/CORS restrictions in certain
 * browsers, so it is used only as an isolated fallback with its own timeout
 * rather than blocking the primary browser-safe CoinGecko spot feed.
 */
export class BybitSpotMarketProvider implements SpotMarketProvider {
  readonly id: SpotMarketSource = 'bybit-spot';
  readonly label = 'Bybit Spot V5';

  async fetchSpotMarkets(
    assets: CryptoAssetConfig[],
    signal?: AbortSignal
  ): Promise<SpotMarketSnapshot> {
    const baseUrl = BUSINESS_CONFIG.marketProviders.bybitSpotBaseUrl.replace(/\/+$/, '');
    const endpoint = `${baseUrl}/v5/market/tickers?category=spot`;

    const response = await fetchWithTimeout(endpoint, 4000, signal);

    if (!response.ok) {
      throw new Error(`Bybit Spot V5 returned HTTP ${response.status}`);
    }

    const payload = (await response.json()) as BybitTickersResponse;
    if (payload.retCode !== 0 || !Array.isArray(payload.result?.list)) {
      throw new Error(payload.retMsg || 'Bybit Spot V5 returned an unexpected response.');
    }

    const bySymbol = new Map<string, BybitTickerItem>();
    for (const item of payload.result.list) {
      if (item.symbol) {
        bySymbol.set(item.symbol, item);
      }
    }

    const timestampIso =
      typeof payload.time === 'number' && Number.isFinite(payload.time)
        ? new Date(payload.time).toISOString()
        : new Date().toISOString();

    const usdcUsdtItem = bySymbol.get('USDCUSDT');
    const usdcInUsdt = parseFinitePositive(usdcUsdtItem?.lastPrice);
    const usdtUsdRate = usdcInUsdt ? 1 / usdcInUsdt : null;
    const usdcUsdtChange = parseFiniteNumber(usdcUsdtItem?.price24hPcnt);

    const prices = createEmptySpotPrices(assets);
    let hasAtLeastOneSpotPair = false;

    for (const asset of assets) {
      if (asset.symbol === 'USDT') {
        prices.USDT = {
          symbol: 'USDT',
          coingeckoId: asset.coingeckoId,
          spotPair: 'USDT/USD',
          priceUsdt: 1,
          priceUsd: usdtUsdRate,
          change24h: usdcUsdtChange !== null ? -usdcUsdtChange * 100 : null,
          lastUpdated: timestampIso,
          source: 'bybit-spot',
        };
        continue;
      }

      const pair = BYBIT_USDT_PAIRS[asset.symbol];
      if (!pair) continue;

      const item = bySymbol.get(pair);
      const lastUsdt = parseFinitePositive(item?.lastPrice);
      const pcnt24h = parseFiniteNumber(item?.price24hPcnt);

      if (lastUsdt !== null) {
        hasAtLeastOneSpotPair = true;
        prices[asset.symbol] = {
          symbol: asset.symbol,
          coingeckoId: asset.coingeckoId,
          spotPair: pair,
          priceUsdt: lastUsdt,
          priceUsd: usdtUsdRate !== null ? lastUsdt * usdtUsdRate : lastUsdt,
          change24h: pcnt24h !== null ? pcnt24h * 100 : null,
          lastUpdated: timestampIso,
          source: 'bybit-spot',
        };
      }
    }

    if (!hasAtLeastOneSpotPair) {
      throw new Error('Bybit Spot V5 returned no configured USDT pairs.');
    }

    return {
      prices,
      spotSource: 'bybit-spot',
      spotSourceLabel: this.label,
      usdtUsdRate,
      fetchedAt: timestampIso,
    };
  }
}

export class CompositeSpotMarketProvider implements SpotMarketProvider {
  readonly id: SpotMarketSource = 'coingecko-reference';
  readonly label = 'CoinGecko Spot';

  private readonly primary = new CoinGeckoSpotMarketProvider();
  private readonly fallback = new BybitSpotMarketProvider();

  async fetchSpotMarkets(
    assets: CryptoAssetConfig[],
    signal?: AbortSignal
  ): Promise<SpotMarketSnapshot> {
    try {
      return await this.primary.fetchSpotMarkets(assets, signal);
    } catch (primaryErr) {
      if (signal?.aborted) throw primaryErr;
      return await this.fallback.fetchSpotMarkets(assets, signal);
    }
  }
}
