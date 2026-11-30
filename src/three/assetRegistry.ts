import { CryptoSymbol } from '@/src/types';

export type VisualTokenSymbol = CryptoSymbol | 'TRX' | 'XRP';

export interface NormalizedCropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface CryptoVisualAssetDefinition {
  id: VisualTokenSymbol;
  brandName: string;
  commerciallyAvailable: boolean;
  representation: 'medallion' | 'eth-crystal' | 'sol-bars';
  logoTexturePath: string;
  frontArtworkPath: string;
  cropRadiusRatio?: number;
  geometry: {
    radius: number;
    thickness: number;
    rimTube: number;
    bevelThickness?: number;
    bevelSize?: number;
  };
  material: {
    surfaceFinish: 'brushed-gold' | 'enamel-platinum' | 'faceted-crystal' | 'iridescent-bars' | 'anodized-obsidian';
    primaryColor: string;
    rimColor: string;
    accentColor: string;
    roughness: number;
    metalness: number;
    clearcoat: number;
    envMapIntensity: number;
    localLightColor: string;
  };
  interaction: {
    draggable: boolean;
    selectable: boolean;
    idleSwayAmplitude: number;
  };
}

export interface GiftCardVisualAssetDefinition {
  id: string;
  brandName: string;
  commerciallyAvailable: boolean;
  logoTexturePath: string;
  frontArtworkPath: string;
  frontCropRect: NormalizedCropRect;
  rearTheme: {
    mode: 'light' | 'dark';
    accentColor: string;
  };
  geometry: {
    width: number;
    height: number;
    depth: number;
    cornerRadius: number;
    bevelThickness: number;
    bevelSize: number;
    bevelSegments: number;
  };
  material: {
    surfaceFinish: 'pearl-satin' | 'matte-slate' | 'matte-obsidian' | 'high-gloss' | 'anodized-matte' | 'gloss-pearl';
    rimColor: string;
    roughness: number;
    metalness: number;
    clearcoat: number;
    clearcoatRoughness: number;
    envMapIntensity: number;
  };
  interaction: {
    draggable: boolean;
    flippable: boolean;
    selectable: boolean;
    idleSwayAmplitude: number;
  };
}

/**
 * Reusable cryptocurrency visual asset definitions decoupled from commercial availability.
 * Official reference assets live locally under /public/assets/aistudio/.
 */
