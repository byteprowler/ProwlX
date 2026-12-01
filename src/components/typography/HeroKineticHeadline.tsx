import React, { forwardRef, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { MOTION_TOKENS, TYPOGRAPHY_TOKENS } from '@/src/animation/motionTokens';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { ScrollText, SpatialText } from '@/src/components/typography/SpatialText';

const HERO_ACCESSIBLE_TEXT = 'VALUE NEVER SLEEPS.';

export const HeroKineticHeadline = forwardRef<HTMLHeadingElement>((_, ref) => {
  const reducedMotion = useReducedMotion();
  const [compact, setCompact] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const sync = () => setCompact(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  if (reducedMotion) {
    return (
      <h1
        ref={ref}
        className="mt-3 font-display text-[clamp(2.85rem,13.5vw,8.4rem)] font-bold leading-[0.88] tracking-tight text-white drop-shadow-[0_6px_32px_rgba(3,3,5,0.88)] sm:mt-4 sm:text-[clamp(3.3rem,9.2vw,8.4rem)]"
      >
        <span className="block">VALUE</span>
        <span className="block text-[#E8E8F0]">NEVER</span>
        <span className="block bg-gradient-to-r from-[#C084FC] via-[#E8E8F0] to-[#D4AF37] bg-clip-text text-transparent">
          SLEEPS.
        </span>
      </h1>
    );
  }

  const renderDesktopChars = (word: string, baseDelay: number, extraClass = '') => (
    <span
      aria-hidden="true"
      className={`block overflow-hidden py-[0.02em] -my-[0.02em] ${extraClass}`}
    >
      {Array.from(word).map((ch, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          className="inline-block will-change-transform"
          initial={{ y: '104%', opacity: 0.08 }}
          animate={{ y: '0%', opacity: 1 }}
          transition={{
            duration: 0.44,
            delay: baseDelay + idx * 0.024,
            ease: MOTION_TOKENS.ease.predator,
          }}
        >
          {ch}
        </motion.span>
      ))}
    </span>
  );

  const renderMobileLine = (word: string, delay: number, extraClass = '') => (
    <span aria-hidden="true" className="block overflow-hidden py-[0.02em] -my-[0.02em]">
      <motion.span
        className={`block will-change-transform ${extraClass}`}
        initial={{ y: '102%', opacity: 0.1 }}
        animate={{ y: '0%', opacity: 1 }}
        transition={{
          duration: 0.42,
          delay,
          ease: MOTION_TOKENS.ease.predator,
        }}
      >
        {word}
      </motion.span>
    </span>
  );

  return (
    <ScrollText variant="hero">
      <SpatialText interactive={!compact}>
        <h1
          ref={ref}
          aria-label={HERO_ACCESSIBLE_TEXT}
          className="prowlx-hero-variable-weight mt-3 font-display text-[clamp(2.85rem,13.5vw,8.4rem)] font-bold leading-[0.88] tracking-tight text-white drop-shadow-[0_6px_32px_rgba(3,3,5,0.88)] sm:mt-4 sm:text-[clamp(3.3rem,9.2vw,8.4rem)]"
        >
          {compact ? (
            <>
              {renderMobileLine('VALUE', 0)}
              {renderMobileLine('NEVER', 0.07, 'text-[#E8E8F0]')}
            </>
          ) : (
            <>
              {renderDesktopChars('VALUE', 0)}
              {renderDesktopChars('NEVER', 0.08, 'text-[#E8E8F0]')}
            </>
          )}

          {/* Continuous gradient sweep preserved intact on SLEEPS. */}
          <span
            aria-hidden="true"
            className="block overflow-hidden py-[0.03em] -my-[0.03em]"
          >
            <motion.span
              className="block bg-gradient-to-r from-[#C084FC] via-[#E8E8F0] to-[#D4AF37] bg-clip-text text-transparent will-change-transform"
              initial={{ y: '102%', opacity: 0.12 }}
              animate={{ y: '0%', opacity: 1 }}
              transition={{
                duration: TYPOGRAPHY_TOKENS.lineDuration,
                delay: compact ? 0.13 : 0.16,
                ease: MOTION_TOKENS.ease.predator,
              }}
            >
              SLEEPS.
            </motion.span>
          </span>
        </h1>
      </SpatialText>
    </ScrollText>
  );
});

HeroKineticHeadline.displayName = 'HeroKineticHeadline';
