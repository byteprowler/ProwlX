import { useCallback, useLayoutEffect, useState, RefObject } from 'react';

export type FloatingPlacement = 'bottom' | 'top';

export interface FloatingCoordinates {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  placement: FloatingPlacement;
  transformOrigin: string;
}

interface UseFloatingPositionOptions {
  open: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  floatingRef?: RefObject<HTMLElement | null>;
  preferredPlacement?: FloatingPlacement;
  offset?: number;
  viewportPadding?: number;
  minSpaceBeforeFlip?: number;
  maxHeightCap?: number;
  matchAnchorWidth?: boolean;
  minWidth?: number;
  maxWidth?: number;
}

export function useFloatingPosition({
  open,
  anchorRef,
  floatingRef,
  preferredPlacement = 'bottom',
  offset = 8,
  viewportPadding = 12,
  minSpaceBeforeFlip = 210,
  maxHeightCap = 320,
  matchAnchorWidth = true,
  minWidth = 220,
  maxWidth,
}: UseFloatingPositionOptions): FloatingCoordinates {
  const [coords, setCoords] = useState<FloatingCoordinates>({
    top: 0,
    left: 0,
    width: minWidth,
    maxHeight: maxHeightCap,
    placement: preferredPlacement,
    transformOrigin: preferredPlacement === 'bottom' ? 'top center' : 'bottom center',
  });

  const update = useCallback(() => {
    if (!open || !anchorRef.current || typeof window === 'undefined') return;

    const rect = anchorRef.current.getBoundingClientRect();
    const vv = window.visualViewport;
    const vw = vv ? vv.width : window.innerWidth;
    const vh = vv ? vv.height : window.innerHeight;
    const vvOffsetLeft = vv ? vv.offsetLeft : 0;
    const vvOffsetTop = vv ? vv.offsetTop : 0;

    const spaceBelow = Math.max(0, vh - rect.bottom - offset - viewportPadding);
    const spaceAbove = Math.max(0, rect.top - offset - viewportPadding);

    let placement: FloatingPlacement = preferredPlacement;
    if (preferredPlacement === 'bottom') {
      if (spaceBelow < minSpaceBeforeFlip && spaceAbove > spaceBelow + 24) {
        placement = 'top';
      }
    } else if (spaceAbove < minSpaceBeforeFlip && spaceBelow > spaceAbove + 24) {
      placement = 'bottom';
    }

    const availableVertical = placement === 'bottom' ? spaceBelow : spaceAbove;
    const resolvedMaxHeight = Math.max(
      140,
      Math.min(maxHeightCap, Math.floor(availableVertical))
    );

    const maxAllowedWidth = Math.max(160, vw - viewportPadding * 2);
    const targetWidth = matchAnchorWidth
      ? Math.max(rect.width, minWidth)
      : minWidth;
    const width = Math.min(
      maxWidth ? Math.min(targetWidth, maxWidth) : targetWidth,
      maxAllowedWidth
    );

    const rawLeft = rect.left + vvOffsetLeft;
    const minLeft = viewportPadding + vvOffsetLeft;
    const maxLeft = Math.max(minLeft, vw - viewportPadding - width + vvOffsetLeft);
    const left = Math.min(Math.max(rawLeft, minLeft), maxLeft);

    const measuredHeight = floatingRef?.current?.offsetHeight;
    const effectivePanelHeight = measuredHeight
      ? Math.min(measuredHeight, resolvedMaxHeight)
      : Math.min(260, resolvedMaxHeight);

    const rawTop =
      placement === 'bottom'
        ? rect.bottom + offset + vvOffsetTop
        : rect.top - offset - effectivePanelHeight + vvOffsetTop;

    const minTop = viewportPadding + vvOffsetTop;
    const maxTop = Math.max(
      minTop,
      vh - viewportPadding - effectivePanelHeight + vvOffsetTop
    );
    const top = Math.min(Math.max(rawTop, minTop), maxTop);

    setCoords({
      top: Math.round(top),
      left: Math.round(left),
      width: Math.round(width),
      maxHeight: resolvedMaxHeight,
      placement,
      transformOrigin: placement === 'bottom' ? 'top center' : 'bottom center',
    });
  }, [
    open,
    anchorRef,
    floatingRef,
    preferredPlacement,
    offset,
    viewportPadding,
    minSpaceBeforeFlip,
    maxHeightCap,
    matchAnchorWidth,
    minWidth,
    maxWidth,
  ]);

  useLayoutEffect(() => {
    if (!open || typeof window === 'undefined') return;
    update();

    const rafId = window.requestAnimationFrame(update);
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => update())
        : null;
    if (ro && anchorRef.current) ro.observe(anchorRef.current);
    if (ro && floatingRef?.current) ro.observe(floatingRef.current);

    const vv = window.visualViewport;
    window.addEventListener('resize', update, { passive: true });
    window.addEventListener('scroll', update, true);
    vv?.addEventListener('resize', update, { passive: true });
    vv?.addEventListener('scroll', update, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      vv?.removeEventListener('resize', update);
      vv?.removeEventListener('scroll', update);
    };
  }, [open, update, anchorRef, floatingRef]);

  return coords;
}
