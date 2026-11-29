import { BUSINESS_CONFIG } from '@/src/config/business';
import {
  CryptoSymbol,
  ExchangeDirection,
  ExchangeQuotePricingConfig,
  ExchangeQuoteResult,
  MarketPriceEntry,
  P2PRateSnapshot,
} from '@/src/types';

const SCALE_POW = 8;
const SCALE = 100_000_000n;
const BPS_DENOM = 10_000n;

/**
 * Converts a finite decimal number into a BigInt scaled by 10^8 without IEEE-754
 * cumulative drift in intermediate calculations.
 */
function toScaled(value: number): bigint {
  const normalized = value.toFixed(SCALE_POW);
  const negative = normalized.startsWith('-');
  const unsigned = negative ? normalized.slice(1) : normalized;
  const [wholePart = '0', fracPart = ''] = unsigned.split('.');
  const paddedFrac = fracPart.padEnd(SCALE_POW, '0').slice(0, SCALE_POW);
  const raw = BigInt(wholePart) * SCALE + BigInt(paddedFrac);
  return negative ? -raw : raw;
}

function fromScaled(scaled: bigint): number {
  const negative = scaled < 0n;
  const abs = negative ? -scaled : scaled;
  const whole = abs / SCALE;
  const frac = (abs % SCALE).toString().padStart(SCALE_POW, '0');
  const parsed = Number(`${negative ? '-' : ''}${whole.toString()}.${frac}`);
  return parsed;
}

function mulScaled(a: bigint, b: bigint): bigint {
  return (a * b + SCALE / 2n) / SCALE;
}

function applyBps(valueScaled: bigint, bps: number, mode: 'add' | 'sub'): bigint {
  const bpsScaled = BigInt(Math.round(bps));
  const factor =
    mode === 'add' ? BPS_DENOM + bpsScaled : BPS_DENOM - bpsScaled;
  return (valueScaled * factor + BPS_DENOM / 2n) / BPS_DENOM;
}

export interface CalculateQuoteInput {
  direction: ExchangeDirection;
  asset: CryptoSymbol;
  cryptoAmount: number;
  marketEntry: MarketPriceEntry | undefined;
  usdtUsdRate: number | null;
  p2p: P2PRateSnapshot;
  pricing?: ExchangeQuotePricingConfig;
}

function buildInvalidResult(
  direction: ExchangeDirection,
  asset: CryptoSymbol,
  cryptoAmount: number,
  p2p: P2PRateSnapshot,
  reason: string
): ExchangeQuoteResult {
  return {
    valid: false,
    reason,
    direction,
    asset,
    cryptoAmount: Number.isFinite(cryptoAmount) ? cryptoAmount : 0,
    spotPriceUsdt: null,
    usdtUsdRate: null,
    grossUsdtValuation: null,
    tradingCostUsdt: null,
    netOrTotalUsdt: null,
    p2pBaseRateNgn: null,
    effectiveRateNgnPerUsdt: null,
    merchantAdSideUsed:
      direction === 'buy' ? 'merchant-sell-ad' : 'merchant-buy-ad',
    indicativeNgnSettlement: null,
    indicativeUsdValuation: null,
    p2pSource: p2p.source,
    p2pSourceLabel: p2p.sourceLabel,
    p2pFreshness: p2p.freshness,
    isExecutable: false,
    requiresManualConfirmation: true,
  };
}

function resolveSpotPriceInUsdt(
  asset: CryptoSymbol,
  entry: MarketPriceEntry | undefined,
  usdtUsdRate: number | null
): number | null {
  if (asset === 'USDT') return 1;
  if (!entry) return null;
  if (typeof entry.priceUsdt === 'number' && Number.isFinite(entry.priceUsdt) && entry.priceUsdt > 0) {
    return entry.priceUsdt;
  }
  // Derive USDT valuation from USD spot price divided by actual USDT/USD price (never assume 1.0)
  if (
    typeof entry.priceUsd === 'number' &&
    Number.isFinite(entry.priceUsd) &&
    entry.priceUsd > 0 &&
    typeof usdtUsdRate === 'number' &&
    Number.isFinite(usdtUsdRate) &&
    usdtUsdRate > 0
  ) {
    return entry.priceUsd / usdtUsdRate;
  }
  return null;
}

function validatePricing(pricing: ExchangeQuotePricingConfig): string | null {
  const fields = [
    pricing.tradingCostBps,
    pricing.flatUsdtCost,
    pricing.buyMarginBps,
    pricing.sellMarginBps,
  ];
  if (fields.some((n) => !Number.isFinite(n) || n < 0)) {
    return 'Pricing parameters cannot be negative or non-finite.';
  }
  if (pricing.tradingCostBps >= 10000 || pricing.sellMarginBps >= 10000) {
    return 'Configured cost or sell margin exceeds 100%.';
  }
  return null;
}

/**
 * Separate calculation when a customer BUYS cryptocurrency.
 * Uses Bybit P2P merchant SELL ads (side=1) because the customer is buying USDT
 * liquidity from selling merchants before spot conversion into the target asset.
 */
