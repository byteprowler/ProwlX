import { SceneId, ScrollChoreographyState, ScrollDirection } from '@/src/three/director/types';

export const HOME_SECTION_ORDER: SceneId[] = [
  'hero',
  'tokens',
  'exchange',
  'giftcards',
  'markets',
  'contact',
  'footer',
];

export function resolveRouteBaseScene(pathname: string): SceneId | null {
  if (pathname === '/') return null; // Driven by multi-section home scroll choreography
  if (pathname.startsWith('/exchange')) return 'exchange';
  if (pathname.startsWith('/gift-cards')) return 'giftcards';
  if (pathname.startsWith('/markets')) return 'markets';
  if (pathname.startsWith('/about') || pathname.startsWith('/faq')) return 'about';
  if (pathname.startsWith('/contact')) return 'contact';
  return 'legal';
}

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

let _cachedInputKey = '';
let _cachedResult: ScrollChoreographyState | null = null;
let _cachedAtMs = 0;

export function invalidateScrollChoreographyCache(): void {
  _cachedInputKey = '';
  _cachedResult = null;
}

/**
 * Pure, deterministic bidirectional scroll solver.
 * Produces the exact same (fromScene, toScene, transitionProgress, primaryScene)
 * for any given scroll position and viewport size, whether reached by forward scroll,
 * reverse scroll, rapid swipe, anchor jump, route transition, or mid-page reload.
 */
