import * as THREE from 'three';
import { BUSINESS_CONFIG } from '@/src/config/business';
import { CRYPTO_VISUAL_ASSETS, GIFT_CARD_VISUAL_ASSETS } from '@/src/three/assetRegistry';
import { applyScreenSpaceProtection } from '@/src/three/spatialProtection';
import { CryptoSymbol } from '@/src/types';
import {
  CameraPose,
  CryptoAssetId,
  GiftCardAssetId,
  LightingSpec,
  SceneEvalContext,
  SceneId,
  TransformPose,
} from '@/src/three/director/types';

export const COMMERCIAL_TOKENS: CryptoSymbol[] = [
  'BTC',
  'ETH',
  'USDT',
  'SOL',
  'BNB',
  'USDC',
];

export const ALL_TOKEN_IDS: CryptoAssetId[] = [
  ...COMMERCIAL_TOKENS,
  'TRX',
  'XRP',
];

export const ALL_CARD_IDS: GiftCardAssetId[] = BUSINESS_CONFIG.giftCards.map(
  (c) => c.id
);

const ASSET_PHASE_MAP: Record<string, number> = {
  BTC: 0.2,
  ETH: 1.15,
  USDT: 2.35,
  SOL: 3.1,
  BNB: 4.05,
  USDC: 5.0,
  TRX: 1.85,
  XRP: 4.65,
  apple: 0.4,
  steam: 1.45,
  amazon: 2.6,
  playstation: 3.55,
  xbox: 4.4,
  'google-play': 5.35,
};

export function getAssetPhase(id: string): number {
  return ASSET_PHASE_MAP[id] ?? 0;
}

const DESKTOP_HERO_TOKEN_ORBITS: Record<
  CryptoAssetId,
  [number, number, number, number]
> = {
  BTC: [2.45, 0.58, 0.9, 1.04],
  ETH: [-3.15, 1.55, -1.6, 0.9],
  USDT: [-2.85, -1.35, -0.45, 0.84],
  SOL: [3.95, -0.82, 0.25, 0.86],
  BNB: [0.35, 2.15, -2.85, 0.76],
  USDC: [4.25, 1.85, -1.4, 0.76],
  TRX: [-4.1, -0.1, -2.95, 0.7],
  XRP: [1.25, -1.85, -2.4, 0.7],
};

const MOBILE_PORTRAIT_HERO_TOKEN_ORBITS: Record<
  CryptoAssetId,
  [number, number, number, number]
> = {
  BTC: [1.45, 2.55, -1.2, 0.96],
  ETH: [-1.45, 2.65, -2.1, 0.9],
  USDT: [-1.55, 0.28, -2.6, 0.82],
  SOL: [1.58, -0.18, -2.2, 0.86],
  BNB: [0.12, 3.25, -3.4, 0.78],
  USDC: [1.62, 1.35, -2.8, 0.78],
  TRX: [-1.65, 1.48, -3.5, 0.72],
  XRP: [0.95, -1.35, -3.4, 0.72],
};

const DESKTOP_HERO_CARD_ORBITS: Record<
  string,
  [number, number, number, number]
> = {
  apple: [3.35, 0.55, -0.85, 0.74],
  steam: [-3.75, 0.18, -2.05, 0.68],
  amazon: [0.95, -1.58, -1.75, 0.64],
  playstation: [-1.35, 1.95, -3.15, 0.58],
  xbox: [4.65, -1.35, -2.45, 0.6],
  'google-play': [-4.35, -1.65, -2.8, 0.56],
};

const MOBILE_PORTRAIT_HERO_CARD_ORBITS: Record<
  string,
  [number, number, number, number]
> = {
  apple: [1.42, 0.85, -2.1, 0.72],
  steam: [-1.48, 2.05, -2.8, 0.66],
  amazon: [1.32, -0.82, -2.7, 0.64],
  playstation: [-1.32, -0.68, -3.1, 0.6],
  xbox: [1.65, 2.15, -3.3, 0.6],
  'google-play': [-1.58, 0.88, -3.5, 0.58],
};

