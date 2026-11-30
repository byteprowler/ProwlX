import React, { useEffect, useRef, useState } from 'react';
import { Link, LinkProps } from 'react-router-dom';
import { MOTION_TOKENS } from '@/src/animation/motionTokens';
import { CursorMode } from '@/src/context/CursorContext';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';

function canUseMagneticPointer(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return (
    window.matchMedia('(any-pointer: fine)').matches &&
    window.matchMedia('(any-hover: hover)').matches
  );
}

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  strength?: number;
  maxDisplacement?: number;
  cursorMode?: CursorMode;
  cursorLabel?: string;
}

/**
 * Keeps the clickable outer hit area 100% stationary while translating only
 * inner decorative label/icon content smoothly toward pointer proximity.
 */
export const MagneticButton: React.FC<MagneticButtonProps> = ({
  children,
  strength = 0.16,
  maxDisplacement = MOTION_TOKENS.limits.magneticMaxPx.default,
  cursorMode = 'cta',
  cursorLabel = '',
  className = '',
  disabled,
  onMouseMove,
  onMouseLeave,
  ...props
}) => {
  const ref = useRef<HTMLButtonElement>(null);
  const reducedMotion = useReducedMotion();
  const [fineCapable, setFineCapable] = useState(canUseMagneticPointer);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(any-pointer: fine)');
    const sync = () => setFineCapable(canUseMagneticPointer());
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const magneticActive = fineCapable && !reducedMotion && !disabled;

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (magneticActive && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      const rawDx = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const rawDy = (e.clientY - (rect.top + rect.height / 2)) * strength;
      const dx = Math.max(-maxDisplacement, Math.min(maxDisplacement, rawDx));
      const dy = Math.max(-maxDisplacement, Math.min(maxDisplacement, rawDy));
      setOffset({ x: dx, y: dy });
    }
    onMouseMove?.(e);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (offset.x !== 0 || offset.y !== 0) {
      setOffset({ x: 0, y: 0 });
    }
    onMouseLeave?.(e);
  };

  return (
    <button
      ref={ref}
      disabled={disabled}
      data-cursor={disabled ? 'disabled' : cursorMode}
      data-cursor-label={disabled ? 'Unavailable' : cursorLabel || undefined}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={className}
      {...props}
    >
      <span
        className="inline-flex items-center justify-center gap-2 pointer-events-none"
        style={
          reducedMotion
            ? undefined
            : {
                transform: `translate3d(${offset.x.toFixed(2)}px, ${offset.y.toFixed(
                  2
                )}px, 0)`,
                transition:
                  offset.x === 0 && offset.y === 0
                    ? 'transform 0.36s cubic-bezier(0.16, 1, 0.3, 1)'
                    : 'transform 0.08s linear',
              }
        }
      >
        {children}
      </span>
    </button>
  );
};

interface MagneticLinkProps extends LinkProps {
  children: React.ReactNode;
  strength?: number;
  maxDisplacement?: number;
  cursorMode?: CursorMode;
  cursorLabel?: string;
}

export const MagneticLink: React.FC<MagneticLinkProps> = ({
  children,
  strength = 0.16,
  maxDisplacement = MOTION_TOKENS.limits.magneticMaxPx.default,
  cursorMode = 'cta',
  cursorLabel = '',
  className = '',
  onMouseMove,
  onMouseLeave,
  ...props
}) => {
  const ref = useRef<HTMLAnchorElement>(null);
  const reducedMotion = useReducedMotion();
  const [fineCapable, setFineCapable] = useState(canUseMagneticPointer);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(any-pointer: fine)');
    const sync = () => setFineCapable(canUseMagneticPointer());
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const magneticActive = fineCapable && !reducedMotion;

  const handleMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (magneticActive && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      const rawDx = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const rawDy = (e.clientY - (rect.top + rect.height / 2)) * strength;
      const dx = Math.max(-maxDisplacement, Math.min(maxDisplacement, rawDx));
      const dy = Math.max(-maxDisplacement, Math.min(maxDisplacement, rawDy));
      setOffset({ x: dx, y: dy });
    }
    onMouseMove?.(e);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (offset.x !== 0 || offset.y !== 0) {
      setOffset({ x: 0, y: 0 });
    }
    onMouseLeave?.(e);
  };

  return (
    <Link
      ref={ref}
      data-cursor={cursorMode}
      data-cursor-label={cursorLabel || undefined}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={className}
      {...props}
    >
      <span
        className="inline-flex items-center justify-center gap-2 pointer-events-none"
        style={
          reducedMotion
            ? undefined
            : {
                transform: `translate3d(${offset.x.toFixed(2)}px, ${offset.y.toFixed(
                  2
                )}px, 0)`,
                transition:
                  offset.x === 0 && offset.y === 0
                    ? 'transform 0.36s cubic-bezier(0.16, 1, 0.3, 1)'
                    : 'transform 0.08s linear',
              }
        }
      >
        {children}
      </span>
    </Link>
  );
};
