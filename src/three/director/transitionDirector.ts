import {
  RouteTransitionIntent,
  SceneId,
  ScrollChoreographyState,
  TransitionOwner,
} from '@/src/three/director/types';
import { resolveRouteBaseScene } from '@/src/three/director/scrollChoreography';

export interface RouteTransitionState {
  transitionId: number;
  active: boolean;
  sourceRoute: string;
  destinationRoute: string;
  fromScene: SceneId;
  toScene: SceneId;
  intent: RouteTransitionIntent;
  startedAtMs: number;
  durationMs: number;
  progress: number;
  interrupted: boolean;
  routeReady: boolean;
}

export interface TransitionEvaluationResult {
  choreography: ScrollChoreographyState;
  sourceRoute: string;
  destinationRoute: string;
  intent: RouteTransitionIntent;
  owner: TransitionOwner;
  transitionId: number;
  interrupted: boolean;
  routeReady: boolean;
}

function easeInOutQuart(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 8 * c * c * c * c : 1 - Math.pow(-2 * c + 2, 4) / 2;
}

export function resolveHashHomeScene(hash: string): SceneId | null {
  switch (hash) {
    case '#tokens':
      return 'tokens';
    case '#exchange':
      return 'exchange';
    case '#giftcards':
      return 'giftcards';
    case '#markets':
      return 'markets';
    case '#contact':
      return 'contact';
    case '#universe':
      return 'hero';
    default:
      return null;
  }
}

export function classifyRouteIntent(
  sourceRoute: string,
  destinationRoute: string,
  fromScene: SceneId,
  toScene: SceneId
): RouteTransitionIntent {
  if (!sourceRoute) return 'initial';
  if (toScene === 'legal') return 'legal';
  if (destinationRoute === '/') return 'return-to-universe';

  if (toScene === 'exchange') {
    if (fromScene === 'markets' || sourceRoute.startsWith('/markets')) {
      return 'markets-to-exchange';
    }
    if (fromScene === 'giftcards' || sourceRoute.startsWith('/gift-cards')) {
      return 'giftcards-to-exchange';
    }
    return 'crypto-to-exchange';
  }

  if (toScene === 'giftcards') {
    if (fromScene === 'exchange' || sourceRoute.startsWith('/exchange')) {
      return 'exchange-to-giftcards';
    }
    return 'universe-to-giftcards';
  }

  return 'editorial';
}

export function resolveRouteDocumentTitle(pathname: string): string {
  if (pathname === '/') return 'ProwlX — Value Never Sleeps.';
  if (pathname.startsWith('/exchange')) return 'Cryptocurrency Exchange — ProwlX';
  if (pathname.startsWith('/gift-cards')) return 'Digital Gift Card Showroom — ProwlX';
  if (pathname.startsWith('/markets')) return 'Market Reference Explorer — ProwlX';
  if (pathname.startsWith('/about')) return 'About — ProwlX';
  if (pathname.startsWith('/faq')) return 'Frequently Asked Questions — ProwlX';
  if (pathname.startsWith('/contact')) return 'Contact Desk — ProwlX';
  if (pathname.startsWith('/terms')) return 'Terms & Conditions — ProwlX';
  if (pathname.startsWith('/privacy')) return 'Privacy Policy — ProwlX';
  return 'ProwlX — Value Never Sleeps.';
}

function resolveRouteDurationMs(
  intent: RouteTransitionIntent,
  isCompact: boolean,
  reducedMotion: boolean
): number {
  if (reducedMotion || intent === 'initial') return 0;
  if (intent === 'legal') return isCompact ? 260 : 340;
  if (intent === 'editorial') return isCompact ? 420 : 540;
  return isCompact ? 480 : 660;
}

/**
 * Coordinates cross-route camera, lighting, and 3D asset handoffs alongside
 * deterministic scroll choreography. Supports safe interruption, rapid route hops,
 * browser history back/forward, direct deep-linking, and active scroll yielding.
 */
export class TransitionDirector {
  private state: RouteTransitionState;

  constructor(initialRoute: string) {
    const initialScene = resolveRouteBaseScene(initialRoute) ?? 'hero';
    this.state = {
      transitionId: 0,
      active: false,
      sourceRoute: initialRoute,
      destinationRoute: initialRoute,
      fromScene: initialScene,
      toScene: initialScene,
      intent: 'initial',
      startedAtMs: 0,
      durationMs: 0,
      progress: 1,
      interrupted: false,
      routeReady: true,
    };
  }

