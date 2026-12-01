import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { FloatingNav } from '@/src/components/navigation/FloatingNav';
import { Footer } from '@/src/components/navigation/Footer';
import { useExperience } from '@/src/context/ExperienceContext';
import { useCursor } from '@/src/context/CursorContext';
import { resolveRouteBaseScene } from '@/src/three/director/scrollChoreography';
import { resolveRouteDocumentTitle } from '@/src/three/director/transitionDirector';
import { useLenisScroll } from '@/src/hooks/useLenisScroll';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { getRouteUiMotion, MOTION_TOKENS } from '@/src/animation/motionTokens';
import { ToastProvider } from '@/src/components/ui';

interface MainLayoutProps {
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const location = useLocation();
  const reducedMotion = useReducedMotion();
  const {
    pathnameRef,
    heroActionFocusRef,
    setStage,
    transitionDirectorRef,
    beginRouteTransition,
    markRouteReady,
    clearThreeTransientInteractions,
  } = useExperience();
  const { clearTransientState } = useCursor();
  const prevPathRef = useRef<string | null>(null);
  const prevHashRef = useRef<string | null>(null);
  const previousRenderPathRef = useRef<string | null>(null);
  const [routeAnnouncement, setRouteAnnouncement] = useState('');
  useLenisScroll();

  // Keep SceneDirector pathnameRef immediately current before next R3F frame
  pathnameRef.current = location.pathname;

  const isFirstRenderMount = previousRenderPathRef.current === null;
  if (
    previousRenderPathRef.current !== null &&
    previousRenderPathRef.current !== location.pathname
  ) {
    beginRouteTransition({
      sourceRoute: previousRenderPathRef.current,
      destinationRoute: location.pathname,
      destinationHash: location.hash,
      isCompact: typeof window !== 'undefined' ? window.innerWidth < 1024 : false,
      reducedMotion,
    });
  }
  previousRenderPathRef.current = location.pathname;

  const transitionSnap = transitionDirectorRef.current.getSnapshot();
  const uiMotion = getRouteUiMotion(
    transitionSnap.intent,
    reducedMotion,
    isFirstRenderMount
  );

  useEffect(() => {
    pathnameRef.current = location.pathname;
    heroActionFocusRef.current = null;
    clearTransientState();
    clearThreeTransientInteractions();

    const baseScene = resolveRouteBaseScene(location.pathname);
    if (baseScene !== null) {
      setStage(baseScene);
    }

    const pageTitle = resolveRouteDocumentTitle(location.pathname);
    document.title = pageTitle;

    const isInitialMount = prevPathRef.current === null;
    const pathChanged = prevPathRef.current !== location.pathname;
    const hashChanged = prevHashRef.current !== location.hash;
    prevPathRef.current = location.pathname;
    prevHashRef.current = location.hash;

    if (!isInitialMount && pathChanged) {
      setRouteAnnouncement(`Navigated to ${pageTitle}`);
    }

    markRouteReady(location.pathname);

    if (location.hash) {
      if (isInitialMount || pathChanged || hashChanged) {
        const target = document.getElementById(location.hash.slice(1));
        if (target) {
          target.scrollIntoView({
            behavior: reducedMotion || isInitialMount ? 'auto' : 'smooth',
            block: 'start',
          });
          return;
        }
      }
    }

    if (!isInitialMount && pathChanged) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [
    location.pathname,
    location.hash,
    reducedMotion,
    pathnameRef,
    heroActionFocusRef,
    setStage,
    clearTransientState,
    clearThreeTransientInteractions,
    markRouteReady,
  ]);

  return (
    <ToastProvider>
      <div className="pointer-events-none relative z-10 flex min-h-[100dvh] w-full max-w-full flex-col overflow-x-clip text-[#E8E8F0]">
        <div aria-live="polite" className="sr-only">
          {routeAnnouncement}
        </div>

        <a
          href="#main-content"
          className="pointer-events-auto sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[#E8E8F0] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#05040A]"
        >
          Skip to main content
        </a>

        <FloatingNav />

        <motion.main
          id="main-content"
          tabIndex={-1}
          key={location.pathname}
          initial={uiMotion.initial}
          animate={uiMotion.animate}
          transition={{
            duration: uiMotion.duration,
            ease: MOTION_TOKENS.ease.predator,
          }}
          className="w-full min-w-0 flex-1 focus:outline-none"
        >
          {children}
        </motion.main>

        <Footer />
      </div>
    </ToastProvider>
  );
};
