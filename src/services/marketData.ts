import { BUSINESS_CONFIG } from '@/src/config/business';
import { MarketFeedState } from '@/src/types';
import {
  CompositeSpotMarketProvider,
  createEmptySpotPrices,
} from '@/src/services/spotMarketProvider';

const CACHE_TTL_MS = 60_000;
const SESSION_CACHE_KEY = 'prowlx:spot-market-cache:v2';

let cachedState: {
  timestamp: number;
  data: MarketFeedState;
} | null = null;

let inFlightSpotRequest: Promise<MarketFeedState> | null = null;

const spotProvider = new CompositeSpotMarketProvider();

function readPersistedSpotCache(): { timestamp: number; data: MarketFeedState } | null {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return null;
    const raw = window.sessionStorage.getItem(SESSION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { timestamp?: number; data?: MarketFeedState };
    if (
      typeof parsed.timestamp === 'number' &&
      parsed.data &&
      parsed.data.status === 'ready' &&
      parsed.data.prices
    ) {
      return { timestamp: parsed.timestamp, data: parsed.data };
    }
  } catch {
    // Ignore storage access errors in restricted iframes
  }
  return null;
}

function writePersistedSpotCache(entry: { timestamp: number; data: MarketFeedState }): void {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    window.sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function getInitialMarketState(): MarketFeedState {
  const existing = cachedState ?? readPersistedSpotCache();
  if (existing && Date.now() - existing.timestamp < CACHE_TTL_MS) {
    cachedState = existing;
    return existing.data;
  }

  return {
    status: 'loading',
    prices: createEmptySpotPrices(),
    spotSource: 'unavailable',
    spotSourceLabel: 'Connecting…',
    usdtUsdRate: null,
    isStale: false,
    fetchedAt: null,
    errorMessage: null,
  };
}

export async function fetchPublicMarketData(force = false): Promise<MarketFeedState> {
  const existing = cachedState ?? readPersistedSpotCache();
  if (!force && existing && Date.now() - existing.timestamp < CACHE_TTL_MS) {
    cachedState = existing;
    return existing.data;
  }

  if (inFlightSpotRequest && !force) {
    return inFlightSpotRequest;
  }

  const request = (async (): Promise<MarketFeedState> => {
    try {
      const spot = await spotProvider.fetchSpotMarkets(BUSINESS_CONFIG.cryptoAssets);

      const result: MarketFeedState = {
        status: 'ready',
        prices: spot.prices,
        spotSource: spot.spotSource,
        spotSourceLabel: spot.spotSourceLabel,
        usdtUsdRate: spot.usdtUsdRate,
        isStale: false,
        fetchedAt: spot.fetchedAt,
        errorMessage: null,
      };

      const nextCache = { timestamp: Date.now(), data: result };
      cachedState = nextCache;
      writePersistedSpotCache(nextCache);
      return result;
    } catch (err) {
      const errMsg =
        err instanceof Error
          ? err.message
          : 'Public spot market feed is currently unreachable.';

      const lastKnown = cachedState ?? readPersistedSpotCache();
      if (lastKnown) {
        return {
          ...lastKnown.data,
          status: 'stale',
          isStale: true,
          errorMessage: errMsg,
        };
      }

      return {
        status: 'unavailable',
        prices: createEmptySpotPrices(),
        spotSource: 'unavailable',
        spotSourceLabel: 'Unavailable',
        usdtUsdRate: null,
        isStale: false,
        fetchedAt: new Date().toISOString(),
        errorMessage: errMsg,
      };
    } finally {
      inFlightSpotRequest = null;
    }
  })();

  inFlightSpotRequest = request;
  return request;
}

export function formatCurrencyValue(
  value: number | null,
  currency: 'USD' | 'NGN' | 'USDT'
): string {
  if (value === null || !Number.isFinite(value)) {
    return 'Unavailable';
  }
  if (currency === 'NGN') {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      maximumFractionDigits: value >= 1000 ? 0 : 2,
    }).format(value);
  }
  if (currency === 'USDT') {
    return `${new Intl.NumberFormat('en-US', {
      minimumFractionDigits: value < 2 ? 4 : 2,
      maximumFractionDigits: value < 2 ? 4 : 2,
    }).format(value)} USDT`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: value < 2 ? 4 : 2,
    maximumFractionDigits: value < 2 ? 4 : 2,
  }).format(value);
}

export function formatCompactCurrencyUsd(value: number | null): string {
  if (value === null || !Number.isFinite(value) || value <= 0) {
    return 'Unavailable';
  }
  if (value >= 1e12) {
    return `$${(value / 1e12).toFixed(2)}T`;
  }
  if (value >= 1e9) {
    return `$${(value / 1e9).toFixed(2)}B`;
  }
  if (value >= 1e6) {
    return `$${(value / 1e6).toFixed(1)}M`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatTimestamp(isoString: string | null): string {
  if (!isoString) return 'Timestamp unavailable';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Timestamp unavailable';
  return date.toLocaleTimeString('en-NG', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}
