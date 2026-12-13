import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, ArrowUpRight, MoveHorizontal, Slash } from 'lucide-react';
import { useCursor } from '@/src/context/CursorContext';
import { MOTION_TOKENS } from '@/src/animation/motionTokens';

/**
 * Lightweight, GPU-composited contextual cursor for fine-pointer desktop devices.
 * Never activates on touch-only inputs, immediately yields to native OS cursors inside
 * forms/text selection, and pauses completely when the tab is hidden.
 */
export const ContextCursor: React.FC = () => {
  const {
    cursorEnabled,
    cursorInitialized,
    reducedMotion,
    presentation,
    pointerRef,
    setCursorFailed,
  } = useCursor();

  const rootRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);

  const smoothPosRef = useRef({ x: -100, y: -100, scale: 1, initialized: false });

  useEffect(() => {
    if (!cursorEnabled || !cursorInitialized) return;

    let rafId = 0;
    let lastActivityAt = performance.now();

    const scheduleTick = () => {
      if (!rafId && document.visibilityState !== 'hidden') {
        rafId = requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      try {
        if (document.visibilityState === 'hidden') {
          rafId = 0;
          return;
        }

        const root = rootRef.current;
        const p = pointerRef.current;

        if (!root) {
          rafId = requestAnimationFrame(tick);
          return;
        }

        const shouldShow = p.visible && presentation.mode !== 'native-form';
        root.style.opacity = shouldShow ? '1' : '0';

        let settled = !p.visible || presentation.mode === 'native-form';

        if (p.visible) {
          const s = smoothPosRef.current;
          const isImmediate =
            reducedMotion || presentation.mode === 'dragging' || !s.initialized;
          const lerpFactor = isImmediate ? 1 : MOTION_TOKENS.cursor.lerpPos;

          const dx = p.x - s.x;
          const dy = p.y - s.y;
          s.x += dx * lerpFactor;
          s.y += dy * lerpFactor;
          s.initialized = true;

          // Subtle velocity-informed reticle micro-response without sacrificing aiming precision
          const speed = Math.hypot(p.vx, p.vy);
          const stretch =
            reducedMotion || presentation.mode === 'dragging'
              ? 0
              : Math.min(MOTION_TOKENS.cursor.velocityStretchLimit, speed * 0.004);
          p.vx *= 0.78;
          p.vy *= 0.78;

          root.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(
            2
          )}px, 0)`;

          let targetScale = 1;
          switch (presentation.mode) {
            case 'navigation':
              targetScale = 1.15;
              break;
            case 'cta':
            case 'external':
              targetScale = 1.25;
              break;
            case 'drag-ready':
              targetScale = 1.35;
              break;
            case 'token-inspect':
            case 'card-inspect':
              targetScale = 1.48;
              break;
            case 'dragging':
              targetScale = 0.78;
              break;
            case 'disabled':
              targetScale = 0.92;
              break;
            default:
              targetScale = 1;
          }
          const dScale = targetScale - s.scale;
          if (ringRef.current) {
            s.scale += dScale * MOTION_TOKENS.cursor.lerpScale;
            const skewAngle =
              presentation.mode === 'card-inspect' && !reducedMotion
                ? ' perspective(120px) rotateY(-10deg) rotateX(6deg)'
                : '';
            ringRef.current.style.transform = `translate(-50%, -50%) scale(${(
              s.scale + stretch * 0.35
            ).toFixed(3)})${skewAngle}`;
          }

          const idleMs = performance.now() - lastActivityAt;
          settled =
            idleMs > 320 &&
            Math.abs(dx) < 0.08 &&
            Math.abs(dy) < 0.08 &&
            Math.abs(dScale) < 0.005 &&
            speed < 0.25;
        }

        if (settled) {
          rafId = 0;
          return;
        }

        rafId = requestAnimationFrame(tick);
      } catch {
        setCursorFailed();
      }
    };

    const wakeLoop = () => {
      lastActivityAt = performance.now();
      scheduleTick();
    };

    const onVisibility = () => {
      if (document.visibilityState !== 'hidden') {
        wakeLoop();
      }
    };

    rafId = requestAnimationFrame(tick);
    window.addEventListener('pointermove', wakeLoop, { passive: true });
    window.addEventListener('pointerdown', wakeLoop, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', wakeLoop);
      window.removeEventListener('pointerdown', wakeLoop);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [
    cursorEnabled,
    cursorInitialized,
    reducedMotion,
    presentation.mode,
    pointerRef,
    setCursorFailed,
  ]);

  if (!cursorEnabled || !cursorInitialized || typeof document === 'undefined') {
    return null;
  }

  const mode = presentation.mode;
  const label = presentation.label;

  const isInspect = mode === 'token-inspect' || mode === 'card-inspect';
  const isCardInspect = mode === 'card-inspect';
  const isCta = mode === 'cta';
  const isExternal = mode === 'external';
  const isDragReady = mode === 'drag-ready';
  const isDragging = mode === 'dragging';
  const isNav = mode === 'navigation';
  const isDisabled = mode === 'disabled';

  const ringBorderClass = isCardInspect
    ? 'border-[#D4AF37]/90 bg-[#D4AF37]/10 rounded-md'
    : isInspect || isCta
      ? 'border-[#C084FC]/90 bg-[#7C3AED]/12 rounded-full'
      : isDragging
        ? 'border-[#E8E8F0] bg-[#7C3AED]/25 rounded-full'
        : isDisabled
          ? 'border-[#777484]/75 bg-[#0B0A10]/40 rounded-full'
          : isNav
            ? 'border-white/75 bg-white/[0.06] rounded-full'
            : 'border-white/80 rounded-full';

  return createPortal(
    <div
      ref={rootRef}
      aria-hidden="true"
      data-prowlx-cursor-mode={mode}
      className="pointer-events-none fixed left-0 top-0 z-[9999] opacity-0 transition-opacity duration-150 will-change-transform"
      style={{ transform: 'translate3d(-100px, -100px, 0)' }}
    >
      {/* Adaptive Outer Geometry (Circular Reticle or Perspective Card Frame) */}
      <div
        ref={ringRef}
        className={`relative flex h-6 w-6 items-center justify-center border shadow-[0_0_0_1px_rgba(3,3,5,0.72)] transition-[border-color,background-color,border-radius] duration-200 ${ringBorderClass}`}
        style={{ transform: 'translate(-50%, -50%)' }}
      >
        {/* Minimal Center Precision Dot or Mode Micro-Icon */}
        <div
          ref={dotRef}
          className="flex items-center justify-center text-[#E8E8F0]"
        >
          {isExternal ? (
            <ArrowUpRight className="h-3 w-3 text-[#D4AF37]" />
          ) : isCta ? (
            <ArrowRight className="h-3 w-3 text-white" />
          ) : isDragReady || isDragging ? (
            <MoveHorizontal className="h-3 w-3 text-[#C084FC]" />
          ) : isDisabled ? (
            <Slash className="h-2.5 w-2.5 text-[#777484]" />
          ) : (
            <span
              className={`block rounded-full transition-all duration-150 ${
                isNav
                  ? 'h-1 w-2.5 bg-[#D4AF37]'
                  : isInspect
                    ? 'h-1.5 w-1.5 bg-[#C084FC]'
                    : 'h-1 w-1 bg-white shadow-[0_0_4px_rgba(0,0,0,0.9)]'
              }`}
            />
          )}
        </div>
      </div>

      {/* Purposeful Context Pill (shown cleanly only for asset inspection, drag, or disabled cue) */}
      {(label || isCardInspect || isDragReady) && (
        <div
          ref={pillRef}
          className={`absolute left-5 top-4 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-heading text-[10px] font-semibold tracking-wide whitespace-nowrap shadow-[0_8px_20px_rgba(0,0,0,0.65)] ring-1 ${
            isCardInspect
              ? 'bg-[#09080E]/95 text-[#F3E5AB] ring-[#D4AF37]/45'
              : isDisabled
                ? 'bg-[#09080E]/92 text-[#9A96AA] ring-white/15'
                : 'bg-[#09080E]/95 text-[#E8E8F0] ring-[#A855F7]/45'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isCardInspect
                ? 'bg-[#D4AF37]'
                : isDisabled
                  ? 'bg-[#777484]'
                  : 'bg-[#C084FC]'
            }`}
          />
          <span>
            {label || (isCardInspect ? 'View Card' : isDragReady ? 'Drag' : '')}
          </span>
        </div>
      )}
    </div>,
    document.body
  );
};
