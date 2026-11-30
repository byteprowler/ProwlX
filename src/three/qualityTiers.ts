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
    detailMapSize: 512,
    anisotropyCap: 8,
    coinRadialSegments: 64,
    torusRadialSegments: 20,
    torusTubularSegments: 64,
    bevelSegments: 3,
    enableNormalMaps: true,
    enableRoughnessMaps: true,
    enableCustomShaders: true,
    enableEthTransmission: false,
    enablePostProcessing: false,
    pmremBlurSigma: 0.042,
  },
  standard: {
    tier: 'standard',
    coinTextureSize: 768,
    cardTextureWidth: 576,
    cardTextureHeight: 836,
    detailMapSize: 384,
    anisotropyCap: 4,
    coinRadialSegments: 48,
    torusRadialSegments: 16,
    torusTubularSegments: 48,
    bevelSegments: 2,
    enableNormalMaps: true,
    enableRoughnessMaps: true,
    enableCustomShaders: true,
    enableEthTransmission: false,
    enablePostProcessing: false,
    pmremBlurSigma: 0.046,
  },
  performance: {
    tier: 'performance',
    coinTextureSize: 512,
    cardTextureWidth: 512,
    cardTextureHeight: 742,
    detailMapSize: 256,
    anisotropyCap: 2,
    coinRadialSegments: 36,
    torusRadialSegments: 12,
    torusTubularSegments: 36,
    bevelSegments: 2,
    enableNormalMaps: true,
    enableRoughnessMaps: true,
    enableCustomShaders: false,
    enableEthTransmission: false,
    enablePostProcessing: false,
    pmremBlurSigma: 0.048,
  },
};

export function getQualityTierConfig(tier: RenderingQualityTier): QualityTierConfig {
  return QUALITY_TIER_CONFIGS[tier];
}