export const CRYPTO_VISUAL_ASSETS: Record<VisualTokenSymbol, CryptoVisualAssetDefinition> = {
  BTC: {
    id: 'BTC',
    brandName: 'Bitcoin',
    commerciallyAvailable: true,
    representation: 'medallion',
    logoTexturePath: '/assets/aistudio/Bitcoin.svg_160d6e7b.webp',
    frontArtworkPath: '/assets/aistudio/Bitcoin.svg_160d6e7b.webp',
    cropRadiusRatio: 0.485,
    geometry: {
      radius: 0.9,
      thickness: 0.15,
      rimTube: 0.055,
    },
    material: {
      surfaceFinish: 'brushed-gold',
      primaryColor: '#F7931A',
      rimColor: '#DDA83A',
      accentColor: '#F59E0B',
      roughness: 0.72,
      metalness: 0.78,
      clearcoat: 0.14,
      envMapIntensity: 0.58,
      localLightColor: '#F59E0B',
    },
    interaction: {
      draggable: true,
      selectable: true,
      idleSwayAmplitude: 0.34,
    },
  },
  ETH: {
    id: 'ETH',
    brandName: 'Ethereum',
    commerciallyAvailable: true,
    representation: 'eth-crystal',
    logoTexturePath: '/assets/aistudio/ethereum-eth-logo_7af0cf14.png',
    frontArtworkPath: '/assets/aistudio/ethereum-eth-logo_7af0cf14.png',
    geometry: {
      radius: 0.82,
      thickness: 0.16,
      rimTube: 0.04,
      bevelThickness: 0.05,
      bevelSize: 0.04,
    },
    material: {
      surfaceFinish: 'faceted-crystal',
      primaryColor: '#9AA4BE',
      rimColor: '#C8D0E4',
      accentColor: '#627EEA',
      roughness: 0.24,
      metalness: 0.74,
      clearcoat: 0.22,
      envMapIntensity: 0.62,
      localLightColor: '#818CF8',
    },
    interaction: {
      draggable: true,
      selectable: true,
      idleSwayAmplitude: 0.36,
    },
  },
  USDT: {
    id: 'USDT',
    brandName: 'Tether USD',
    commerciallyAvailable: true,
    representation: 'medallion',
    logoTexturePath: '/assets/aistudio/images_458e7d2a.png',
    frontArtworkPath: '/assets/aistudio/images_458e7d2a.png',
    geometry: {
      radius: 0.9,
      thickness: 0.15,
      rimTube: 0.05,
    },
    material: {
      surfaceFinish: 'enamel-platinum',
      primaryColor: '#26A17B',
      rimColor: '#CBD5E1',
      accentColor: '#26A17B',
      roughness: 0.76,
      metalness: 0.8,
      clearcoat: 0.18,
      envMapIntensity: 0.52,
      localLightColor: '#14B8A6',
    },
    interaction: {
      draggable: true,
      selectable: true,
      idleSwayAmplitude: 0.32,
    },
  },
  USDC: {
    id: 'USDC',
    brandName: 'USD Coin',
    commerciallyAvailable: true,
    representation: 'medallion',
    logoTexturePath: '/assets/aistudio/usdc_8c683f3f.jpg',
    frontArtworkPath: '/assets/aistudio/usdc_8c683f3f.jpg',
    cropRadiusRatio: 0.305,
    geometry: {
      radius: 0.89,
      thickness: 0.15,
      rimTube: 0.048,
    },
    material: {
      surfaceFinish: 'enamel-platinum',
      primaryColor: '#2775CA',
      rimColor: '#CBD5E1',
      accentColor: '#2775CA',
      roughness: 0.76,
      metalness: 0.8,
      clearcoat: 0.18,
      envMapIntensity: 0.52,
      localLightColor: '#3B82F6',
    },
    interaction: {
      draggable: true,
      selectable: true,
      idleSwayAmplitude: 0.32,
    },
  },
  SOL: {
    id: 'SOL',
    brandName: 'Solana',
    commerciallyAvailable: true,
    representation: 'sol-bars',
    logoTexturePath: '/assets/aistudio/solana1243.logowik.com_831f0999.webp',
    frontArtworkPath: '/assets/aistudio/solana1243.logowik.com_831f0999.webp',
    geometry: {
      radius: 0.88,
      thickness: 0.14,
      rimTube: 0.04,
      bevelThickness: 0.025,
      bevelSize: 0.02,
    },
    material: {
      surfaceFinish: 'iridescent-bars',
      primaryColor: '#14F195',
      rimColor: '#18181F',
      accentColor: '#9945FF',
      roughness: 0.26,
      metalness: 0.42,
      clearcoat: 0.24,
      envMapIntensity: 0.54,
      localLightColor: '#A855F7',
    },
    interaction: {
      draggable: true,
      selectable: true,
      idleSwayAmplitude: 0.34,
    },
  },
  BNB: {
    id: 'BNB',
    brandName: 'BNB',
    commerciallyAvailable: true,
    representation: 'medallion',
    logoTexturePath: '/assets/aistudio/images__1__064cfd8b.png',
    frontArtworkPath: '/assets/aistudio/images__1__064cfd8b.png',
    geometry: {
      radius: 0.89,
      thickness: 0.15,
      rimTube: 0.048,
    },
    material: {
      surfaceFinish: 'brushed-gold',
      primaryColor: '#F3BA2F',
      rimColor: '#DFAC38',
      accentColor: '#F3BA2F',
      roughness: 0.72,
      metalness: 0.76,
      clearcoat: 0.14,
      envMapIntensity: 0.58,
      localLightColor: '#F3BA2F',
    },
    interaction: {
      draggable: true,
      selectable: true,
      idleSwayAmplitude: 0.32,
    },
  },
  TRX: {
    id: 'TRX',
    brandName: 'TRON',
    commerciallyAvailable: false,
    representation: 'medallion',
    logoTexturePath: '/assets/aistudio/trx_d6d5913e.png',
    frontArtworkPath: '/assets/aistudio/trx_d6d5913e.png',
    geometry: {
      radius: 0.86,
      thickness: 0.14,
      rimTube: 0.045,
    },
    material: {
      surfaceFinish: 'enamel-platinum',
      primaryColor: '#EB0029',
      rimColor: '#CBD5E1',
      accentColor: '#EB0029',
      roughness: 0.76,
      metalness: 0.78,
      clearcoat: 0.16,
      envMapIntensity: 0.5,
      localLightColor: '#EF4444',
    },
    interaction: {
      draggable: true,
      selectable: false,
      idleSwayAmplitude: 0.32,
    },
  },
  XRP: {
    id: 'XRP',
    brandName: 'XRP',
    commerciallyAvailable: false,
    representation: 'medallion',
    logoTexturePath: '/assets/aistudio/xrp_71cbba3c.png',
    frontArtworkPath: '/assets/aistudio/xrp_71cbba3c.png',
    cropRadiusRatio: 0.455,
    geometry: {
      radius: 0.86,
      thickness: 0.14,
      rimTube: 0.045,
    },
    material: {
      surfaceFinish: 'anodized-obsidian',
      primaryColor: '#111216',
      rimColor: '#9CA3AF',
      accentColor: '#CBD5E1',
      roughness: 0.78,
      metalness: 0.82,
      clearcoat: 0.16,
      envMapIntensity: 0.52,
      localLightColor: '#94A3B8',
    },
    interaction: {
      draggable: true,
      selectable: false,
      idleSwayAmplitude: 0.32,
    },
  },
};