const ASSET_ATMOSPHERE_TINT: Record<CryptoSymbol, string> = {
  BTC: '#6D28D9',
  ETH: '#5B4CE6',
  USDT: '#0F766E',
  SOL: '#7C3AED',
  BNB: '#4F46E5',
  USDC: '#1D4ED8',
};

export const SCENE_CAMERA_PRESETS: Record<SceneId, CameraPose> = {
  hero: { x: 0, y: 0.12, z: 7.4, lx: 0, ly: 0, fovDelta: 0 },
  tokens: { x: 0.4, y: 0.1, z: 6.1, lx: -0.35, ly: 0.05, fovDelta: -2.1 },
  exchange: { x: 0.25, y: 0.05, z: 6.3, lx: -0.65, ly: 0.05, fovDelta: -1.8 },
  giftcards: { x: 0.3, y: 0.15, z: 6.2, lx: -0.3, ly: 0.1, fovDelta: -1.9 },
  markets: { x: -0.5, y: 0.2, z: 6.8, lx: 0.7, ly: 0.15, fovDelta: 0.8 },
  about: { x: 0, y: 0.2, z: 7.8, lx: 0, ly: 0, fovDelta: 1.4 },
  contact: { x: -0.25, y: -0.08, z: 7.4, lx: 0, ly: 0, fovDelta: 0.8 },
  footer: { x: 0, y: 0.18, z: 8.6, lx: 0, ly: 0.12, fovDelta: 2.2 },
  legal: { x: 0, y: 0.4, z: 9.2, lx: 0, ly: 0, fovDelta: 2.8 },
};

export function resolveSceneLighting(
  scene: SceneId,
  selectedAsset: CryptoSymbol,
  heroActionFocus: SceneEvalContext['heroActionFocus']
): LightingSpec {
  const assetTint = ASSET_ATMOSPHERE_TINT[selectedAsset] ?? '#6D28D9';
  switch (scene) {
    case 'giftcards':
      return {
        atmosphereTint: '#7C3AED',
        dim: 0.96,
        highlightIntensity: 0.54,
      };
    case 'markets':
      return {
        atmosphereTint: assetTint,
        dim: 0.68,
        highlightIntensity: 0.52,
      };
    case 'about':
      return {
        atmosphereTint: '#6D28D9',
        dim: 0.85,
        highlightIntensity: 0.5,
      };
    case 'contact':
      return {
        atmosphereTint: '#4C1D95',
        dim: 0.78,
        highlightIntensity: 0.48,
      };
    case 'footer':
      return {
        atmosphereTint: '#3B0764',
        dim: 0.56,
        highlightIntensity: 0.42,
      };
    case 'legal':
      return {
        atmosphereTint: '#2E1065',
        dim: 0.38,
        highlightIntensity: 0.38,
      };
    default:
      return {
        atmosphereTint: assetTint,
        dim: 1.0,
        highlightIntensity:
          scene === 'hero' && heroActionFocus !== null ? 0.76 : 0.62,
      };
  }
}

export function resolveCameraPose(
  scene: SceneId,
  ctx: Pick<SceneEvalContext, 'pointer' | 'heroActionFocus' | 'profile'>
): CameraPose {
  const preset = SCENE_CAMERA_PRESETS[scene];
  const ctaFocus = scene === 'hero' ? ctx.heroActionFocus : null;
  const focusShiftX =
    ctaFocus === 'crypto' ? 0.14 : ctaFocus === 'giftcards' ? 0.22 : 0;
  const focusShiftY =
    ctaFocus === 'crypto' ? 0.06 : ctaFocus === 'giftcards' ? -0.05 : 0;

  const baseCamX = ctx.profile.isCompact ? 0 : preset.x;
  const baseLookX = ctx.profile.isCompact ? 0 : preset.lx;
  const baseLookY = ctx.profile.isCompact ? 0.05 : preset.ly;
  const pScale = ctx.profile.parallaxStrength;

  return {
    x: baseCamX + ctx.pointer.x * 0.28 * pScale + focusShiftX * 0.45,
    y: preset.y - ctx.pointer.y * 0.18 * pScale + focusShiftY * 0.45,
    z: preset.z + ctx.profile.cameraZOffset - (ctaFocus ? 0.18 : 0),
    lx: baseLookX + ctx.pointer.x * 0.12 * pScale + focusShiftX,
    ly: baseLookY - ctx.pointer.y * 0.08 * pScale + focusShiftY,
    fovDelta: preset.fovDelta * (ctx.profile.isCompact ? 0.5 : 1),
  };
}

