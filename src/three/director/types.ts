import { CryptoSymbol, ExchangeDirection } from '@/src/types';
import { VisualTokenSymbol } from '@/src/three/assetRegistry';
import { SceneViewportProfile } from '@/src/three/responsiveScene';
import { HeroActionFocus, NdcZoneRect } from '@/src/context/ExperienceContext';
import type { ConstellationMetric } from '@/src/services/constellationMetrics';

export type CryptoAssetId = VisualTokenSymbol;
export type GiftCardAssetId = string;

export type AssetKind = 'token' | 'card';

export interface AssetIdentifier {
  kind: AssetKind;
  id: string;
}

export type SceneId =
  | 'hero'
  | 'tokens'
  | 'exchange'
  | 'giftcards'
  | 'markets'
  | 'about'
  | 'contact'
  | 'footer'
  | 'legal';

export type ScrollDirection = 'down' | 'up' | 'idle';

export type TransitionOwner = 'scroll' | 'route' | 'settled';

export type RouteTransitionIntent =
  | 'initial'
  | 'crypto-to-exchange'
  | 'markets-to-exchange'
  | 'universe-to-giftcards'
  | 'exchange-to-giftcards'
  | 'giftcards-to-exchange'
  | 'return-to-universe'
  | 'editorial'
  | 'legal';

export type InteractionPriority =
  | 'navigation'
  | 'dragging'
  | 'selection'
  | 'transition'
  | 'hover'
  | 'ambient';

export interface TransformPose {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
  visible: boolean;
  /** Controls whether user inspection spin applies in this scene (0 in hero/footer, 1 in showcase stages) */
  inspectionWeight: number;
  /** Controls ambient idle sway strength multiplier */
  ambientWeight: number;
}

export interface CameraPose {
  x: number;
  y: number;
  z: number;
  lx: number;
  ly: number;
  fovDelta: number;
}

export interface LightingSpec {
  atmosphereTint: string;
  dim: number;
  highlightIntensity: number;
}

export interface AssetInteractionState {
  dragRotX: number;
  dragRotY: number;
  velRotX: number;
  velRotY: number;
  hoverAmount: number;
  isDragging: boolean;
}

export interface SceneEvalContext {
  scene: SceneId;
  selectedAsset: CryptoSymbol;
  exchangeDirection: ExchangeDirection;
  selectedCardId: string;
  cardFlipped: boolean;
  heroActionFocus: HeroActionFocus;
  pointer: { x: number; y: number };
  profile: SceneViewportProfile;
  zones: Record<string, NdcZoneRect>;
  elapsed: number;
  scrollProgress: number;
  marketMetrics?: Record<CryptoSymbol, ConstellationMetric>;
}

export interface ScrollChoreographyState {
  route: string;
  primaryScene: SceneId;
  fromScene: SceneId;
  toScene: SceneId;
  transitionProgress: number;
  scrollDirection: ScrollDirection;
  normalizedScroll: number;
  scrollY: number;
  activeTransitionCount: number;
  transitionOwner?: TransitionOwner;
  transitionIntent?: RouteTransitionIntent;
}

export interface SceneDirectorTelemetry {
  route: string;
  sourceRoute: string;
  destinationRoute: string;
  activeScene: SceneId;
  previousScene: SceneId;
  fromScene: SceneId;
  toScene: SceneId;
  scrollDirection: ScrollDirection;
  normalizedScroll: number;
  transitionProgress: number;
  transitionIntent: RouteTransitionIntent;
  transitionOwner: TransitionOwner;
  transitionId: number;
  interrupted: boolean;
  routeReady: boolean;
  cameraFov: number;
  selectedAsset: CryptoSymbol;
  selectedCardId: string;
  hoveredAsset: AssetIdentifier | null;
  draggedAsset: AssetIdentifier | null;
  interactionPriority: InteractionPriority;
  activeTransitionCount: number;
  viewportMode: string;
  renderingMetrics?: {
    qualityTier: string;
    performanceProfile?: string;
    activeDpr?: number;
    adaptationsCount?: number;
    visibilityPaused?: boolean;
    drawCalls: number;
    triangles: number;
    geometries: number;
    textures: number;
    programs: number;
    avgFrameMs: number;
    estimatedFps: number;
    postProcessing: boolean;
  };
}