export function evaluateScrollChoreography(params: {
  pathname: string;
  sectionElements: Partial<Record<SceneId, HTMLElement | null>>;
  prevScrollY: number;
  prevDirection: ScrollDirection;
}): ScrollChoreographyState {
  const { pathname, sectionElements, prevScrollY, prevDirection } = params;
  const vh = Math.max(1, window.innerHeight);
  const scrollY = window.scrollY;
  const scrollHeight = document.documentElement.scrollHeight;
  const maxScroll = Math.max(1, scrollHeight - vh);
  const normalizedScroll = Math.max(0, Math.min(1, scrollY / maxScroll));

  const deltaY = scrollY - prevScrollY;
  const scrollDirection: ScrollDirection =
    Math.abs(deltaY) > 0.5 ? (deltaY > 0 ? 'down' : 'up') : prevDirection;

  const nowMs = typeof performance !== 'undefined' ? performance.now() : 0;
  const cacheKey = `${pathname}|${Math.round(scrollY * 2)}|${vh}|${scrollHeight}|${scrollDirection}`;
  if (_cachedResult && _cachedInputKey === cacheKey && nowMs - _cachedAtMs < 350) {
    return _cachedResult;
  }

  const commit = (res: ScrollChoreographyState): ScrollChoreographyState => {
    _cachedInputKey = cacheKey;
    _cachedResult = res;
    _cachedAtMs = nowMs;
    return res;
  };

  const routeBase = resolveRouteBaseScene(pathname);

  // Sub-pages: stay deterministically locked to routeBase, blending smoothly to footer
  // only when scrolled down into the footer band.
  if (routeBase !== null) {
    const footerEl = sectionElements.footer;
    if (footerEl && routeBase !== 'legal' && scrollY > 80) {
      const footerRect = footerEl.getBoundingClientRect();
      const enterStart = vh * 0.78;
      const enterEnd = vh * 0.36;
      if (footerRect.top < enterStart) {
        const rawT = (enterStart - footerRect.top) / Math.max(80, enterStart - enterEnd);
        const progress = smoothstep01(rawT);
        return commit({
          route: pathname,
          primaryScene: progress >= 0.5 ? 'footer' : routeBase,
          fromScene: routeBase,
          toScene: 'footer',
          transitionProgress: progress,
          scrollDirection,
          normalizedScroll,
          scrollY,
          activeTransitionCount: progress > 0.001 && progress < 0.999 ? 1 : 0,
        });
      }
    }

    return commit({
      route: pathname,
      primaryScene: routeBase,
      fromScene: routeBase,
      toScene: routeBase,
      transitionProgress: 0,
      scrollDirection,
      normalizedScroll,
      scrollY,
      activeTransitionCount: 0,
    });
  }

  // Home page multi-section continuous choreography
  const activeSections: Array<{ id: SceneId; top: number; bottom: number; height: number }> = [];
  for (const id of HOME_SECTION_ORDER) {
    const el = sectionElements[id];
    if (el && el.isConnected) {
      const r = el.getBoundingClientRect();
      if (r.height > 1) {
        activeSections.push({
          id,
          top: r.top,
          bottom: r.bottom,
          height: r.height,
        });
      }
    }
  }

  if (activeSections.length === 0) {
    return commit({
      route: pathname,
      primaryScene: 'hero',
      fromScene: 'hero',
      toScene: 'hero',
      transitionProgress: 0,
      scrollDirection,
      normalizedScroll,
      scrollY,
      activeTransitionCount: 0,
    });
  }

  // At top of page, strictly return pure hero without residual scroll offsets
  if (scrollY <= 4) {
    return commit({
      route: pathname,
      primaryScene: activeSections[0].id,
      fromScene: activeSections[0].id,
      toScene: activeSections[0].id,
      transitionProgress: 0,
      scrollDirection,
      normalizedScroll,
      scrollY,
      activeTransitionCount: 0,
    });
  }

  const anchorY = vh * 0.45;
  const maxBandHalf = Math.min(200, vh * 0.24);

  for (let i = 0; i < activeSections.length - 1; i++) {
    const curr = activeSections[i];
    const next = activeSections[i + 1];

    // Final transition into footer: footer height is typically shorter than viewport,
    // so measure footer entry from its top edge entering lower-middle viewport.
    if (next.id === 'footer') {
      const enterStart = vh * 0.86;
      const enterEnd = Math.max(vh * 0.44, vh - next.height * 0.82);

      if (next.top >= enterStart) {
        return commit({
          route: pathname,
          primaryScene: curr.id,
          fromScene: curr.id,
          toScene: curr.id,
          transitionProgress: 0,
          scrollDirection,
          normalizedScroll,
          scrollY,
          activeTransitionCount: 0,
        });
      }

      if (next.top > enterEnd) {
        const rawT = (enterStart - next.top) / Math.max(40, enterStart - enterEnd);
        const t = smoothstep01(rawT);
        return commit({
          route: pathname,
          primaryScene: t < 0.5 ? curr.id : 'footer',
          fromScene: curr.id,
          toScene: 'footer',
          transitionProgress: t,
          scrollDirection,
          normalizedScroll,
          scrollY,
          activeTransitionCount: t > 0.001 && t < 0.999 ? 1 : 0,
        });
      }

      return commit({
        route: pathname,
        primaryScene: 'footer',
        fromScene: 'footer',
        toScene: 'footer',
        transitionProgress: 0,
        scrollDirection,
        normalizedScroll,
        scrollY,
        activeTransitionCount: 0,
      });
    }

    const boundary = (curr.bottom + next.top) * 0.5;
    const bandHalf = Math.max(
      24,
      Math.min(maxBandHalf, curr.height * 0.4, next.height * 0.4)
    );

    if (anchorY < boundary - bandHalf) {
      return commit({
        route: pathname,
        primaryScene: curr.id,
        fromScene: curr.id,
        toScene: curr.id,
        transitionProgress: 0,
        scrollDirection,
        normalizedScroll,
        scrollY,
        activeTransitionCount: 0,
      });
    }

    if (anchorY <= boundary + bandHalf) {
      const rawT = (anchorY - (boundary - bandHalf)) / Math.max(1, bandHalf * 2);
      const t = smoothstep01(rawT);
      return commit({
        route: pathname,
        primaryScene: t < 0.5 ? curr.id : next.id,
        fromScene: curr.id,
        toScene: next.id,
        transitionProgress: t,
        scrollDirection,
        normalizedScroll,
        scrollY,
        activeTransitionCount: t > 0.001 && t < 0.999 ? 1 : 0,
      });
    }
  }

  const last = activeSections[activeSections.length - 1];
  return commit({
    route: pathname,
    primaryScene: last.id,
    fromScene: last.id,
    toScene: last.id,
    transitionProgress: 0,
    scrollDirection,
    normalizedScroll,
    scrollY,
    activeTransitionCount: 0,
  });
}
