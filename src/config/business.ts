import {
  BlockchainNetwork,
  CryptoAssetConfig,
  CryptoSymbol,
  GiftCardProduct,
  NetworkId,
} from '@/src/types';

/**
 * CENTRAL BUSINESS CONFIGURATION — PROWLX
 * ---------------------------------------------------------------------------
 * Single source of truth for operator contact channels, supported digital
 * assets, compatible blockchain networks, gift card catalogue, limits, and
 * operational policies.
 *
 * IMPORTANT:
 * - Never invent or hardcode fake phone numbers, fake email addresses,
 *   or unverified regulatory licenses.
 * - Leave optional contact fields empty (`""`) until the business operator
 *   populates real production credentials. The UI automatically adapts when
 *   fields are unconfigured.
 */

export interface SocialLinkConfig {
  label: string;
  url: string;
}

export interface BusinessConfig {
  brand: {
    name: string;
    tagline: string;
    identity: string;
    philosophy: string;
    regionFocus: string;
    settlementCurrency: 'NGN';
    supportedFiats: Array<'NGN' | 'USD'>;
  };
  contact: {
    /**
     * International format digits only (e.g. "2348012345678").
     * Leave empty until configured by the business operator.
     */
    whatsappNumber: string;
    /** Optional operator email address. Displayed only when non-empty. */
    email: string;
    /** Optional social links. Displayed only when populated. */
    socials: SocialLinkConfig[];
    /** Optional operating hours string. Displayed only when non-empty. */
    operatingHours: string;
  };
  policies: {
    manualConfirmationNotice: string;
    noGiftCardPurchaseFromCustomersNotice: string;
    forexFutureNotice: string;
    securityBoundaryNotice: string;
    indicativeRateDisclaimer: string;
  };
  limits: {
    /** Guidance limits used for client-side request validation */
    minOrderUsdEquivalent: number;
    maxOrderUsdEquivalent: number;
    note: string;
  };
  exchangeRate: {
    mode: 'operator_quoted';
    summary: string;
  };
  marketProviders: {
    /** Public Bybit V5 Spot REST base URL (never add API keys or secrets here) */
    bybitSpotBaseUrl: string;
    /** Optional future authenticated backend proxy URL for Bybit P2P POST /v5/p2p/item/online */
    bybitP2pProxyUrl: string;
  };
  manualP2PRates: {
    /**
     * Explicit operator-supplied USDT/NGN rate when customer BUYS crypto (merchant sell ad reference).
     * Leave null until explicitly configured by the business operator. Never pre-fill fabricated prices.
     */
    customerBuyUsdtNgn: number | null;
    /**
     * Explicit operator-supplied USDT/NGN rate when customer SELLS crypto (merchant buy ad reference).
     * Leave null until explicitly configured by the business operator. Never pre-fill fabricated prices.
     */
    customerSellUsdtNgn: number | null;
    /** ISO timestamp when the operator last updated manual reference rates, or null */
    updatedAt: string | null;
    /** Transparent label shown whenever manual fallback rates are used */
    note: string;
  };
  quotePricing: {
    tradingCostBps: number;
    flatUsdtCost: number;
    buyMarginBps: number;
    sellMarginBps: number;
  };
  networks: Record<NetworkId, BlockchainNetwork>;
  cryptoAssets: CryptoAssetConfig[];
  giftCards: GiftCardProduct[];
}