export function resolveTokenScenePose(
  id: CryptoAssetId,
  ctx: SceneEvalContext,
  camera: THREE.Camera
): TransformPose {
  const def = CRYPTO_VISUAL_ASSETS[id];
  const isCommercial = def.commerciallyAvailable;
  const isSelected = isCommercial && id === ctx.selectedAsset;
  const phase = getAssetPhase(id);
  const { profile, scene } = ctx;

  // Non-commercial showcase tokens (TRX, XRP) only appear in Hero & closing constellation
  if (!isCommercial && scene !== 'hero' && scene !== 'footer') {
    const side = id === 'TRX' ? -1 : 1;
    return {
      x: side * 8.5,
      y: -5.0,
      z: -15.5,
      rx: 0,
      ry: 0,
      rz: 0,
      scale: 0.05,
      visible: false,
      inspectionWeight: 0,
      ambientWeight: 0,
    };
  }

  if (scene === 'hero') {
    const [bx, by, bz, baseS] =
      profile.mode === 'mobile-portrait'
        ? MOBILE_PORTRAIT_HERO_TOKEN_ORBITS[id]
        : DESKTOP_HERO_TOKEN_ORBITS[id];
    const bs = baseS * profile.tokenHeroScale;
    const cryptoCtaFocused =
      isCommercial && ctx.heroActionFocus === 'crypto';
    const pScale = profile.parallaxStrength;

    const rawX = bx + ctx.pointer.x * 0.22 * pScale;
    const rawY =
      by - ctx.pointer.y * 0.15 * pScale + (cryptoCtaFocused ? 0.12 : 0);
    const rawZ = bz + (cryptoCtaFocused ? 0.42 : 0);

    const safe = applyScreenSpaceProtection(
      rawX,
      rawY,
      rawZ,
      0.16 * bs,
      camera,
      ctx.zones,
      !profile.isCompact,
      profile.isCompact
    );

    return {
      x: safe.x,
      y: safe.y,
      z: safe.z,
      rx: cryptoCtaFocused ? -0.08 : 0.04,
      ry: (bx >= 0 ? -0.14 : 0.14) * (cryptoCtaFocused ? 0.5 : 1),
      rz: 0,
      scale: bs * (cryptoCtaFocused ? 1.08 : 1),
      visible: true,
      inspectionWeight: 0,
      ambientWeight: cryptoCtaFocused ? 0.55 : 1.0,
    };
  }

  if (scene === 'tokens') {
    const commIdx = COMMERCIAL_TOKENS.indexOf(id as CryptoSymbol);
    const selectedIdx = Math.max(0, COMMERCIAL_TOKENS.indexOf(ctx.selectedAsset));
    const rel =
      ((commIdx - selectedIdx + COMMERCIAL_TOKENS.length + 3) %
        COMMERCIAL_TOKENS.length) -
      3;

    if (isSelected) {
      const tx = profile.isCompact ? ctx.pointer.x * 0.05 : -1.3 + ctx.pointer.x * 0.1;
      const ty = profile.isCompact
        ? profile.mode === 'mobile-landscape'
          ? 0.1
          : 0.62
        : 0.08 - ctx.pointer.y * 0.08;
      const tz = profile.isCompact ? 1.1 : 1.55;

      return {
        x: tx,
        y: ty,
        z: tz,
        rx: -ctx.pointer.y * 0.1 * profile.parallaxStrength,
        ry: ctx.pointer.x * 0.16 * profile.parallaxStrength,
        rz: 0,
        scale: profile.isCompact ? 1.04 * profile.tokenStageScale : 1.38,
        visible: true,
        inspectionWeight: 1,
        ambientWeight: 0.35,
      };
    }

    return {
      x: profile.isCompact ? rel * 1.35 : rel * 1.95 - 0.9,
      y: profile.isCompact
        ? 0.45 + Math.abs(rel) * 0.18
        : -0.35 + Math.abs(rel) * 0.18,
      z: profile.isCompact ? -2.6 - Math.abs(rel) * 0.9 : -1.9 - Math.abs(rel) * 0.9,
      rx: 0.06,
      ry: -rel * 0.15,
      rz: 0,
      scale: profile.isCompact ? 0.42 * profile.tokenStageScale : 0.62,
      visible: true,
      inspectionWeight: 0,
      ambientWeight: 0.85,
    };
  }

  if (scene === 'exchange') {
    if (isSelected) {
      return {
        x: profile.isCompact ? 0 : -2.35,
        y: profile.isCompact
          ? profile.mode === 'mobile-landscape'
            ? 0.15
            : 0.55
          : ctx.exchangeDirection === 'buy'
            ? 0.16
            : -0.04,
        z: profile.isCompact ? 0.75 : 1.3,
        rx: ctx.exchangeDirection === 'buy' ? -0.1 : 0.1,
        ry: ctx.pointer.x * 0.14 * profile.parallaxStrength,
        rz: 0,
        scale: profile.isCompact ? 0.95 * profile.tokenStageScale : 1.4,
        visible: true,
        inspectionWeight: 1,
        ambientWeight: 0.35,
      };
    }

    const commIdx = COMMERCIAL_TOKENS.indexOf(id as CryptoSymbol);
    const angle = (commIdx / COMMERCIAL_TOKENS.length) * Math.PI * 2;
    return {
      x: Math.cos(angle) * (profile.isCompact ? 2.4 : 4.5) - (profile.isCompact ? 0 : 2.2),
      y: Math.sin(angle) * (profile.isCompact ? 1.8 : 2.3),
      z: profile.isCompact ? -7.5 : -6.0,
      rx: 0.08,
      ry: -Math.cos(angle) * 0.25,
      rz: 0,
      scale: profile.isCompact ? 0.28 : 0.4,
      visible: true,
      inspectionWeight: 0,
      ambientWeight: 0.75,
    };
  }

  if (scene === 'markets') {
    const metric = ctx.marketMetrics?.[id as CryptoSymbol];
    const capScale = metric?.capScaleMultiplier ?? 1.0;
    const cadence = metric?.activityCadence ?? 1.0;

    if (isSelected) {
      return {
        x: profile.isCompact ? 0.65 : 3.05,
        y: profile.isCompact ? 0.92 : 0.44,
        z: profile.isCompact ? -1.45 : 0.45,
        rx: 0.05 - ctx.pointer.y * 0.06 * profile.parallaxStrength,
        ry: -0.22 + ctx.pointer.x * 0.12 * profile.parallaxStrength,
        rz: 0,
        scale:
          (profile.isCompact ? 0.56 * profile.tokenStageScale : 0.96) *
          (0.9 + (capScale - 0.8) * 0.45),
        visible: true,
        inspectionWeight: 1,
        ambientWeight: 0.42 * cadence,
      };
    }

    const layer1Peers = (['BTC', 'ETH', 'SOL', 'BNB'] as CryptoSymbol[]).filter(
      (s) => s !== ctx.selectedAsset
    );
    const stablePeers = (['USDT', 'USDC'] as CryptoSymbol[]).filter(
      (s) => s !== ctx.selectedAsset
    );
    const l1Index = layer1Peers.indexOf(id as CryptoSymbol);
    const stIndex = stablePeers.indexOf(id as CryptoSymbol);

    if (profile.isCompact) {
      const compactIdx = COMMERCIAL_TOKENS.filter((s) => s !== ctx.selectedAsset).indexOf(
        id as CryptoSymbol
      );
      return {
        x: -1.35 + Math.max(0, compactIdx) * 0.66,
        y: stIndex >= 0 ? 0.48 : 1.18,
        z: -4.9 - (compactIdx % 2) * 0.55,
        rx: 0.06,
        ry: -0.15,
        rz: 0,
        scale: 0.25 * capScale,
        visible: true,
        inspectionWeight: 0,
        ambientWeight: 0.58 * cadence,
      };
    }

    if (l1Index >= 0) {
      const arcSlots: Array<[number, number, number]> = [
        [2.32, 1.32, -2.55],
        [3.65, 1.62, -3.15],
        [4.92, 1.24, -2.65],
        [4.28, 0.42, -3.45],
      ];
      const [x, y, z] = arcSlots[l1Index] ?? [3.6, 1.35, -3.0];
      return {
        x,
        y,
        z,
        rx: 0.06,
        ry: -0.24 + (l1Index - 1) * 0.08,
        rz: 0,
        scale: 0.52 * capScale,
        visible: true,
        inspectionWeight: 0,
        ambientWeight: 0.68 * cadence,
      };
    }

    const stableSlots: Array<[number, number, number]> = [
      [2.42, -0.58, -2.45],
      [4.25, -0.68, -2.75],
    ];
    const [sx, sy, sz] = stableSlots[Math.max(0, stIndex)] ?? [3.2, -0.62, -2.6];
    return {
      x: sx,
      y: sy,
      z: sz,
      rx: 0.04,
      ry: -0.16,
      rz: 0,
      scale: 0.5 * capScale,
      visible: true,
      inspectionWeight: 0,
      ambientWeight: 0.52 * cadence,
    };
  }

  if (scene === 'about') {
    const commIdx = COMMERCIAL_TOKENS.indexOf(id as CryptoSymbol);
    const angle = (commIdx / COMMERCIAL_TOKENS.length) * Math.PI * 2;
    return {
      x: Math.cos(angle) * (profile.isCompact ? 2.5 : 4.8),
      y: Math.sin(angle) * (profile.isCompact ? 2.0 : 2.4),
      z: profile.isCompact ? -6.0 : -4.2,
      rx: 0.05,
      ry: 0.12,
      rz: 0,
      scale: 0.58 * profile.tokenHeroScale,
      visible: true,
      inspectionWeight: 0,
      ambientWeight: 0.85,
    };
  }

  if (scene === 'contact') {
    const idx = ALL_TOKEN_IDS.indexOf(id);
    const side = idx % 2 === 0 ? 1 : -1;
    return {
      x: side * (profile.isCompact ? 1.8 : 4.6),
      y: 1.4 - (idx % 3) * 1.15,
      z: profile.isCompact ? -5.8 : -4.4,
      rx: 0.05,
      ry: -side * 0.25,
      rz: 0,
      scale: (isCommercial ? 0.52 : 0.05) * profile.tokenHeroScale,
      visible: isCommercial,
      inspectionWeight: 0,
      ambientWeight: 0.75,
    };
  }

  if (scene === 'footer') {
    // Deliberate calm closing halo pushed high/wide in background so footer links are 100% clear
    const idx = ALL_TOKEN_IDS.indexOf(id);
    const angle = (idx / ALL_TOKEN_IDS.length) * Math.PI * 2;
    return {
      x: Math.cos(angle) * (profile.isCompact ? 2.3 : 5.4),
      y: 2.2 + Math.sin(angle) * 0.95,
      z: -6.8 - (idx % 2) * 1.4,
      rx: 0.08,
      ry: -Math.cos(angle) * 0.22,
      rz: 0,
      scale: (profile.isCompact ? 0.34 : 0.48),
      visible: true,
      inspectionWeight: 0,
      ambientWeight: 0.5,
    };
  }

  // giftcards & legal: gracefully retreat into deep nocturnal periphery
  const angle = phase;
  return {
    x: Math.cos(angle) * 9.2,
    y: 4.5,
    z: -16.5,
    rx: 0,
    ry: 0,
    rz: 0,
    scale: 0.05,
    visible: false,
    inspectionWeight: 0,
    ambientWeight: 0,
  };
}

