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
  turnover24h?: string;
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
      marketCapUsd: null,
      volume24hUsd: null,
      lastUpdated: null,
      source: 'unavailable',
    };
  }
  return entries;
}

function parseFinitePositive(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw > 0 ? raw : null;
  }
  if (typeof raw === 'string' && raw.trim().length > 0) {
    const parsed = Number.parseFloat(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }
  return null;
}

function parseFiniteNumber(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  if (typeof raw === 'string' && raw.trim().length > 0) {
    const parsed = Number.parseFloat(raw);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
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
 * Fetches live USD spot, market cap, 24h volume, 24h change, and timestamp
 * across ProwlX's 6 configured commercial crypto assets.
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
    )}&vs_currencies=usd&include_market_cap=true&include_24hr_vol=true&include_24hr_change=true&include_last_updated_at=true`;

    const response = await fetchWithTimeout(endpoint, 6500, signal);

    if (!response.ok) {
      throw new Error(
        response.status === 429
          ? 'CoinGecko spot feed rate limit reached (HTTP 429).'
          : `CoinGecko spot feed returned HTTP ${response.status}`
      );
    }

    const json = (await response.json()) as Record<
      string,
      {
        usd?: number;
        usd_market_cap?: number;
        usd_24h_vol?: number;
        usd_24h_change?: number;
        last_updated_at?: number;
      }
    >;

    const tetherRecord = json.tether;
    const usdtUsdRate = parseFinitePositive(tetherRecord?.usd);

    const prices = createEmptySpotPrices(assets);
    let hasAtLeastOnePrice = false;
    const nowIso = new Date().toISOString();

    for (const asset of assets) {
      const record = json[asset.coingeckoId];
      const usdPrice = parseFinitePositive(record?.usd);
      if (usdPrice !== null) {
        hasAtLeastOnePrice = true;
        const priceUsdt =
          asset.symbol === 'USDT'
            ? 1
            : usdtUsdRate !== null
              ? usdPrice / usdtUsdRate
              : null;

        prices[asset.symbol] = {
          symbol: asset.symbol,
          coingeckoId: asset.coingeckoId,
          spotPair: asset.symbol === 'USDT' ? 'USDT/USD' : `${asset.symbol}/USDT`,
          priceUsdt,
          priceUsd: usdPrice,
          change24h: parseFiniteNumber(record?.usd_24h_change),
          marketCapUsd: parseFinitePositive(record?.usd_market_cap),
          volume24hUsd: parseFinitePositive(record?.usd_24h_vol),
          lastUpdated:
            typeof record?.last_updated_at === 'number' &&
            Number.isFinite(record.last_updated_at) &&
            record.last_updated_at > 0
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
 * Note: Supplies exchange spot price, 24h change, and 24h turnover when CoinGecko
 * is throttled; does not invent market capitalization when unavailable.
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

    const response = await fetchWithTimeout(endpoint, 4500, signal);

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
          marketCapUsd: null,
          volume24hUsd: null,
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
      const turnoverUsdt = parseFinitePositive(item?.turnover24h);

      if (lastUsdt !== null) {
        hasAtLeastOneSpotPair = true;
        prices[asset.symbol] = {
          symbol: asset.symbol,
          coingeckoId: asset.coingeckoId,
          spotPair: pair,
          priceUsdt: lastUsdt,
          priceUsd: usdtUsdRate !== null ? lastUsdt * usdtUsdRate : lastUsdt,
          change24h: pcnt24h !== null ? pcnt24h * 100 : null,
          marketCapUsd: null,
          volume24hUsd:
            turnoverUsdt !== null && usdtUsdRate !== null
              ? turnoverUsdt * usdtUsdRate
              : turnoverUsdt,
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
