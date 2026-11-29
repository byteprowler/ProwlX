import React, { useEffect, useRef } from 'react';
import { useExperience } from '@/src/context/ExperienceContext';

interface StageGestureSurfaceProps {
  target: 'token' | 'card';
  onSwipe?: (dir: -1 | 1) => void;
  ariaLabel: string;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Dedicated interactive 3D stage surface with touch-axis discrimination:
 * - Vertical touch movement yields cleanly to native page scrolling (`touch-pan-y`).
 * - Deliberate horizontal/diagonal drags capture the pointer to inspect/rotate
 *   the selected asset via SceneDirector per-asset interaction state,
 *   and quick horizontal flicks trigger `onSwipe`.
 */
export const StageGestureSurface: React.FC<StageGestureSurfaceProps> = ({
  target,
  onSwipe,
  ariaLabel,
  className = '',
  children,
}) => {
  const {
    selectedAsset,
    selectedCardId,
    beginAssetDrag,
    applyAssetDragDelta,
    endAssetDrag,
    resetTokenOrientation,
    resetCardOrientation,
  } = useExperience();

  const gestureRef = useRef<{
    active: boolean;
    pointerId: number | null;
    pointerType: string;
    axis: 'pending' | 'drag' | 'scroll';
    targetId: string;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    startTime: number;
    captured: boolean;
  }>({
    active: false,
    pointerId: null,
    pointerType: 'mouse',
    axis: 'pending',
    targetId: '',
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    startTime: 0,
    captured: false,
  });

  const releaseCapture = (el: HTMLElement | null, pointerId: number | null) => {
    const g = gestureRef.current;
    if (pointerId !== null && g.captured && el) {
      try {
        if (el.hasPointerCapture(pointerId)) {
          el.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore if capture was already released by browser
      }
    }
    if (g.axis === 'drag' && g.targetId) {
      endAssetDrag(target, g.targetId);
    }
    g.active = false;
    g.pointerId = null;
    g.captured = false;
  };

  // Cancel any active drag gracefully if page scrolling interrupts
  useEffect(() => {
    const onScrollInterrupt = () => {
      if (gestureRef.current.active) {
        gestureRef.current.axis = 'scroll';
        releaseCapture(null, gestureRef.current.pointerId);
      }
    };
    window.addEventListener('scroll', onScrollInterrupt, { passive: true });
    return () => window.removeEventListener('scroll', onScrollInterrupt);
  });

  return (
    <div
      aria-label={ariaLabel}
      className={`pointer-events-auto select-none touch-pan-y ${className}`}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('button, a, input, select')) {
          return;
        }
        const isTouch = e.pointerType === 'touch';
        const targetId = target === 'card' ? selectedCardId : selectedAsset;
        gestureRef.current = {
          active: true,
          pointerId: e.pointerId,
          pointerType: e.pointerType,
          axis: isTouch ? 'pending' : 'drag',
          targetId,
          startX: e.clientX,
          startY: e.clientY,
          lastX: e.clientX,
          lastY: e.clientY,
          startTime: performance.now(),
          captured: false,
        };
        if (!isTouch) {
          beginAssetDrag(target, targetId);
        }
      }}
      onPointerMove={(e) => {
        const g = gestureRef.current;
        if (!g.active || g.pointerId !== e.pointerId || g.axis === 'scroll') return;

        const totalDx = e.clientX - g.startX;
        const totalDy = e.clientY - g.startY;

        if (g.axis === 'pending') {
          const dist = Math.hypot(totalDx, totalDy);
          if (dist < 8) return;
          if (Math.abs(totalDy) > Math.abs(totalDx) * 1.15) {
            g.axis = 'scroll';
            g.active = false;
            return;
          }
          g.axis = 'drag';
          beginAssetDrag(target, g.targetId);
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
            g.captured = true;
          } catch {
            g.captured = false;
          }
        }

        const dx = e.clientX - g.lastX;
        const dy = e.clientY - g.lastY;
        g.lastX = e.clientX;
        g.lastY = e.clientY;

        const sensitivity = g.pointerType === 'touch' ? 0.011 : 0.009;
        applyAssetDragDelta(
          target,
          g.targetId,
          dx * sensitivity,
          dy * (sensitivity * 0.55)
        );
      }}
      onPointerUp={(e) => {
        const g = gestureRef.current;
        if (g.active && g.pointerId === e.pointerId && g.axis === 'drag' && onSwipe) {
          const totalDx = e.clientX - g.startX;
          const totalDy = e.clientY - g.startY;
          const elapsed = performance.now() - g.startTime;
          if (
            elapsed < 340 &&
            Math.abs(totalDx) > 56 &&
            Math.abs(totalDx) > Math.abs(totalDy) * 1.5
          ) {
            onSwipe(totalDx < 0 ? 1 : -1);
          }
        }
        releaseCapture(e.currentTarget, e.pointerId);
      }}
      onPointerCancel={(e) => {
        releaseCapture(e.currentTarget, e.pointerId);
      }}
      onDoubleClick={(e) => {
        if ((e.target as HTMLElement).closest('button, a')) return;
        if (target === 'card') resetCardOrientation();
        else resetTokenOrientation();
      }}
    >
      {children}
    </div>
  );
};