export function resolveCardScenePose(
  id: GiftCardAssetId,
  ctx: SceneEvalContext,
  camera: THREE.Camera
): TransformPose {
  const idx = Math.max(0, ALL_CARD_IDS.indexOf(id));
  const selectedIdx = Math.max(0, ALL_CARD_IDS.indexOf(ctx.selectedCardId));
  const isSelected = id === ctx.selectedCardId;
  const { profile, scene } = ctx;

  if (scene === 'giftcards') {
    const count = ALL_CARD_IDS.length;
    let rel = idx - selectedIdx;
    if (rel > count / 2) rel -= count;
    if (rel < -count / 2) rel += count;

    if (profile.isCompact) {
      if (isSelected) {
        const rawX = ctx.pointer.x * 0.06;
        const rawY = profile.mode === 'mobile-landscape' ? 0.02 : 0.14;
        const safe = applyScreenSpaceProtection(
          rawX,
          rawY,
          1.05,
          0.24 * profile.cardStageScale,
          camera,
          ctx.zones,
          false,
          true
        );
        return {
          x: safe.x,
          y: THREE.MathUtils.clamp(safe.y, -0.85, 0.55),
          z: Math.max(0.15, safe.z),
          rx: -ctx.pointer.y * 0.08 * profile.parallaxStrength,
          ry:
            (ctx.cardFlipped ? Math.PI : 0) +
            ctx.pointer.x * 0.14 * profile.parallaxStrength,
          rz: 0,
          scale: profile.cardStageScale,
          visible: true,
          inspectionWeight: 1,
          ambientWeight: 0.22,
        };
      }

      const arcAngle = rel * 0.45;
      const rawX = Math.sin(arcAngle) * (profile.mode === 'tablet' ? 2.85 : 1.85);
      const rawY = -0.15 + Math.abs(rel) * 0.14;
      const rawZ = -2.1 - Math.abs(rel) * 0.95;
      const safeSide = applyScreenSpaceProtection(
        rawX,
        rawY,
        rawZ,
        0.16 * profile.cardStageScale,
        camera,
        ctx.zones,
        false,
        true
      );
      return {
        x: safeSide.x,
        y: safeSide.y,
        z: safeSide.z,
        rx: 0.05,
        ry: -arcAngle * 0.52,
        rz: 0,
        scale: 0.56 * profile.cardStageScale,
        visible: true,
        inspectionWeight: 0,
        ambientWeight: 0.75,
      };
    }

    // Desktop Showroom: preserve exact approved spatial arrangement
    if (isSelected) {
      return {
        x: -1.15 + ctx.pointer.x * 0.1,
        y: 0.14 - ctx.pointer.y * 0.08,
        z: 1.65,
        rx: -ctx.pointer.y * 0.12,
        ry: (ctx.cardFlipped ? Math.PI : 0) + ctx.pointer.x * 0.2,
        rz: 0,
        scale: 1.18,
        visible: true,
        inspectionWeight: 1,
        ambientWeight: 0.22,
      };
    }

    const arcAngle = rel * 0.42;
    return {
      x: Math.sin(arcAngle) * 4.35 - 0.55,
      y: -0.26 + Math.abs(rel) * 0.2,
      z: -1.7 - Math.abs(rel) * 1.05,
      rx: 0.06,
      ry: -arcAngle * 0.55,
      rz: 0,
      scale: 0.74,
      visible: true,
      inspectionWeight: 0,
      ambientWeight: 0.8,
    };
  }

  if (scene === 'hero') {
    const [bx, by, bz, baseS] =
      profile.mode === 'mobile-portrait'
        ? MOBILE_PORTRAIT_HERO_CARD_ORBITS[id] ?? [1.3, 0.5, -2.4, 0.65]
        : DESKTOP_HERO_CARD_ORBITS[id] ?? [2.8, 0, -2, 0.6];
    const bs = baseS * profile.cardHeroScale;
    const cardCtaFocused = ctx.heroActionFocus === 'giftcards';
    const pScale = profile.parallaxStrength;

    const rawX = bx + ctx.pointer.x * 0.2 * pScale;
    const rawY =
      by - ctx.pointer.y * 0.14 * pScale + (cardCtaFocused ? 0.14 : 0);
    const rawZ = bz + (cardCtaFocused ? 0.46 : 0);

    const safe = applyScreenSpaceProtection(
      rawX,
      rawY,
      rawZ,
      0.18 * bs,
      camera,
      ctx.zones,
      !profile.isCompact,
      profile.isCompact
    );

    return {
      x: safe.x,
      y: safe.y,
      z: safe.z,
      rx: cardCtaFocused ? -0.02 : 0.05,
      ry: (bx >= 0 ? -0.22 : 0.22) * (cardCtaFocused ? 0.55 : 1),
      rz: (idx % 2 === 0 ? 1 : -1) * (cardCtaFocused ? 0.02 : 0.05),
      scale: bs * (cardCtaFocused ? 1.08 : 1),
      visible: true,
      inspectionWeight: 0,
      ambientWeight: cardCtaFocused ? 0.55 : 1.0,
    };
  }

  if (scene === 'footer') {
    const angle = (idx / Math.max(1, ALL_CARD_IDS.length)) * Math.PI * 2 + 0.5;
    return {
      x: Math.cos(angle) * (profile.isCompact ? 2.5 : 5.8),
      y: 2.35 + Math.sin(angle) * 0.85,
      z: -7.8 - (idx % 2) * 1.2,
      rx: 0.08,
      ry: -Math.cos(angle) * 0.28,
      rz: 0,
      scale: profile.isCompact ? 0.28 : 0.4,
      visible: true,
      inspectionWeight: 0,
      ambientWeight: 0.5,
    };
  }

  // Non-giftcard sections (tokens, exchange, markets, contact, about, legal)
  return {
    x: (idx % 2 === 0 ? 1 : -1) * 9.5,
    y: -5.2,
    z: -16.5,
    rx: 0,
    ry: 0,
    rz: 0,
    scale: 0.05,
    visible: false,
    inspectionWeight: 0,
    ambientWeight: 0,
  };
}