  beginRouteTransition(params: {
    sourceRoute: string;
    destinationRoute: string;
    destinationHash: string;
    currentLiveScene: SceneId;
    isCompact: boolean;
    reducedMotion: boolean;
    nowMs?: number;
  }): RouteTransitionState {
    const nowMs = params.nowMs ?? performance.now();
    const {
      sourceRoute,
      destinationRoute,
      destinationHash,
      currentLiveScene,
      isCompact,
      reducedMotion,
    } = params;

    const hashTarget =
      destinationRoute === '/' ? resolveHashHomeScene(destinationHash) : null;
    const targetScene =
      hashTarget ?? resolveRouteBaseScene(destinationRoute) ?? 'hero';

    const wasMidFlight = this.state.active && this.state.progress < 0.96;
    const fromScene = wasMidFlight
      ? this.state.progress >= 0.5
        ? this.state.toScene
        : this.state.fromScene
      : currentLiveScene;

    const intent = classifyRouteIntent(
      sourceRoute,
      destinationRoute,
      fromScene,
      targetScene
    );
    const durationMs = resolveRouteDurationMs(intent, isCompact, reducedMotion);

    const sameScene = fromScene === targetScene;
    const nextId = this.state.transitionId + 1;

    this.state = {
      transitionId: nextId,
      active: !sameScene && durationMs > 0,
      sourceRoute: sourceRoute || destinationRoute,
      destinationRoute,
      fromScene: sameScene ? targetScene : fromScene,
      toScene: targetScene,
      intent,
      startedAtMs: nowMs,
      durationMs,
      progress: sameScene || durationMs === 0 ? 1 : 0,
      interrupted: wasMidFlight,
      routeReady: false,
    };

    return { ...this.state };
  }

  markRouteReady(destinationRoute: string): void {
    if (this.state.destinationRoute === destinationRoute) {
      this.state.routeReady = true;
    }
  }

  getSnapshot(): RouteTransitionState {
    return { ...this.state };
  }

  evaluate(params: {
    nowMs: number;
    scrollChoreo: ScrollChoreographyState;
    isCompact: boolean;
    reducedMotion: boolean;
  }): TransitionEvaluationResult {
    const { nowMs, scrollChoreo, isCompact, reducedMotion } = params;

    // On Home route (/), if the user actively scrolls away from Hero during a transition,
    // immediately yield authority cleanly to deterministic scroll choreography.
    if (
      this.state.active &&
      scrollChoreo.route === '/' &&
      scrollChoreo.scrollY > 40 &&
      this.state.toScene === 'hero'
    ) {
      this.state.active = false;
      this.state.progress = 1;
      this.state.fromScene = scrollChoreo.fromScene;
      this.state.toScene = scrollChoreo.toScene;
    }

    // Also allow scroll-to-footer on non-home sub-pages once settled
    if (
      this.state.active &&
      scrollChoreo.route !== '/' &&
      scrollChoreo.toScene === 'footer' &&
      scrollChoreo.transitionProgress > 0.05
    ) {
      this.state.active = false;
      this.state.progress = 1;
    }

    if (this.state.active) {
      if (reducedMotion || this.state.durationMs <= 0) {
        this.state.progress = 1;
        this.state.active = false;
      } else {
        const raw = Math.max(
          0,
          Math.min(1, (nowMs - this.state.startedAtMs) / this.state.durationMs)
        );
        this.state.progress = easeInOutQuart(raw);
        if (raw >= 1) {
          this.state.progress = 1;
          this.state.active = false;
        }
      }
    }

    if (this.state.active) {
      const t = this.state.progress;
      return {
        choreography: {
          ...scrollChoreo,
          primaryScene: t < 0.5 ? this.state.fromScene : this.state.toScene,
          fromScene: this.state.fromScene,
          toScene: this.state.toScene,
          transitionProgress: t,
          activeTransitionCount: Math.max(
            1,
            scrollChoreo.activeTransitionCount
          ),
          transitionOwner: 'route',
          transitionIntent: this.state.intent,
        },
        sourceRoute: this.state.sourceRoute,
        destinationRoute: this.state.destinationRoute,
        intent: this.state.intent,
        owner: 'route',
        transitionId: this.state.transitionId,
        interrupted: this.state.interrupted,
        routeReady: this.state.routeReady,
      };
    }

    const scrollActive =
      scrollChoreo.activeTransitionCount > 0 ||
      (scrollChoreo.fromScene !== scrollChoreo.toScene &&
        scrollChoreo.transitionProgress > 0.001);

    const owner: TransitionOwner = scrollActive ? 'scroll' : 'settled';

    // Update duration only if needed? No — pure read path when settled
    void isCompact;

    return {
      choreography: {
        ...scrollChoreo,
        transitionOwner: owner,
        transitionIntent: this.state.intent,
      },
      sourceRoute: this.state.sourceRoute,
      destinationRoute: this.state.destinationRoute,
      intent: this.state.intent,
      owner,
      transitionId: this.state.transitionId,
      interrupted: this.state.interrupted,
      routeReady: this.state.routeReady,
    };
  }
}
