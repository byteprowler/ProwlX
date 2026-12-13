import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useInView } from 'motion/react';
import { MOTION_TOKENS, TYPOGRAPHY_TOKENS } from '@/src/animation/motionTokens';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';

export type RevealMode = 'line' | 'word' | 'char';
export type RevealDirection = 'up' | 'down' | 'left' | 'right';
export type RevealTrigger = 'mount' | 'inView';

interface MaskedTextRevealProps {
  text: string;
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';
  mode?: RevealMode;
  direction?: RevealDirection;
  trigger?: RevealTrigger;
  delay?: number;
  duration?: number;
  className?: string;
  segmentClassName?: string;
  ariaLabel?: string;
}

function useIsCompactViewport(): boolean {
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

  return compact;
}

function getHiddenOffset(direction: RevealDirection): { x: string; y: string } {
  switch (direction) {
    case 'down':
      return { x: '0%', y: '-108%' };
    case 'left':
      return { x: '32px', y: '0%' };
    case 'right':
      return { x: '-32px', y: '0%' };
    case 'up':
    default:
      return { x: '0%', y: '108%' };
  }
}

export const MaskedTextReveal: React.FC<MaskedTextRevealProps> = ({
  text,
  as = 'div',
  mode = 'word',
  direction = 'up',
  trigger = 'inView',
  delay = 0,
  duration,
  className = '',
  segmentClassName = '',
  ariaLabel,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const isCompact = useIsCompactViewport();
  const inView = useInView(ref, {
    amount: 0.14,
    once: false,
  });

  // Simplify character-level splitting on mobile touchscreens to keep layout crisp and light
  const effectiveMode: RevealMode =
    reducedMotion ? 'line' : isCompact && mode === 'char' ? 'word' : mode;

  const visible = trigger === 'mount' ? true : inView;
  const hiddenOffset = getHiddenOffset(direction);

  const words = useMemo(() => text.split(/\s+/).filter(Boolean), [text]);
  const totalChars = useMemo(
    () => words.reduce((acc, w) => acc + w.length, 0),
    [words]
  );

  const Tag = as;

  if (reducedMotion) {
    return (
      <Tag className={className} aria-label={ariaLabel}>
        {text}
      </Tag>
    );
  }

  if (effectiveMode === 'line') {
    const lineDur = duration ?? TYPOGRAPHY_TOKENS.lineDuration;
    return (
      <Tag
        ref={ref as React.RefObject<never>}
        className={`overflow-hidden ${className}`}
        aria-label={ariaLabel}
      >
        <motion.span
          className={`inline-block will-change-transform ${segmentClassName}`}
          initial={{
            opacity: 0,
            x: hiddenOffset.x,
            y: hiddenOffset.y,
          }}
          animate={
            visible
              ? { opacity: 1, x: '0%', y: '0%' }
              : { opacity: 0.08, x: hiddenOffset.x, y: hiddenOffset.y }
          }
          transition={{
            duration: lineDur,
            delay: visible ? delay : 0,
            ease: MOTION_TOKENS.ease.predator,
          }}
        >
          {text}
        </motion.span>
      </Tag>
    );
  }

  if (effectiveMode === 'word') {
    const wordDur = duration ?? TYPOGRAPHY_TOKENS.standardHeadingDuration;
    const step = Math.min(
      TYPOGRAPHY_TOKENS.wordStagger,
      0.26 / Math.max(1, words.length)
    );
    return (
      <Tag
        ref={ref as React.RefObject<never>}
        className={className}
        aria-label={ariaLabel ?? text}
      >
        {words.map((word, idx) => (
          <React.Fragment key={`${word}-${idx}`}>
            <span
              aria-hidden="true"
              className="inline-block align-baseline [clip-path:inset(0)]"
            >
              <motion.span
                className={`inline-block will-change-transform ${segmentClassName}`}
                initial={{
                  opacity: 0,
                  x: hiddenOffset.x,
                  y: hiddenOffset.y,
                }}
                animate={
                  visible
                    ? { opacity: 1, x: '0%', y: '0%' }
                    : { opacity: 0.08, x: hiddenOffset.x, y: hiddenOffset.y }
                }
                transition={{
                  duration: wordDur,
                  delay: visible ? delay + idx * step : 0,
                  ease: MOTION_TOKENS.ease.predator,
                }}
              >
                {word}
              </motion.span>
            </span>
            {idx < words.length - 1 ? ' ' : ''}
          </React.Fragment>
        ))}
      </Tag>
    );
  }

  // Character-level masked reveal (word grouping preserved so lines wrap naturally & spaces copy cleanly)
  const charDur = duration ?? TYPOGRAPHY_TOKENS.standardHeadingDuration;
  const charStep = Math.min(
    TYPOGRAPHY_TOKENS.charStagger,
    TYPOGRAPHY_TOKENS.charMaxTotalStagger / Math.max(1, totalChars)
  );
  let runningIdx = 0;

  return (
    <Tag
      ref={ref as React.RefObject<never>}
      className={className}
      aria-label={ariaLabel ?? text}
    >
      {words.map((word, wIdx) => (
        <React.Fragment key={`${word}-${wIdx}`}>
          <span
            aria-hidden="true"
            className="inline-block whitespace-nowrap align-baseline [clip-path:inset(0)]"
          >
            {Array.from(word).map((ch, cIdx) => {
              const charIndex = runningIdx++;
              return (
                <motion.span
                  key={`${wIdx}-${cIdx}`}
                  className={`inline-block will-change-transform ${segmentClassName}`}
                  initial={{
                    opacity: 0,
                    x: hiddenOffset.x,
                    y: hiddenOffset.y,
                  }}
                  animate={
                    visible
                      ? { opacity: 1, x: '0%', y: '0%' }
                      : { opacity: 0.08, x: hiddenOffset.x, y: hiddenOffset.y }
                  }
                  transition={{
                    duration: charDur,
                    delay: visible ? delay + charIndex * charStep : 0,
                    ease: MOTION_TOKENS.ease.predator,
                  }}
                >
                  {ch}
                </motion.span>
              );
            })}
          </span>
          {wIdx < words.length - 1 ? ' ' : ''}
        </React.Fragment>
      ))}
    </Tag>
  );
};
