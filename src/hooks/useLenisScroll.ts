import { useEffect } from 'react';
import Lenis from 'lenis';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';

export function useLenisScroll() {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return;
    // Only engage smooth scrolling on desktop pointers where it refines motion
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    if (isCoarsePointer) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    let rafId = 0;
    const raf = (time: number) => {
      if (document.visibilityState !== 'hidden') {
        lenis.raf(time);
        rafId = requestAnimationFrame(raf);
      } else {
        rafId = 0;
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!rafId) {
        rafId = requestAnimationFrame(raf);
      }
    };

    if (document.visibilityState !== 'hidden') {
      rafId = requestAnimationFrame(raf);
    }
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (rafId) cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [reducedMotion]);
}
