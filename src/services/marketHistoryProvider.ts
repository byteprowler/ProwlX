import {
  CryptoSymbol,
  HistoricalPricePoint,
  HistoricalSeriesResult,
  MarketTimeframe,
} from '@/src/types';
import { BUSINESS_CONFIG } from '@/src/config/business';

export const MARKET_TIMEFRAMES: Array<{
  value: MarketTimeframe;
  label: string;
  days: number;
  binanceInterval: string;
  binanceLimit: number;
  ttlMs: number;
  granularityLabel: string;
}> = [
  {
    value: '24H',
    label: '24H',
    days: 1,
    binanceInterval: '15m',
    binanceLimit: 96,
    ttlMs: 120_000,
    granularityLabel: 'Intraday ticks',
  },
  {
    value: '7D',
    label: '7D',
    days: 7,
    binanceInterval: '1h',
    binanceLimit: 168,
    ttlMs: 300_000,
    granularityLabel: 'Hourly ticks',
  },
  {
    value: '30D',
    label: '30D',
    days: 30,
    binanceInterval: '4h',
    binanceLimit: 180,
    ttlMs: 300_000,
    granularityLabel: '4h ticks',
  },
  {
    value: '90D',
    label: '90D',
    days: 90,
    binanceInterval: '12h',
    binanceLimit: 180,
    ttlMs: 600_000,
    granularityLabel: '12h ticks',
  },
  {
    value: '1Y',
    label: '1Y',
    days: 365,
    binanceInterval: '1d',
    binanceLimit: 365,
    ttlMs: 900_000,
    granularityLabel: 'Daily ticks',
  },
];

const BINANCE_HIST_PAIRS: Partial<Record<CryptoSymbol, string>> = {
  BTC: 'BTCUSDT',
  ETH: 'ETHUSDT',
  SOL: 'SOLUSDT',
  BNB: 'BNBUSDT',
  USDC: 'USDCUSDT',
};

const SESSION_HISTORY_PREFIX = 'prowlx:market-history:v2:';

interface CacheEntry {
  cachedAtMs: number;
  result: HistoricalSeriesResult;
}

const memoryHistoryCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<HistoricalSeriesResult>>();

function getTimeframeMeta(timeframe: MarketTimeframe) {
  return (
    MARKET_TIMEFRAMES.find((tf) => tf.value === timeframe) ?? MARKET_TIMEFRAMES[1]
  );
}

function getCacheKey(coingeckoId: string, timeframe: MarketTimeframe): string {
  return `${coingeckoId}:${timeframe}`;
}

