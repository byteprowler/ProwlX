import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { FloatingNav } from '@/src/components/navigation/FloatingNav';
import { Footer } from '@/src/components/navigation/Footer';
import { useExperience } from '@/src/context/ExperienceContext';
import { resolveRouteBaseScene } from '@/src/three/director/scrollChoreography';
import { useLenisScroll } from '@/src/hooks/useLenisScroll';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { MOTION_TOKENS } from '@/src/animation/motionTokens';

interface MainLayoutProps {
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const location = useLocation();
  const reducedMotion = useReducedMotion();
  const { pathnameRef, setStage } = useExperience();
  const prevPathRef = useRef<string | null>(null);
  const prevHashRef = useRef<string | null>(null);
  useLenisScroll();

  // Keep SceneDirector pathnameRef immediately current before next R3F frame
  pathnameRef.current = location.pathname;

  useEffect(() => {
    pathnameRef.current = location.pathname;
    const baseScene = resolveRouteBaseScene(location.pathname);
    if (baseScene !== null) {
      setStage(baseScene);
    }

    const isInitialMount = prevPathRef.current === null;
    const pathChanged = prevPathRef.current !== location.pathname;
    const hashChanged = prevHashRef.current !== location.hash;
    prevPathRef.current = location.pathname;
    prevHashRef.current = location.hash;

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
  }, [location.pathname, location.hash, reducedMotion, pathnameRef, setStage]);

  return (
    <div className="pointer-events-none relative z-10 flex min-h-[100dvh] w-full max-w-full flex-col overflow-x-clip text-[#E8E8F0]">
      <a
        href="#main-content"
        className="pointer-events-auto sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[#E8E8F0] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#05040A]"
      >
        Skip to main content
      </a>

      <FloatingNav />

      <motion.main
        id="main-content"
        key={location.pathname}
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{
          duration: reducedMotion ? 0 : MOTION_TOKENS.duration.transition,
          ease: MOTION_TOKENS.ease.predator,
        }}
        className="w-full min-w-0 flex-1"
      >
        {children}
      </motion.main>

      <Footer />
    </div>
  );
};