export function calculateCustomerBuyQuote(
  input: Omit<CalculateQuoteInput, 'direction'>
): ExchangeQuoteResult {
  const pricing = input.pricing ?? BUSINESS_CONFIG.quotePricing;
  const pricingErr = validatePricing(pricing);
  if (pricingErr) {
    return buildInvalidResult('buy', input.asset, input.cryptoAmount, input.p2p, pricingErr);
  }

  if (!Number.isFinite(input.cryptoAmount) || input.cryptoAmount <= 0) {
    return buildInvalidResult(
      'buy',
      input.asset,
      input.cryptoAmount,
      input.p2p,
      'Enter a valid cryptocurrency amount greater than zero.'
    );
  }

  const spotPriceUsdt = resolveSpotPriceInUsdt(
    input.asset,
    input.marketEntry,
    input.usdtUsdRate
  );
  if (spotPriceUsdt === null) {
    return buildInvalidResult(
      'buy',
      input.asset,
      input.cryptoAmount,
      input.p2p,
      'Spot-market USDT valuation is currently unavailable.'
    );
  }

  const baseP2pRate = input.p2p.merchantSellUsdtNgn;
  if (
    !input.p2p.available ||
    baseP2pRate === null ||
    !Number.isFinite(baseP2pRate) ||
    baseP2pRate <= 0
  ) {
    return buildInvalidResult(
      'buy',
      input.asset,
      input.cryptoAmount,
      input.p2p,
      'Request a live quote'
    );
  }

  const amountScaled = toScaled(input.cryptoAmount);
  const spotScaled = toScaled(spotPriceUsdt);
  const grossUsdtScaled = mulScaled(amountScaled, spotScaled);

  const flatCostScaled = toScaled(pricing.flatUsdtCost);
  const totalWithBpsScaled = applyBps(grossUsdtScaled, pricing.tradingCostBps, 'add');
  const totalUsdtScaled = totalWithBpsScaled + flatCostScaled;
  const tradingCostUsdtScaled = totalUsdtScaled - grossUsdtScaled;

  const baseRateScaled = toScaled(baseP2pRate);
  const effectiveRateScaled = applyBps(baseRateScaled, pricing.buyMarginBps, 'add');
  const indicativeNgnScaled = mulScaled(totalUsdtScaled, effectiveRateScaled);

  const indicativeUsdValuation =
    typeof input.usdtUsdRate === 'number' && input.usdtUsdRate > 0
      ? fromScaled(mulScaled(grossUsdtScaled, toScaled(input.usdtUsdRate)))
      : typeof input.marketEntry?.priceUsd === 'number'
        ? input.cryptoAmount * input.marketEntry.priceUsd
        : null;

  return {
    valid: true,
    reason: null,
    direction: 'buy',
    asset: input.asset,
    cryptoAmount: input.cryptoAmount,
    spotPriceUsdt,
    usdtUsdRate: input.usdtUsdRate,
    grossUsdtValuation: fromScaled(grossUsdtScaled),
    tradingCostUsdt: fromScaled(tradingCostUsdtScaled),
    netOrTotalUsdt: fromScaled(totalUsdtScaled),
    p2pBaseRateNgn: baseP2pRate,
    effectiveRateNgnPerUsdt: fromScaled(effectiveRateScaled),
    merchantAdSideUsed: 'merchant-sell-ad',
    indicativeNgnSettlement: Math.round(fromScaled(indicativeNgnScaled)),
    indicativeUsdValuation,
    p2pSource: input.p2p.source,
    p2pSourceLabel: input.p2p.sourceLabel,
    p2pFreshness: input.p2p.freshness,
    isExecutable: false,
    requiresManualConfirmation: true,
  };
}

/**
 * Separate calculation when a customer SELLS cryptocurrency.
 * Uses Bybit P2P merchant BUY ads (side=0) because the customer sells converted
 * USDT liquidity into buying merchant bids for NGN payout.
 */
