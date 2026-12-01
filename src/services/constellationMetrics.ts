import { CryptoSymbol, MarketPriceEntry } from '@/src/types';
import { COMMERCIAL_TOKENS } from '@/src/three/director/sceneDefinitions';

export type MomentumPolarity = 'up' | 'down' | 'neutral' | 'unavailable';

export interface ConstellationMetric {
  /** Bounded logarithmic market-cap scale multiplier in [0.80, 1.18]; 1.0 if unavailable */
  capScaleMultiplier: number;
  /** Semantic momentum classification derived strictly from finite change24h */
  momentum: MomentumPolarity;
  /** Subtle orbital activity cadence multiplier in [0.86, 1.22]; 1.0 if unavailable */
  activityCadence: number;
}

const NEUTRAL_METRIC: ConstellationMetric = {
  capScaleMultiplier: 1.0,
  momentum: 'unavailable',
  activityCadence: 1.0,
};

/**
 * Maps finite positive 24h market capitalization & volume strictly into bounded
 * visual multipliers without ever producing NaN, zero, or oversized outliers.
 */
export function computeConstellationMetrics(
  telemetry: Partial<
    Record<
      CryptoSymbol,
      Pick<MarketPriceEntry, 'marketCapUsd' | 'volume24hUsd' | 'change24h'>
    >
  > | undefined
): Record<CryptoSymbol, ConstellationMetric> {
  const result = {} as Record<CryptoSymbol, ConstellationMetric>;

  if (!telemetry) {
    for (const sym of COMMERCIAL_TOKENS) {
      result[sym] = NEUTRAL_METRIC;
    }
    return result;
  }

  const logCaps: number[] = [];
  const logVols: number[] = [];

  for (const sym of COMMERCIAL_TOKENS) {
    const entry = telemetry[sym];
    if (
      entry?.marketCapUsd !== null &&
      entry?.marketCapUsd !== undefined &&
      Number.isFinite(entry.marketCapUsd) &&
      entry.marketCapUsd > 0
    ) {
      logCaps.push(Math.log10(entry.marketCapUsd));
    }
    if (
      entry?.volume24hUsd !== null &&
      entry?.volume24hUsd !== undefined &&
      Number.isFinite(entry.volume24hUsd) &&
      entry.volume24hUsd > 0
    ) {
      logVols.push(Math.log10(entry.volume24hUsd));
    }
  }

  const minCap = logCaps.length >= 2 ? Math.min(...logCaps) : 0;
  const maxCap = logCaps.length >= 2 ? Math.max(...logCaps) : 0;
  const capSpan = maxCap - minCap;

  const minVol = logVols.length >= 2 ? Math.min(...logVols) : 0;
  const maxVol = logVols.length >= 2 ? Math.max(...logVols) : 0;
  const volSpan = maxVol - minVol;

  for (const sym of COMMERCIAL_TOKENS) {
    const entry = telemetry[sym];
    if (!entry) {
      result[sym] = NEUTRAL_METRIC;
      continue;
    }

    let capScaleMultiplier = 1.0;
    if (
      entry.marketCapUsd !== null &&
      Number.isFinite(entry.marketCapUsd) &&
      entry.marketCapUsd > 0 &&
      capSpan > 0.05
    ) {
      const t = Math.max(
        0,
        Math.min(1, (Math.log10(entry.marketCapUsd) - minCap) / capSpan)
      );
      capScaleMultiplier = 0.80 + t * 0.38; // [0.80, 1.18]
    }

    let activityCadence = 1.0;
    if (
      entry.volume24hUsd !== null &&
      Number.isFinite(entry.volume24hUsd) &&
      entry.volume24hUsd > 0 &&
      volSpan > 0.05
    ) {
      const tv = Math.max(
        0,
        Math.min(1, (Math.log10(entry.volume24hUsd) - minVol) / volSpan)
      );
      activityCadence = 0.86 + tv * 0.36; // [0.86, 1.22]
    }

    let momentum: MomentumPolarity = 'unavailable';
    if (entry.change24h !== null && Number.isFinite(entry.change24h)) {
      if (Math.abs(entry.change24h) < 0.05) {
        momentum = 'neutral';
      } else if (entry.change24h > 0) {
        momentum = 'up';
      } else {
        momentum = 'down';
      }
    }

    result[sym] = {
      capScaleMultiplier,
      momentum,
      activityCadence,
    };
  }

  return result;
}