function readSessionCache(key: string): CacheEntry | null {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return null;
    const raw = window.sessionStorage.getItem(`${SESSION_HISTORY_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry;
    if (
      typeof parsed?.cachedAtMs === 'number' &&
      parsed.result &&
      Array.isArray(parsed.result.points) &&
      parsed.result.points.length > 0
    ) {
      return parsed;
    }
  } catch {
    // Ignore storage read failures
  }
  return null;
}

function writeSessionCache(key: string, entry: CacheEntry): void {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    window.sessionStorage.setItem(
      `${SESSION_HISTORY_PREFIX}${key}`,
      JSON.stringify(entry)
    );
  } catch {
    // Ignore storage quota failures
  }
}

function sanitizeCoinGeckoPrices(raw: unknown): HistoricalPricePoint[] {
  if (!Array.isArray(raw)) return [];

  const valid: HistoricalPricePoint[] = [];
  for (const tuple of raw) {
    if (!Array.isArray(tuple) || tuple.length < 2) continue;
    const ts = Number(tuple[0]);
    const price = Number(tuple[1]);
    if (
      Number.isFinite(ts) &&
      ts > 0 &&
      Number.isFinite(price) &&
      price > 0
    ) {
      valid.push({ timestampMs: ts, priceUsd: price });
    }
  }

  return normalizePointSequence(valid);
}

function sanitizeBinanceKlines(raw: unknown): HistoricalPricePoint[] {
  if (!Array.isArray(raw)) return [];

  const valid: HistoricalPricePoint[] = [];
  for (const row of raw) {
    if (!Array.isArray(row) || row.length < 5) continue;
    const ts = Number(row[0]);
    const closePrice = Number.parseFloat(String(row[4]));
    if (
      Number.isFinite(ts) &&
      ts > 0 &&
      Number.isFinite(closePrice) &&
      closePrice > 0
    ) {
      valid.push({ timestampMs: ts, priceUsd: closePrice });
    }
  }

  return normalizePointSequence(valid);
}

function normalizePointSequence(valid: HistoricalPricePoint[]): HistoricalPricePoint[] {
  valid.sort((a, b) => a.timestampMs - b.timestampMs);

  const deduped: HistoricalPricePoint[] = [];
  for (const pt of valid) {
    const prev = deduped[deduped.length - 1];
    if (prev && prev.timestampMs === pt.timestampMs) {
      deduped[deduped.length - 1] = pt;
    } else {
      deduped.push(pt);
    }
  }
  return deduped;
}

function computeSeriesSummary(points: HistoricalPricePoint[]): {
  periodHighUsd: number | null;
  periodLowUsd: number | null;
  periodChangePct: number | null;
} {
  if (points.length === 0) {
    return { periodHighUsd: null, periodLowUsd: null, periodChangePct: null };
  }

  let high = -Infinity;
  let low = Infinity;
  for (const pt of points) {
    if (pt.priceUsd > high) high = pt.priceUsd;
    if (pt.priceUsd < low) low = pt.priceUsd;
  }

  const first = points[0].priceUsd;
  const last = points[points.length - 1].priceUsd;
  const pct =
    points.length >= 2 && first > 0 ? ((last - first) / first) * 100 : null;

  return {
    periodHighUsd: Number.isFinite(high) ? high : null,
    periodLowUsd: Number.isFinite(low) ? low : null,
    periodChangePct: pct !== null && Number.isFinite(pct) ? pct : null,
  };
}

async function fetchBinanceFallbackSeries(
  symbol: CryptoSymbol,
  tfMeta: (typeof MARKET_TIMEFRAMES)[number],
  signal: AbortSignal
): Promise<HistoricalPricePoint[] | null> {
  const pair = BINANCE_HIST_PAIRS[symbol];
  if (!pair) return null;

  const url = `https://data-api.binance.vision/api/v3/klines?symbol=${encodeURIComponent(
    pair
  )}&interval=${encodeURIComponent(tfMeta.binanceInterval)}&limit=${tfMeta.binanceLimit}`;

  const res = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!res.ok) return null;
  const raw = (await res.json()) as unknown;
  const pts = sanitizeBinanceKlines(raw);
  return pts.length >= 2 ? pts : null;
}

export async function fetchAssetHistoricalSeries(
  symbol: CryptoSymbol,
  timeframe: MarketTimeframe,
  options?: { signal?: AbortSignal; force?: boolean }
): Promise<HistoricalSeriesResult> {
  const assetConfig = BUSINESS_CONFIG.cryptoAssets.find((a) => a.symbol === symbol);
  const coingeckoId = assetConfig?.coingeckoId ?? 'bitcoin';
  const tfMeta = getTimeframeMeta(timeframe);
  const key = getCacheKey(coingeckoId, timeframe);
  const now = Date.now();

  const existing = memoryHistoryCache.get(key) ?? readSessionCache(key);
  if (!options?.force && existing && now - existing.cachedAtMs < tfMeta.ttlMs) {
    memoryHistoryCache.set(key, existing);
    return {
      ...existing.result,
      cacheAgeMs: Math.max(0, now - existing.cachedAtMs),
    };
  }

  if (options?.signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  let pending = !options?.force ? inFlightRequests.get(key) : undefined;
  if (!pending) {
    const endpoint = `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(
      coingeckoId
    )}/market_chart?vs_currency=usd&days=${tfMeta.days}`;

    pending = (async (): Promise<HistoricalSeriesResult> => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 8500);
      let sawRateLimit = false;

      try {
        try {
          const res = await fetch(endpoint, {
            method: 'GET',
            headers: { Accept: 'application/json' },
            signal: controller.signal,
          });

          if (res.status === 429) {
            sawRateLimit = true;
          } else if (res.ok) {
            const payload = (await res.json()) as { prices?: unknown };
            const points = sanitizeCoinGeckoPrices(payload?.prices);
            if (points.length >= 2) {
              const summary = computeSeriesSummary(points);
              const result: HistoricalSeriesResult = {
                symbol,
                coingeckoId,
                timeframe,
                points,
                periodHighUsd: summary.periodHighUsd,
                periodLowUsd: summary.periodLowUsd,
                periodChangePct: summary.periodChangePct,
                fetchedAtIso: new Date().toISOString(),
                sourceLabel: 'CoinGecko Market Chart',
                isCachedFallback: false,
                cacheAgeMs: 0,
                status: 'ready',
                errorMessage: null,
              };
              const cacheEntry: CacheEntry = { cachedAtMs: Date.now(), result };
              memoryHistoryCache.set(key, cacheEntry);
              writeSessionCache(key, cacheEntry);
              return result;
            }
          }
        } catch {
          // Proceed to secondary observed historical endpoint if not aborted externally
        }

        // Secondary observed public CORS historical provider (Binance Vision Klines)
        const binancePoints = await fetchBinanceFallbackSeries(
          symbol,
          tfMeta,
          controller.signal
        ).catch(() => null);

        if (binancePoints && binancePoints.length >= 2) {
          const summary = computeSeriesSummary(binancePoints);
          const result: HistoricalSeriesResult = {
            symbol,
            coingeckoId,
            timeframe,
            points: binancePoints,
            periodHighUsd: summary.periodHighUsd,
            periodLowUsd: summary.periodLowUsd,
            periodChangePct: summary.periodChangePct,
            fetchedAtIso: new Date().toISOString(),
            sourceLabel: 'Binance Spot Klines',
            isCachedFallback: false,
            cacheAgeMs: 0,
            status: 'ready',
            errorMessage: null,
          };
          const cacheEntry: CacheEntry = { cachedAtMs: Date.now(), result };
          memoryHistoryCache.set(key, cacheEntry);
          writeSessionCache(key, cacheEntry);
          return result;
        }

        if (existing) {
          return {
            ...existing.result,
            isCachedFallback: true,
            cacheAgeMs: Math.max(0, Date.now() - existing.cachedAtMs),
            status: sawRateLimit ? 'rate-limited' : 'ready',
            errorMessage: sawRateLimit
              ? 'Live history rate limit reached. Showing last verified snapshot.'
              : 'Live history refresh failed. Showing cached series.',
          };
        }

        return {
          symbol,
          coingeckoId,
          timeframe,
          points: [],
          periodHighUsd: null,
          periodLowUsd: null,
          periodChangePct: null,
          fetchedAtIso: new Date().toISOString(),
          sourceLabel: 'Historical Feed Unavailable',
          isCachedFallback: false,
          cacheAgeMs: 0,
          status: sawRateLimit ? 'rate-limited' : 'error',
          errorMessage: sawRateLimit
            ? 'Historical chart provider rate limit reached (HTTP 429). Please retry in a moment.'
            : `Unable to load ${symbol} ${timeframe} historical series.`,
        };
      } finally {
        window.clearTimeout(timeout);
        if (inFlightRequests.get(key) === pending) {
          inFlightRequests.delete(key);
        }
      }
    })();

    inFlightRequests.set(key, pending);
  }

  if (!options?.signal) {
    return pending;
  }

  return await new Promise<HistoricalSeriesResult>((resolve, reject) => {
    const onAbort = () => {
      reject(new DOMException('Aborted', 'AbortError'));
    };
    if (options.signal!.aborted) {
      onAbort();
      return;
    }
    options.signal!.addEventListener('abort', onAbort, { once: true });
    pending!
      .then((res) => {
        options.signal?.removeEventListener('abort', onAbort);
        resolve(res);
      })
      .catch((err) => {
        options.signal?.removeEventListener('abort', onAbort);
        reject(err);
      });
  });
}

export interface ComparisonNormalizedSeries {
  symbol: CryptoSymbol;
  color: string;
  points: Array<{
    timestampMs: number;
    priceUsd: number;
    pctReturn: number;
  }>;
  latestPctReturn: number | null;
}

export function buildNormalizedComparisonSeries(
  entries: Array<{ symbol: CryptoSymbol; color: string; points: HistoricalPricePoint[] }>
): {
  overlapStartMs: number | null;
  overlapEndMs: number | null;
  series: ComparisonNormalizedSeries[];
} {
  const populated = entries.filter((e) => e.points.length >= 2);
  if (populated.length === 0) {
    return { overlapStartMs: null, overlapEndMs: null, series: [] };
  }

  const overlapStartMs = Math.max(
    ...populated.map((s) => s.points[0].timestampMs)
  );
  const overlapEndMs = Math.min(
    ...populated.map((s) => s.points[s.points.length - 1].timestampMs)
  );

  if (overlapEndMs <= overlapStartMs) {
    return { overlapStartMs: null, overlapEndMs: null, series: [] };
  }

  const series: ComparisonNormalizedSeries[] = populated.map((entry) => {
    const windowed = entry.points.filter(
      (pt) => pt.timestampMs >= overlapStartMs && pt.timestampMs <= overlapEndMs
    );
    const usable = windowed.length >= 2 ? windowed : entry.points;
    const basePrice = usable[0].priceUsd;

    const normalizedPoints = usable.map((pt) => ({
      timestampMs: pt.timestampMs,
      priceUsd: pt.priceUsd,
      pctReturn: basePrice > 0 ? ((pt.priceUsd - basePrice) / basePrice) * 100 : 0,
    }));

    const latest = normalizedPoints[normalizedPoints.length - 1];
    return {
      symbol: entry.symbol,
      color: entry.color,
      points: normalizedPoints,
      latestPctReturn: latest ? latest.pctReturn : null,
    };
  });

  return { overlapStartMs, overlapEndMs, series };
}
