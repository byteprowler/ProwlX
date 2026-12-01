import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { MOTION_TOKENS, TYPOGRAPHY_TOKENS } from '@/src/animation/motionTokens';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';

interface SpatialTextProps {
  children: React.ReactNode;
  className?: string;
  maxParallaxPx?: number;
  maxTiltDeg?: number;
  interactive?: boolean;
}

/**
 * Coordinates editorial display typography with fine-pointer 3D spatial depth
 * without triggering React re-renders per pointer frame.
 */
export const SpatialText: React.FC<SpatialTextProps> = ({
  children,
  className = '',
  maxParallaxPx = TYPOGRAPHY_TOKENS.pointerLimits.headlineParallaxMaxPx,
  maxTiltDeg = TYPOGRAPHY_TOKENS.pointerLimits.headlineRotateDegMax,
  interactive = true,
}) => {
  const reducedMotion = useReducedMotion();
  const [fineDesktop, setFineDesktop] = useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rawRotX = useMotionValue(0);
  const rawRotY = useMotionValue(0);

  const x = useSpring(rawX, MOTION_TOKENS.spring.cardTilt);
  const y = useSpring(rawY, MOTION_TOKENS.spring.cardTilt);
  const rotateX = useSpring(rawRotX, MOTION_TOKENS.spring.cardTilt);
  const rotateY = useSpring(rawRotY, MOTION_TOKENS.spring.cardTilt);

  useEffect(() => {
    const sync = () => {
      const hasFine =
        typeof window !== 'undefined' &&
        window.matchMedia('(pointer: fine)').matches &&
        window.innerWidth >= 1024;
      setFineDesktop(hasFine);
      if (!hasFine) {
        rawX.set(0);
        rawY.set(0);
        rawRotX.set(0);
        rawRotY.set(0);
      }
    };
    sync();
    window.addEventListener('resize', sync, { passive: true });
    return () => window.removeEventListener('resize', sync);
  }, [rawX, rawY, rawRotX, rawRotY]);

  useEffect(() => {
    if (!interactive || reducedMotion || !fineDesktop) return;

    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      rawX.set(nx * maxParallaxPx);
      rawY.set(ny * (maxParallaxPx * 0.72));
      rawRotY.set(nx * maxTiltDeg);
      rawRotX.set(-ny * maxTiltDeg);
    };

    const handlePointerLeave = () => {
      rawX.set(0);
      rawY.set(0);
      rawRotX.set(0);
      rawRotY.set(0);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
    };
  }, [
    interactive,
    reducedMotion,
    fineDesktop,
    maxParallaxPx,
    maxTiltDeg,
    rawX,
    rawY,
    rawRotX,
    rawRotY,
  ]);

  if (reducedMotion || !fineDesktop || !interactive) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div style={{ perspective: '1100px' }} className={className}>
      <motion.div
        style={{
          x,
          y,
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
};

interface ScrollTextProps {
  children: React.ReactNode;
  className?: string;
  /**
   * 'hero' applies deterministic exit drift when hero scrolls away, reversing cleanly back to rest.
   * 'band' applies subtle horizontal counter-drift across viewport traversal.
   */
  variant?: 'hero' | 'band';
  driftPx?: number;
}

/**
 * Deterministic scroll-driven typography transform synchronized purely to scroll position
 * (forward, reverse, rapid scrub, history back/forward, and resize safe).
 */
export const ScrollText: React.FC<ScrollTextProps> = ({
  children,
  className = '',
  variant = 'hero',
  driftPx = TYPOGRAPHY_TOKENS.scrollLimits.sectionHeaderDriftX,
}) => {
  const targetRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [compact, setCompact] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );

  useEffect(() => {
    const sync = () => setCompact(window.innerWidth < 1024);
    window.addEventListener('resize', sync, { passive: true });
    return () => window.removeEventListener('resize', sync);
  }, []);

  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset:
      variant === 'hero'
        ? ['start start', 'end start']
        : ['start end', 'end start'],
  });

  const heroY = useTransform(
    scrollYProgress,
    [0, 1],
    [0, TYPOGRAPHY_TOKENS.scrollLimits.heroParallaxYPx]
  );
  const heroScale = useTransform(
    scrollYProgress,
    [0, 1],
    [1, TYPOGRAPHY_TOKENS.scrollLimits.heroScaleMin]
  );
  const heroOpacity = useTransform(
    scrollYProgress,
    [0, 0.85, 1],
    [1, 0.94, TYPOGRAPHY_TOKENS.scrollLimits.heroOpacityMin]
  );

  const bandX = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    [-driftPx, 0, driftPx * 0.6]
  );

  if (reducedMotion || compact) {
    return (
      <div ref={targetRef} className={className}>
        {children}
      </div>
    );
  }

  return (
    <div ref={targetRef} className={className}>
      <motion.div
        style={
          variant === 'hero'
            ? { y: heroY, scale: heroScale, opacity: heroOpacity, transformOrigin: 'left center' }
            : { x: bandX }
        }
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
};
