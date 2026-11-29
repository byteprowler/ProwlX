export type SceneViewportMode =
  | 'mobile-portrait'
  | 'mobile-landscape'
  | 'tablet'
  | 'desktop';

export interface SceneViewportProfile {
  mode: SceneViewportMode;
  isCompact: boolean;
  aspect: number;
  fov: number;
  cameraZOffset: number;
  tokenHeroScale: number;
  tokenStageScale: number;
  cardHeroScale: number;
  cardStageScale: number;
  parallaxStrength: number;
  particleCount: number;
  maxDpr: number;
}

export function getSceneViewportProfile(
  width: number,
  height: number,
  isSoftwareGl: boolean
): SceneViewportProfile {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const aspect = safeW / safeH;

  const isLandscapeMobile = safeH < 520 && safeW < 960;
  const isPortraitMobile = !isLandscapeMobile && safeW < 768;
  const isTablet = !isLandscapeMobile && !isPortraitMobile && safeW < 1024;

  let mode: SceneViewportMode = 'desktop';
  if (isLandscapeMobile) mode = 'mobile-landscape';
  else if (isPortraitMobile) mode = 'mobile-portrait';
  else if (isTablet) mode = 'tablet';

  if (mode === 'mobile-portrait') {
    const narrowFactor = safeW < 375 ? 0.88 : 1.0;
    return {
      mode,
      isCompact: true,
      aspect,
      fov: 50,
      cameraZOffset: 2.35,
      tokenHeroScale: 0.56 * narrowFactor,
      tokenStageScale: 0.86 * narrowFactor,
      cardHeroScale: 0.58 * narrowFactor,
      cardStageScale: 0.72 * narrowFactor,
      parallaxStrength: 0.45,
      particleCount: isSoftwareGl ? 70 : 115,
      maxDpr: isSoftwareGl ? 1 : 1.5,
    };
  }

  if (mode === 'mobile-landscape') {
    return {
      mode,
      isCompact: true,
      aspect,
      fov: 46,
      cameraZOffset: 1.5,
      tokenHeroScale: 0.62,
      tokenStageScale: 0.76,
      cardHeroScale: 0.62,
      cardStageScale: 0.64,
      parallaxStrength: 0.5,
      particleCount: isSoftwareGl ? 70 : 115,
      maxDpr: isSoftwareGl ? 1 : 1.5,
    };
  }

  if (mode === 'tablet') {
    return {
      mode,
      isCompact: true,
      aspect,
      fov: 45,
      cameraZOffset: 1.05,
      tokenHeroScale: 0.8,
      tokenStageScale: 0.9,
      cardHeroScale: 0.82,
      cardStageScale: 0.85,
      parallaxStrength: 0.75,
      particleCount: isSoftwareGl ? 85 : 160,
      maxDpr: isSoftwareGl ? 1 : 1.65,
    };
  }

  return {
    mode: 'desktop',
    isCompact: false,
    aspect,
    fov: 42,
    cameraZOffset: 0,
    tokenHeroScale: 1,
    tokenStageScale: 1,
    cardHeroScale: 1,
    cardStageScale: 1,
    parallaxStrength: 1,
    particleCount: isSoftwareGl ? 95 : 230,
    maxDpr: isSoftwareGl ? 1 : 1.75,
  };
}
