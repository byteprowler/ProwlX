import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { MOTION_TOKENS, TYPOGRAPHY_TOKENS } from '@/src/animation/motionTokens';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { cn } from '@/src/components/ui/tokens';

interface AssetNameTransitionProps {
  /** Authoritative selection identifier (e.g. "BTC", "apple", "USD") */
  assetKey: string;
  /** Optional ordered index used to reverse slide polarity when cycling prev/next */
  orderIndex?: number;
  children: React.ReactNode;
  className?: string;
  axis?: 'y' | 'x';
}

/**
 * Immediate, non-blocking masked transition for Cryptocurrency and Gift Card identities.
 * Never holds stale outgoing names or delays transaction controls during rapid switching.
 */
export const AssetNameTransition: React.FC<AssetNameTransitionProps> = ({
  assetKey,
  orderIndex,
  children,
  className,
  axis = 'y',
}) => {
  const reducedMotion = useReducedMotion();
  const prevKeyRef = useRef<string>(assetKey);
  const prevIndexRef = useRef<number | undefined>(orderIndex);
  const dirRef = useRef<1 | -1>(1);
  const hasChangedRef = useRef(false);

  if (prevKeyRef.current !== assetKey) {
    hasChangedRef.current = true;
    if (typeof orderIndex === 'number' && typeof prevIndexRef.current === 'number') {
      dirRef.current = orderIndex >= prevIndexRef.current ? 1 : -1;
    } else {
      dirRef.current = 1;
    }
    prevKeyRef.current = assetKey;
    prevIndexRef.current = orderIndex;
  }

  useEffect(() => {
    prevKeyRef.current = assetKey;
    prevIndexRef.current = orderIndex;
  }, [assetKey, orderIndex]);

  if (reducedMotion || !hasChangedRef.current) {
    return <span className={cn('inline-block align-baseline', className)}>{children}</span>;
  }

  const offset = dirRef.current * 14;

  return (
    <span className={cn('inline-block align-baseline [clip-path:inset(0)]', className)}>
      <motion.span
        key={assetKey}
        initial={
          axis === 'x'
            ? { opacity: 0.2, x: offset, clipPath: 'inset(0 100% 0 0)' }
            : { opacity: 0.2, y: offset, clipPath: 'inset(0 0 100% 0)' }
        }
        animate={{ opacity: 1, x: 0, y: 0, clipPath: 'inset(0 0 0% 0)' }}
        transition={{
          duration: TYPOGRAPHY_TOKENS.assetNameDuration,
          ease: MOTION_TOKENS.ease.predator,
        }}
        className="inline-block will-change-transform"
      >
        {children}
      </motion.span>
    </span>
  );
};
