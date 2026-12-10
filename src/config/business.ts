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
    regionFocus: 'Independent Digital Asset Exchange',
    settlementCurrency: 'NGN',
    supportedFiats: ['NGN', 'USD'],
  },

  contact: {
    // Configure team WhatsApp number in international digits without "+" (e.g. "234XXXXXXXXXX")
    whatsappNumber: '',
    email: '',
    socials: [],
    operatingHours: '',
  },

  policies: {
    manualConfirmationNotice:
      'All ProwlX transactions are manually confirmed before settlement. Nothing on this website executes automatically or holds your funds.',
    noGiftCardPurchaseFromCustomersNotice:
      'ProwlX sells digital gift cards to customers only — we do not buy gift cards from customers or request redemption codes.',
    forexFutureNotice:
      'Foreign exchange services are not currently active.',
    securityBoundaryNotice:
      'ProwlX will never request wallet seed phrases, private keys, gift card redemption PINs, or banking passwords.',
    indicativeRateDisclaimer:
      'Market prices and NGN estimates are shown for orientation only and are not binding quotes. Final rates are confirmed directly on WhatsApp.',
  },

  limits: {
    minOrderUsdEquivalent: 10,
    maxOrderUsdEquivalent: 50000,
    note: 'Large or custom transactions above standard limits can still be quoted directly on WhatsApp.',
  },

  exchangeRate: {
    mode: 'operator_quoted',
    summary:
      'Quotes are calculated and confirmed personally on request based on current market conditions, order size, and your selected network.',
  },

  marketProviders: {
    bybitSpotBaseUrl: 'https://api.bybit.com',
    bybitP2pProxyUrl: '',
  },

  manualP2PRates: {
    customerBuyUsdtNgn: null,
    customerSellUsdtNgn: null,
    updatedAt: null,
    note: 'Reference rate only. Final rate is confirmed directly on WhatsApp.',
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
      note: 'Native Bitcoin network',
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
      note: 'Low-fee Tron network',
    },
    bep20: {
      id: 'bep20',
      name: 'BNB Smart Chain (BEP20)',
      shortLabel: 'BEP20',
      note: 'BNB Smart Chain network',
    },
    spl: {
      id: 'spl',
      name: 'Solana (SPL)',
      shortLabel: 'SPL',
      note: 'Fast Solana network',
    },
    arbitrum: {
      id: 'arbitrum',
      name: 'Arbitrum One',
      shortLabel: 'ARB',
      note: 'Ethereum Layer-2 network',
    },
    base: {
      id: 'base',
      name: 'Base',
      shortLabel: 'BASE',
      note: 'Ethereum Layer-2 network',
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
      description: 'Dollar-pegged stablecoin across major supported blockchain networks.',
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
      description: 'Leading decentralized cryptocurrency on the native Bitcoin network.',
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
      description: 'Programmable cryptocurrency across Ethereum mainnet and Layer-2 networks.',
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
      description: 'High-speed cryptocurrency on the native Solana network.',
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
      description: 'Native asset for BNB Smart Chain transactions.',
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
      description: 'Multi-chain dollar stablecoin across major supported networks.',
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
      availabilityNote: 'Region availability confirmed on request',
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
      availabilityNote: 'Region availability confirmed on request',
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
      availabilityNote: 'Region availability confirmed on request',
      accentHex: '#D4AF37',
      secondaryHex: '#A855F7',
      tagline: 'Online shopping & digital marketplace balance',
    },
    {
      id: 'playstation',
      name: 'PlayStation Store',
      brand: 'PlayStation',
      category: 'gaming',
      regions: ['US', 'UK'],
      denominations: [25, 50, 75, 100],
      currencySymbol: '$',
      availabilityNote: 'Region availability confirmed on request',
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
      availabilityNote: 'Region availability confirmed on request',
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
      availabilityNote: 'Region availability confirmed on request',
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
