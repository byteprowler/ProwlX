export type ExchangeDirection = 'buy' | 'sell';

export type NetworkId =
  | 'bitcoin'
  | 'erc20'
  | 'trc20'
  | 'bep20'
  | 'spl'
  | 'arbitrum'
  | 'base';

export interface BlockchainNetwork {
  id: NetworkId;
  name: string;
  shortLabel: string;
  note: string;
}

export type CryptoSymbol = 'BTC' | 'ETH' | 'USDT' | 'SOL' | 'BNB' | 'USDC';

export interface CryptoAssetConfig {
  symbol: CryptoSymbol;
  name: string;
  coingeckoId: string;
  category: 'layer1' | 'stablecoin';
  decimals: number;
  supportedNetworks: NetworkId[];
  minAmount: number;
  maxAmount: number;
  description: string;
}

export type GiftCardCategory = 'tech' | 'gaming' | 'commerce';

export interface GiftCardProduct {
  id: string;
  name: string;
  brand: string;
  category: GiftCardCategory;
  regions: string[];
  denominations: number[];
  currencySymbol: string;
  availabilityNote: string;
  accentHex: string;
  secondaryHex: string;
  tagline: string;
}

export type SpotMarketSource = 'bybit-spot' | 'coingecko-reference' | 'unavailable';

export type P2PRateSource = 'bybit-p2p-adapter' | 'manual-operator' | 'unavailable';

export type RateFreshness = 'live' | 'stale' | 'manual' | 'unavailable';

export interface MarketPriceEntry {
  symbol: CryptoSymbol;
  coingeckoId: string;
  spotPair: string | null;
  priceUsdt: number | null;
  priceUsd: number | null;
  change24h: number | null;
  marketCapUsd: number | null;
  volume24hUsd: number | null;
  lastUpdated: string | null;
  source: SpotMarketSource;
}

export type MarketTimeframe = '24H' | '7D' | '30D' | '90D' | '1Y';

export interface HistoricalPricePoint {
  timestampMs: number;
  priceUsd: number;
}

export type HistoricalSeriesStatus = 'ready' | 'rate-limited' | 'error' | 'empty';

export interface HistoricalSeriesResult {
  symbol: CryptoSymbol;
  coingeckoId: string;
  timeframe: MarketTimeframe;
  points: HistoricalPricePoint[];
  periodHighUsd: number | null;
  periodLowUsd: number | null;
  periodChangePct: number | null;
  fetchedAtIso: string;
  sourceLabel: string;
  isCachedFallback: boolean;
  cacheAgeMs: number;
  status: HistoricalSeriesStatus;
  errorMessage: string | null;
}

export interface P2PRateSnapshot {
  /** Merchant SELL ad rate (side=1): NGN per 1 USDT when a customer BUYS crypto */
  merchantSellUsdtNgn: number | null;
  /** Merchant BUY ad rate (side=0): NGN per 1 USDT when a customer SELLS crypto */
  merchantBuyUsdtNgn: number | null;
  source: P2PRateSource;
  sourceLabel: string;
  freshness: RateFreshness;
  available: boolean;
  lastUpdated: string | null;
  statusMessage: string;
}

export type MarketFeedStatus = 'idle' | 'loading' | 'ready' | 'stale' | 'unavailable';

export interface MarketFeedState {
  status: MarketFeedStatus;
  prices: Record<CryptoSymbol, MarketPriceEntry>;
  spotSource: SpotMarketSource;
  spotSourceLabel: string;
  usdtUsdRate: number | null;
  isStale: boolean;
  fetchedAt: string | null;
  errorMessage: string | null;
}

export interface ExchangeQuotePricingConfig {
  tradingCostBps: number;
  flatUsdtCost: number;
  buyMarginBps: number;
  sellMarginBps: number;
}

export interface ExchangeQuoteResult {
  valid: boolean;
  reason: string | null;
  direction: ExchangeDirection;
  asset: CryptoSymbol;
  cryptoAmount: number;
  spotPriceUsdt: number | null;
  usdtUsdRate: number | null;
  grossUsdtValuation: number | null;
  tradingCostUsdt: number | null;
  netOrTotalUsdt: number | null;
  p2pBaseRateNgn: number | null;
  effectiveRateNgnPerUsdt: number | null;
  merchantAdSideUsed: 'merchant-sell-ad' | 'merchant-buy-ad';
  indicativeNgnSettlement: number | null;
  indicativeUsdValuation: number | null;
  p2pSource: P2PRateSource;
  p2pSourceLabel: string;
  p2pFreshness: RateFreshness;
  isExecutable: false;
  requiresManualConfirmation: true;
}

export type ProwlerVisualState =
  | 'dormant'
  | 'awakening'
  | 'active'
  | 'transformation'
  | 'resolution';

export interface CryptoQuotePayload {
  direction: ExchangeDirection;
  asset: CryptoSymbol;
  network: NetworkId;
  cryptoAmount: string;
  estimatedNgn?: number | null;
  estimatedUsdt?: number | null;
  quoteSourceLabel?: string;
  notes?: string;
}

export interface GiftCardQuotePayload {
  cardName: string;
  region: string;
  denomination: string;
  quantity: number;
  notes?: string;
}

export interface EnquiryPayload {
  name: string;
  topic: string;
  message: string;
}

export interface WhatsAppDispatchResult {
  isConfigured: boolean;
  url: string | null;
  message: string;
  configNotice: string | null;
}