/**
 * Reusable gift card visual asset definitions mapped directly to official product references.
 * Portrait proportions (1.24 x 1.76) match authentic retail gift card artwork without distortion.
 */
export const GIFT_CARD_VISUAL_ASSETS: Record<string, GiftCardVisualAssetDefinition> = {
  apple: {
    id: 'apple',
    brandName: 'Apple',
    commerciallyAvailable: true,
    logoTexturePath: '/assets/aistudio/BKAPPLE020_apple_gift_card_20_bf0a9a0c.jpg',
    frontArtworkPath: '/assets/aistudio/BKAPPLE020_apple_gift_card_20_bf0a9a0c.jpg',
    frontCropRect: { sx: 0.168, sy: 0.015, sw: 0.664, sh: 0.97 },
    rearTheme: { mode: 'light', accentColor: '#1D1D1F' },
    geometry: {
      width: 1.24,
      height: 1.76,
      depth: 0.044,
      cornerRadius: 0.085,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    },
    material: {
      surfaceFinish: 'pearl-satin',
      rimColor: '#D1D5DB',
      roughness: 0.8,
      metalness: 0.02,
      clearcoat: 0.12,
      clearcoatRoughness: 0.42,
      envMapIntensity: 0.3,
    },
    interaction: {
      draggable: true,
      flippable: true,
      selectable: true,
      idleSwayAmplitude: 0.2,
    },
  },
  steam: {
    id: 'steam',
    brandName: 'Steam',
    commerciallyAvailable: true,
    logoTexturePath: '/assets/aistudio/images_a7478516.jfif',
    frontArtworkPath: '/assets/aistudio/images_a7478516.jfif',
    frontCropRect: { sx: 0.296, sy: 0.208, sw: 0.408, sh: 0.584 },
    rearTheme: { mode: 'dark', accentColor: '#66C0F4' },
    geometry: {
      width: 1.24,
      height: 1.76,
      depth: 0.044,
      cornerRadius: 0.085,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    },
    material: {
      surfaceFinish: 'matte-slate',
      rimColor: '#2A475E',
      roughness: 0.78,
      metalness: 0.06,
      clearcoat: 0.08,
      clearcoatRoughness: 0.52,
      envMapIntensity: 0.3,
    },
    interaction: {
      draggable: true,
      flippable: true,
      selectable: true,
      idleSwayAmplitude: 0.2,
    },
  },
  amazon: {
    id: 'amazon',
    brandName: 'Amazon',
    commerciallyAvailable: true,
    logoTexturePath: '/assets/aistudio/images__1__5fe79b51.jfif',
    frontArtworkPath: '/assets/aistudio/images__1__5fe79b51.jfif',
    frontCropRect: { sx: 0.018, sy: 0.02, sw: 0.964, sh: 0.96 },
    rearTheme: { mode: 'dark', accentColor: '#FF9900' },
    geometry: {
      width: 1.24,
      height: 1.76,
      depth: 0.044,
      cornerRadius: 0.085,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    },
    material: {
      surfaceFinish: 'matte-obsidian',
      rimColor: '#1F2937',
      roughness: 0.84,
      metalness: 0.04,
      clearcoat: 0.06,
      clearcoatRoughness: 0.56,
      envMapIntensity: 0.28,
    },
    interaction: {
      draggable: true,
      flippable: true,
      selectable: true,
      idleSwayAmplitude: 0.2,
    },
  },
  playstation: {
    id: 'playstation',
    brandName: 'PlayStation',
    commerciallyAvailable: true,
    logoTexturePath: '/assets/aistudio/images__2__b376ed15.jfif',
    frontArtworkPath: '/assets/aistudio/images__2__b376ed15.jfif',
    frontCropRect: { sx: 0.01, sy: 0.01, sw: 0.98, sh: 0.98 },
    rearTheme: { mode: 'dark', accentColor: '#0070D1' },
    geometry: {
      width: 1.24,
      height: 1.76,
      depth: 0.044,
      cornerRadius: 0.085,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    },
    material: {
      surfaceFinish: 'high-gloss',
      rimColor: '#0070D1',
      roughness: 0.66,
      metalness: 0.04,
      clearcoat: 0.24,
      clearcoatRoughness: 0.28,
      envMapIntensity: 0.36,
    },
    interaction: {
      draggable: true,
      flippable: true,
      selectable: true,
      idleSwayAmplitude: 0.2,
    },
  },
  xbox: {
    id: 'xbox',
    brandName: 'Xbox',
    commerciallyAvailable: true,
    logoTexturePath: '/assets/aistudio/s-l1200_33f731da.jpg',
    frontArtworkPath: '/assets/aistudio/s-l1200_33f731da.jpg',
    frontCropRect: { sx: 0.175, sy: 0.145, sw: 0.655, sh: 0.682 },
    rearTheme: { mode: 'dark', accentColor: '#107C10' },
    geometry: {
      width: 1.24,
      height: 1.76,
      depth: 0.044,
      cornerRadius: 0.085,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    },
    material: {
      surfaceFinish: 'anodized-matte',
      rimColor: '#107C10',
      roughness: 0.72,
      metalness: 0.05,
      clearcoat: 0.14,
      clearcoatRoughness: 0.44,
      envMapIntensity: 0.32,
    },
    interaction: {
      draggable: true,
      flippable: true,
      selectable: true,
      idleSwayAmplitude: 0.2,
    },
  },
  'google-play': {
    id: 'google-play',
    brandName: 'Google Play',
    commerciallyAvailable: true,
    logoTexturePath: '/assets/aistudio/images__3__5b2e0051.jfif',
    frontArtworkPath: '/assets/aistudio/images__3__5b2e0051.jfif',
    frontCropRect: { sx: 0.098, sy: 0.074, sw: 0.804, sh: 0.85 },
    rearTheme: { mode: 'light', accentColor: '#1A73E8' },
    geometry: {
      width: 1.24,
      height: 1.76,
      depth: 0.044,
      cornerRadius: 0.085,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    },
    material: {
      surfaceFinish: 'gloss-pearl',
      rimColor: '#D1D5DB',
      roughness: 0.74,
      metalness: 0.02,
      clearcoat: 0.16,
      clearcoatRoughness: 0.36,
      envMapIntensity: 0.32,
    },
    interaction: {
      draggable: true,
      flippable: true,
      selectable: true,
      idleSwayAmplitude: 0.2,
    },
  },
};