export const BUSINESS_CONFIG: BusinessConfig = {
  brand: {
    name: 'ProwlX',
    tagline: 'Value Never Sleeps.',
    identity: 'The Digital Predator',
    philosophy: 'Nocturnal Futurism',
    regionFocus: 'Nigeria · Direct NGN Settlement',
    settlementCurrency: 'NGN',
    supportedFiats: ['NGN', 'USD'],
  },

  contact: {
    // Configure operator WhatsApp number in international digits without "+" (e.g. "234XXXXXXXXXX")
    whatsappNumber: '',
    email: '',
    socials: [],
    operatingHours: '',
  },

  policies: {
    manualConfirmationNotice:
      'All ProwlX transactions are manually quoted, confirmed, and settled directly with the operator. Nothing on this interface executes automatically or holds custody of funds.',
    noGiftCardPurchaseFromCustomersNotice:
      'ProwlX sells digital gift cards to customers and does not currently purchase gift cards from customers.',
    forexFutureNotice:
      'Foreign exchange desk services are not currently active.',
    securityBoundaryNotice:
      'ProwlX will never request wallet seed phrases, private keys, gift card redemption PINs, or banking passwords.',
    indicativeRateDisclaimer:
      'Spot market valuations and P2P or manual NGN references are shown for orientation only and are never executable quotes. Every order requires manual operator confirmation via WhatsApp.',
  },

  limits: {
    minOrderUsdEquivalent: 10,
    maxOrderUsdEquivalent: 50000,
    note: 'Large block orders above standard desk guidance can still be quoted directly with the operator.',
  },

  exchangeRate: {
    mode: 'operator_quoted',
    summary:
      'Live desk quotes are calculated manually at request time based on spot liquidity, P2P market depth, order size, and NGN settlement rail.',
  },

  marketProviders: {
    bybitSpotBaseUrl: 'https://api.bybit.com',
    bybitP2pProxyUrl: '',
  },

  manualP2PRates: {
    customerBuyUsdtNgn: null,
    customerSellUsdtNgn: null,
    updatedAt: null,
    note: 'Manual operator reference rate (not a live Bybit P2P feed). Final settlement confirmed on WhatsApp.',
  },

  quotePricing: {
    tradingCostBps: 0,
    flatUsdtCost: 0,
    buyMarginBps: 0,
    sellMarginBps: 0,
  },

  networks: {
    bitcoin: {
      id: 'bitcoin',
      name: 'Bitcoin Mainnet',
      shortLabel: 'BTC',
      note: 'Native Bitcoin settlement network',
    },
    erc20: {
      id: 'erc20',
      name: 'Ethereum (ERC20)',
      shortLabel: 'ERC20',
      note: 'Ethereum mainnet standard',
    },
    trc20: {
      id: 'trc20',
      name: 'Tron (TRC20)',
      shortLabel: 'TRC20',
      note: 'Low-fee Tron token rail',
    },
    bep20: {
      id: 'bep20',
      name: 'BNB Smart Chain (BEP20)',
      shortLabel: 'BEP20',
      note: 'BNB Smart Chain rail',
    },
    spl: {
      id: 'spl',
      name: 'Solana (SPL)',
      shortLabel: 'SPL',
      note: 'High-throughput Solana network',
    },
    arbitrum: {
      id: 'arbitrum',
      name: 'Arbitrum One',
      shortLabel: 'ARB',
      note: 'Ethereum Layer-2 rollup',
    },
    base: {
      id: 'base',
      name: 'Base',
      shortLabel: 'BASE',
      note: 'Optimistic Ethereum Layer-2',
    },
  },

  cryptoAssets: [
    {
      symbol: 'USDT',
      name: 'Tether USD',
      coingeckoId: 'tether',
      category: 'stablecoin',
      decimals: 2,
      supportedNetworks: ['trc20', 'erc20', 'bep20', 'spl', 'arbitrum'],
      minAmount: 10,
      maxAmount: 50000,
      description: 'Dollar-pegged liquidity rail for NGN settlement and digital commerce.',
    },
    {
      symbol: 'BTC',
      name: 'Bitcoin',
      coingeckoId: 'bitcoin',
      category: 'layer1',
      decimals: 6,
      supportedNetworks: ['bitcoin'],
      minAmount: 0.0002,
      maxAmount: 2,
      description: 'Primary decentralized settlement asset on native Bitcoin rails.',
    },
    {
      symbol: 'ETH',
      name: 'Ethereum',
      coingeckoId: 'ethereum',
      category: 'layer1',
      decimals: 5,
      supportedNetworks: ['erc20', 'arbitrum', 'base'],
      minAmount: 0.005,
      maxAmount: 25,
      description: 'Programmable settlement network across mainnet and L2 rollups.',
    },
    {
      symbol: 'SOL',
      name: 'Solana',
      coingeckoId: 'solana',
      category: 'layer1',
      decimals: 3,
      supportedNetworks: ['spl'],
      minAmount: 0.1,
      maxAmount: 300,
      description: 'Sub-second Layer-1 execution on the native Solana network.',
    },
    {
      symbol: 'BNB',
      name: 'BNB',
      coingeckoId: 'binancecoin',
      category: 'layer1',
      decimals: 4,
      supportedNetworks: ['bep20'],
      minAmount: 0.02,
      maxAmount: 100,
      description: 'Native asset powering BNB Smart Chain settlements.',
    },
    {
      symbol: 'USDC',
      name: 'USD Coin',
      coingeckoId: 'usd-coin',
      category: 'stablecoin',
      decimals: 2,
      supportedNetworks: ['erc20', 'spl', 'arbitrum', 'base', 'bep20'],
      minAmount: 10,
      maxAmount: 50000,
      description: 'Multi-chain dollar stablecoin across Ethereum L2, Solana, and BSC.',
    },
  ],

  giftCards: [
    {
      id: 'apple',
      name: 'Apple Gift Card',
      brand: 'Apple',
      category: 'tech',
      regions: ['US', 'UK', 'CA'],
      denominations: [25, 50, 100, 200],
      currencySymbol: '$',
      availabilityNote: 'Confirm region stock with operator',
      accentHex: '#A855F7',
      secondaryHex: '#E8E8F0',
      tagline: 'App Store, Apple Music, iCloud+ & digital services',
    },
    {
      id: 'steam',
      name: 'Steam Wallet Card',
      brand: 'Steam',
      category: 'gaming',
      regions: ['US', 'UK', 'EU'],
      denominations: [20, 50, 100],
      currencySymbol: '$',
      availabilityNote: 'Confirm region stock with operator',
      accentHex: '#7C3AED',
      secondaryHex: '#C084FC',
      tagline: 'PC game library, add-ons & community market credit',
    },
    {
      id: 'amazon',
      name: 'Amazon Gift Card',
      brand: 'Amazon',
      category: 'commerce',
      regions: ['US', 'UK', 'DE'],
      denominations: [25, 50, 100, 250],
      currencySymbol: '$',
      availabilityNote: 'Confirm region stock with operator',
      accentHex: '#D4AF37',
      secondaryHex: '#A855F7',
      tagline: 'Global e-commerce & digital marketplace balance',
    },
    {
      id: 'playstation',
      name: 'PlayStation Store',
      brand: 'PlayStation',
      category: 'gaming',
      regions: ['US', 'UK'],
      denominations: [25, 50, 75, 100],
      currencySymbol: '$',
      availabilityNote: 'Confirm region stock with operator',
      accentHex: '#7C3AED',
      secondaryHex: '#E8E8F0',
      tagline: 'PSN wallet funding, PlayStation Plus & digital titles',
    },
    {
      id: 'xbox',
      name: 'Xbox Digital Card',
      brand: 'Xbox',
      category: 'gaming',
      regions: ['US', 'UK'],
      denominations: [25, 50, 100],
      currencySymbol: '$',
      availabilityNote: 'Confirm region stock with operator',
      accentHex: '#C084FC',
      secondaryHex: '#D4AF37',
      tagline: 'Xbox Game Pass, console titles & Microsoft Store credit',
    },
    {
      id: 'google-play',
      name: 'Google Play Card',
      brand: 'Google Play',
      category: 'tech',
      regions: ['US', 'UK'],
      denominations: [15, 25, 50, 100],
      currencySymbol: '$',
      availabilityNote: 'Confirm region stock with operator',
      accentHex: '#A855F7',
      secondaryHex: '#D4AF37',
      tagline: 'Android apps, subscriptions, books & digital media',
    },
  ],
};

export function getAssetConfig(symbol: CryptoSymbol): CryptoAssetConfig {
  return (
    BUSINESS_CONFIG.cryptoAssets.find((a) => a.symbol === symbol) ??
    BUSINESS_CONFIG.cryptoAssets[0]
  );
}

export function getNetworksForAsset(symbol: CryptoSymbol): BlockchainNetwork[] {
  const asset = getAssetConfig(symbol);
  return asset.supportedNetworks
    .map((id) => BUSINESS_CONFIG.networks[id])
    .filter(Boolean);
}
