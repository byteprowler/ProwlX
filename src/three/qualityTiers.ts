import { SceneViewportMode } from '@/src/three/responsiveScene';

export type RenderingQualityTier = 'high' | 'standard' | 'performance';

export interface QualityTierConfig {
  tier: RenderingQualityTier;
  coinTextureSize: number;
  cardTextureWidth: number;
  cardTextureHeight: number;
  detailMapSize: number;
  anisotropyCap: number;
  coinRadialSegments: number;
  torusRadialSegments: number;
  torusTubularSegments: number;
  bevelSegments: number;
  enableNormalMaps: boolean;
  enableRoughnessMaps: boolean;
  enableCustomShaders: boolean;
  enableAnisotropy: boolean;
  enableBackClearcoat: boolean;
  enableEthTransmission: boolean;
  enablePostProcessing: boolean;
  pmremBlurSigma: number;
}

export function resolveRenderingQualityTier(
  isSoftwareGl: boolean,
  viewportMode: SceneViewportMode
): RenderingQualityTier {
  if (isSoftwareGl) {
    return 'performance';
  }

  const concurrency =
    typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number'
      ? navigator.hardwareConcurrency
      : 8;
  const deviceMem =
    typeof navigator !== 'undefined' &&
    'deviceMemory' in navigator &&
    typeof (navigator as { deviceMemory?: number }).deviceMemory === 'number'
      ? (navigator as { deviceMemory: number }).deviceMemory
      : 8;

  if (
    viewportMode === 'mobile-portrait' ||
    viewportMode === 'mobile-landscape'
  ) {
    return concurrency <= 4 || deviceMem <= 3 ? 'performance' : 'standard';
  }

  if (viewportMode === 'tablet') {
    return concurrency <= 4 ? 'performance' : 'standard';
  }

  if (concurrency <= 2 || deviceMem <= 2) {
    return 'standard';
  }

  return 'high';
}

const QUALITY_TIER_CONFIGS: Record<RenderingQualityTier, QualityTierConfig> = {
  high: {
    tier: 'high',
    coinTextureSize: 1024,
    cardTextureWidth: 720,
    cardTextureHeight: 1044,
    detailMapSize: 384,
    anisotropyCap: 8,
    coinRadialSegments: 56,
    torusRadialSegments: 16,
    torusTubularSegments: 56,
    bevelSegments: 3,
    enableNormalMaps: true,
    enableRoughnessMaps: true,
    enableCustomShaders: true,
    enableAnisotropy: true,
    enableBackClearcoat: true,
    enableEthTransmission: false,
    enablePostProcessing: false,
    pmremBlurSigma: 0.042,
  },
  standard: {
    tier: 'standard',
    coinTextureSize: 768,
    cardTextureWidth: 576,
    cardTextureHeight: 836,
    detailMapSize: 256,
    anisotropyCap: 4,
    coinRadialSegments: 44,
    torusRadialSegments: 14,
    torusTubularSegments: 44,
    bevelSegments: 2,
    enableNormalMaps: true,
    enableRoughnessMaps: true,
    enableCustomShaders: true,
    enableAnisotropy: false,
    enableBackClearcoat: false,
    enableEthTransmission: false,
    enablePostProcessing: false,
    pmremBlurSigma: 0.046,
  },
  performance: {
    tier: 'performance',
    coinTextureSize: 512,
    cardTextureWidth: 448,
    cardTextureHeight: 650,
    detailMapSize: 192,
    anisotropyCap: 2,
    coinRadialSegments: 32,
    torusRadialSegments: 10,
    torusTubularSegments: 32,
    bevelSegments: 1,
    enableNormalMaps: true,
    enableRoughnessMaps: true,
    enableCustomShaders: false,
    enableAnisotropy: false,
    enableBackClearcoat: false,
    enableEthTransmission: false,
    enablePostProcessing: false,
    pmremBlurSigma: 0.048,
  },
};

export function getQualityTierConfig(tier: RenderingQualityTier): QualityTierConfig {
  return QUALITY_TIER_CONFIGS[tier];
}
