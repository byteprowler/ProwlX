import { RouteTransitionIntent } from '@/src/three/director/types';

export const MOTION_TOKENS = {
  duration: {
    instant: 0.12,
    micro: 0.2,
    standard: 0.34,
    transition: 0.42,
    spatial: 0.66,
    cinematic: 0.85,
  },
  ease: {
    predator: [0.16, 1, 0.3, 1] as const,
    settled: [0.22, 1, 0.36, 1] as const,
    snap: [0.2, 0.9, 0.2, 1] as const,
    gsapPredator: 'power3.out',
    gsapCinematic: 'expo.out',
  },
  spring: {
    tactile: { type: 'spring' as const, stiffness: 360, damping: 32, mass: 0.8 },
    magnetic: { type: 'spring' as const, stiffness: 280, damping: 24, mass: 0.6 },
    cursor: { type: 'spring' as const, stiffness: 480, damping: 36, mass: 0.45 },
    cardTilt: { stiffness: 220, damping: 26 },
  },
  damping: {
    camera: 4.5,
    cameraRoute: 8.8,
    cameraScroll: 11.5,
    fov: 7.2,
    sculpture: 5.2,
    transform: 4.0,
    hover: 10.5,
    cursorPosition: 0.28,
    cursorScale: 0.22,
  },
  limits: {
    magneticMaxPx: {
      subtle: 4,
      default: 7,
      cta: 9,
    },
    hoverScaleMax: {
      button: 1.03,
      card: 1.075,
      token: 1.1,
    },
    transitionFovPulseMax: 1.8,
  },
  cursor: {
    lerpPos: 0.3,
    lerpScale: 0.24,
    velocityStretchLimit: 0.14,
  },
};

export const TYPOGRAPHY_TOKENS = {
  charStagger: 0.018,
  charMaxTotalStagger: 0.24,
  wordStagger: 0.042,
  lineDuration: 0.52,
  standardHeadingDuration: 0.44,
  eyebrowDuration: 0.32,
  supportingDuration: 0.36,
  assetNameDuration: 0.24,
  directionalShiftDuration: 0.2,
  numericTransitionDuration: 0.18,
  scrollLimits: {
    heroParallaxYPx: -24,
    heroScaleMin: 0.965,
    heroOpacityMin: 0.72,
    sectionHeaderDriftX: 16,
  },
  pointerLimits: {
    headlineParallaxMaxPx: 9,
    headlineRotateDegMax: 1.4,
  },
  variableWeight: {
    displayRest: 700,
    displayHover: 780,
    navRest: 500,
    navActive: 620,
  },
} as const;

export interface RouteUiMotionSpec {
  initial: false | { opacity: number; y?: number; x?: number; scale?: number };
  animate: { opacity: number; y: number; x: number; scale: number };
  duration: number;
}

export function getRouteUiMotion(
  intent: RouteTransitionIntent,
  reducedMotion: boolean,
  isInitialMount: boolean
): RouteUiMotionSpec {
  if (reducedMotion || isInitialMount || intent === 'initial') {
    return {
      initial: false,
      animate: { opacity: 1, y: 0, x: 0, scale: 1 },
      duration: 0,
    };
  }

  switch (intent) {
    case 'crypto-to-exchange':
    case 'markets-to-exchange':
      return {
        initial: { opacity: 0, y: 14, x: 8, scale: 0.994 },
        animate: { opacity: 1, y: 0, x: 0, scale: 1 },
        duration: 0.34,
      };
    case 'giftcards-to-exchange':
      return {
        initial: { opacity: 0, y: 10, x: 14, scale: 0.995 },
        animate: { opacity: 1, y: 0, x: 0, scale: 1 },
        duration: 0.36,
      };
    case 'universe-to-giftcards':
    case 'exchange-to-giftcards':
      return {
        initial: { opacity: 0, y: 14, x: -10, scale: 0.994 },
        animate: { opacity: 1, y: 0, x: 0, scale: 1 },
        duration: 0.36,
      };
    case 'return-to-universe':
      return {
        initial: { opacity: 0, y: -8, x: 0, scale: 1.006 },
        animate: { opacity: 1, y: 0, x: 0, scale: 1 },
        duration: 0.3,
      };
    case 'legal':
      return {
        initial: { opacity: 0, y: 0, x: 0, scale: 1 },
        animate: { opacity: 1, y: 0, x: 0, scale: 1 },
        duration: 0.22,
      };
    default:
      return {
        initial: { opacity: 0, y: 10, x: 0, scale: 0.997 },
        animate: { opacity: 1, y: 0, x: 0, scale: 1 },
        duration: 0.32,
      };
  }
}
