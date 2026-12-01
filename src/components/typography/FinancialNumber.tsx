import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { MOTION_TOKENS, TYPOGRAPHY_TOKENS } from '@/src/animation/motionTokens';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { cn } from '@/src/components/ui/tokens';

interface FinancialNumberProps {
  /** Exact confirmed string (e.g. "$64,210.00", "▲ 2.14%", "Loading…", "Unavailable"). Never interpolated. */
  value: string;
  className?: string;
  direction?: 'up' | 'down' | 'neutral';
  /** Skip entrance motion on the very first mount; only animate genuine confirmed value changes. */
  animateChanges?: boolean;
}

/**
 * Tabular numerical presenter for cryptocurrency spot prices, 24h deltas,
 * timestamps, and NGN estimates. Transitions strictly between confirmed values
 * without fabricating intermediate financial numbers.
 */
export const FinancialNumber: React.FC<FinancialNumberProps> = ({
  value,
  className,
  direction = 'neutral',
  animateChanges = true,
}) => {
  const reducedMotion = useReducedMotion();
  const prevValueRef = useRef<string>(value);
  const hasMountedRef = useRef(false);
  const [pulseKey, setPulseKey] = useState(0);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      prevValueRef.current = value;
      return;
    }
    if (prevValueRef.current !== value) {
      prevValueRef.current = value;
      setPulseKey((k) => k + 1);
    }
  }, [value]);

  const initialY =
    !animateChanges || reducedMotion || pulseKey === 0
      ? 0
      : direction === 'up'
        ? 4
        : direction === 'down'
          ? -4
          : 3;

  return (
    <span className={cn('font-mono-tabular inline-block whitespace-nowrap', className)}>
      {reducedMotion || !animateChanges || pulseKey === 0 ? (
        value
      ) : (
        <motion.span
          key={`${pulseKey}-${value}`}
          initial={{ opacity: 0.45, y: initialY }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: TYPOGRAPHY_TOKENS.numericTransitionDuration,
            ease: MOTION_TOKENS.ease.predator,
          }}
          className="inline-block will-change-transform"
        >
          {value}
        </motion.span>
      )}
    </span>
  );
};