export function blendTransformPoses(
  a: TransformPose,
  b: TransformPose,
  t: number
): TransformPose {
  if (t <= 0.0001) return a;
  if (t >= 0.9999) return b;

  return {
    x: THREE.MathUtils.lerp(a.x, b.x, t),
    y: THREE.MathUtils.lerp(a.y, b.y, t),
    z: THREE.MathUtils.lerp(a.z, b.z, t),
    rx: THREE.MathUtils.lerp(a.rx, b.rx, t),
    ry: THREE.MathUtils.lerp(a.ry, b.ry, t),
    rz: THREE.MathUtils.lerp(a.rz, b.rz, t),
    scale: THREE.MathUtils.lerp(a.scale, b.scale, t),
    visible: a.visible || b.visible,
    inspectionWeight: THREE.MathUtils.lerp(
      a.inspectionWeight,
      b.inspectionWeight,
      t
    ),
    ambientWeight: THREE.MathUtils.lerp(a.ambientWeight, b.ambientWeight, t),
  };
}

export function blendCameraPoses(
  a: CameraPose,
  b: CameraPose,
  t: number
): CameraPose {
  if (t <= 0.0001) return a;
  if (t >= 0.9999) return b;
  return {
    x: THREE.MathUtils.lerp(a.x, b.x, t),
    y: THREE.MathUtils.lerp(a.y, b.y, t),
    z: THREE.MathUtils.lerp(a.z, b.z, t),
    lx: THREE.MathUtils.lerp(a.lx, b.lx, t),
    ly: THREE.MathUtils.lerp(a.ly, b.ly, t),
    fovDelta: THREE.MathUtils.lerp(a.fovDelta, b.fovDelta, t),
  };
}

/**
 * Adds a subtle spatial continuity arc during active cross-route handoffs so
 * selected hero assets travel with graceful orbital depth rather than flat linear cuts.
 */
export function applyRouteTransitionArc(
  pose: TransformPose,
  t: number,
  isSelectedHeroAsset: boolean,
  isCompact: boolean
): TransformPose {
  if (!pose.visible || t <= 0.001 || t >= 0.999) return pose;
  const bell = Math.sin(t * Math.PI);
  const amp = isCompact ? 0.52 : 1;
  return {
    ...pose,
    y: pose.y + (isSelectedHeroAsset ? 0.16 : -0.05) * bell * amp,
    z: pose.z + (isSelectedHeroAsset ? 0.34 : -0.28) * bell * amp,
    ry: pose.ry + (isSelectedHeroAsset ? 0.28 : 0) * bell,
  };
}

export function getCardVisualDef(id: string) {
  return GIFT_CARD_VISUAL_ASSETS[id] ?? GIFT_CARD_VISUAL_ASSETS.apple;
}