export function calculateCustomerSellQuote(
  input: Omit<CalculateQuoteInput, 'direction'>
): ExchangeQuoteResult {
  const pricing = input.pricing ?? BUSINESS_CONFIG.quotePricing;
  const pricingErr = validatePricing(pricing);
  if (pricingErr) {
    return buildInvalidResult('sell', input.asset, input.cryptoAmount, input.p2p, pricingErr);
  }

  if (!Number.isFinite(input.cryptoAmount) || input.cryptoAmount <= 0) {
    return buildInvalidResult(
      'sell',
      input.asset,
      input.cryptoAmount,
      input.p2p,
      'Enter a valid cryptocurrency amount greater than zero.'
    );
  }

  const spotPriceUsdt = resolveSpotPriceInUsdt(
    input.asset,
    input.marketEntry,
    input.usdtUsdRate
  );
  if (spotPriceUsdt === null) {
    return buildInvalidResult(
      'sell',
      input.asset,
      input.cryptoAmount,
      input.p2p,
      'Spot-market USDT valuation is currently unavailable.'
    );
  }

  const baseP2pRate = input.p2p.merchantBuyUsdtNgn;
  if (
    !input.p2p.available ||
    baseP2pRate === null ||
    !Number.isFinite(baseP2pRate) ||
    baseP2pRate <= 0
  ) {
    return buildInvalidResult(
      'sell',
      input.asset,
      input.cryptoAmount,
      input.p2p,
      'Request a live quote'
    );
  }

  const amountScaled = toScaled(input.cryptoAmount);
  const spotScaled = toScaled(spotPriceUsdt);
  const grossUsdtScaled = mulScaled(amountScaled, spotScaled);

  const flatCostScaled = toScaled(pricing.flatUsdtCost);
  const afterBpsScaled = applyBps(grossUsdtScaled, pricing.tradingCostBps, 'sub');
  const netUsdtScaled = afterBpsScaled - flatCostScaled;

  if (netUsdtScaled <= 0n) {
    return buildInvalidResult(
      'sell',
      input.asset,
      input.cryptoAmount,
      input.p2p,
      'Amount is below minimum desk trading cost.'
    );
  }

  const tradingCostUsdtScaled = grossUsdtScaled - netUsdtScaled;
  const baseRateScaled = toScaled(baseP2pRate);
  const effectiveRateScaled = applyBps(baseRateScaled, pricing.sellMarginBps, 'sub');
  const indicativeNgnScaled = mulScaled(netUsdtScaled, effectiveRateScaled);

  const indicativeUsdValuation =
    typeof input.usdtUsdRate === 'number' && input.usdtUsdRate > 0
      ? fromScaled(mulScaled(grossUsdtScaled, toScaled(input.usdtUsdRate)))
      : typeof input.marketEntry?.priceUsd === 'number'
        ? input.cryptoAmount * input.marketEntry.priceUsd
        : null;

  return {
    valid: true,
    reason: null,
    direction: 'sell',
    asset: input.asset,
    cryptoAmount: input.cryptoAmount,
    spotPriceUsdt,
    usdtUsdRate: input.usdtUsdRate,
    grossUsdtValuation: fromScaled(grossUsdtScaled),
    tradingCostUsdt: fromScaled(tradingCostUsdtScaled),
    netOrTotalUsdt: fromScaled(netUsdtScaled),
    p2pBaseRateNgn: baseP2pRate,
    effectiveRateNgnPerUsdt: fromScaled(effectiveRateScaled),
    merchantAdSideUsed: 'merchant-buy-ad',
    indicativeNgnSettlement: Math.round(fromScaled(indicativeNgnScaled)),
    indicativeUsdValuation,
    p2pSource: input.p2p.source,
    p2pSourceLabel: input.p2p.sourceLabel,
    p2pFreshness: input.p2p.freshness,
    isExecutable: false,
    requiresManualConfirmation: true,
  };
}

export function calculateExchangeQuote(
  input: CalculateQuoteInput
): ExchangeQuoteResult {
  if (input.direction === 'buy') {
    return calculateCustomerBuyQuote(input);
  }
  return calculateCustomerSellQuote(input);
}

/**
 * Inverse calculation: given an indicative NGN amount and a configured/live P2P
 * quote state, compute the corresponding cryptocurrency amount.
 */
export function calculateCryptoAmountFromNgn(
  ngnAmount: number,
  direction: ExchangeDirection,
  asset: CryptoSymbol,
  marketEntry: MarketPriceEntry | undefined,
  usdtUsdRate: number | null,
  p2p: P2PRateSnapshot,
  pricing: ExchangeQuotePricingConfig = BUSINESS_CONFIG.quotePricing
): number | null {
  if (!Number.isFinite(ngnAmount) || ngnAmount <= 0) return null;
  if (validatePricing(pricing) !== null) return null;

  const spotPriceUsdt = resolveSpotPriceInUsdt(asset, marketEntry, usdtUsdRate);
  if (spotPriceUsdt === null || spotPriceUsdt <= 0) return null;

  const baseRate =
    direction === 'buy' ? p2p.merchantSellUsdtNgn : p2p.merchantBuyUsdtNgn;
  if (!p2p.available || baseRate === null || baseRate <= 0) return null;

  const effectiveRate =
    direction === 'buy'
      ? baseRate * (1 + pricing.buyMarginBps / 10000)
      : baseRate * (1 - pricing.sellMarginBps / 10000);
  if (effectiveRate <= 0) return null;

  const usdtEquiv = ngnAmount / effectiveRate;
  const grossUsdt =
    direction === 'buy'
      ? Math.max(0, usdtEquiv - pricing.flatUsdtCost) /
        (1 + pricing.tradingCostBps / 10000)
      : (usdtEquiv + pricing.flatUsdtCost) /
        Math.max(0.0001, 1 - pricing.tradingCostBps / 10000);

  const cryptoAmt = grossUsdt / spotPriceUsdt;
  return Number.isFinite(cryptoAmt) && cryptoAmt > 0 ? cryptoAmt : null;
}
