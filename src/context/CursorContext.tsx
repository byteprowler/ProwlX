import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useExperience } from '@/src/context/ExperienceContext';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';

export type CursorMode =
  | 'default'
  | 'token-inspect'
  | 'card-inspect'
  | 'drag-ready'
  | 'dragging'
  | 'navigation'
  | 'cta'
  | 'external'
  | 'native-form'
  | 'disabled';

export interface CursorPresentation {
  mode: CursorMode;
  label: string;
  accentHex?: string;
}

export interface CursorPointerTelemetry {
  x: number;
  y: number;
  vx: number;
  vy: number;
  visible: boolean;
}

interface CursorContextValue {
  cursorEnabled: boolean;
  cursorInitialized: boolean;
  isTouchActive: boolean;
  reducedMotion: boolean;
  presentation: CursorPresentation;
  pointerRef: React.MutableRefObject<CursorPointerTelemetry>;
  clearTransientState: () => void;
  setCursorFailed: () => void;
}

const CursorContext = createContext<CursorContextValue | null>(null);

function detectFinePointerCapability(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  const hasAnyFine = window.matchMedia('(any-pointer: fine)').matches;
  const hasAnyHover = window.matchMedia('(any-hover: hover)').matches;
  const primaryFine = window.matchMedia('(pointer: fine)').matches;
  return (hasAnyFine && hasAnyHover) || primaryFine;
}

function isFormOrEditableTarget(el: Element | null): boolean {
  if (!el) return false;
  if (el.closest(':disabled, [aria-disabled="true"]')) {
    return false;
  }
  if (
    el.closest(
      'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, [contenteditable="true"], [data-cursor="native-form"]'
    )
  ) {
    return true;
  }
  return false;
}

function hasActiveTextSelection(): boolean {
  if (typeof window === 'undefined') return false;
  const sel = window.getSelection();
  return Boolean(sel && sel.type === 'Range' && sel.toString().length > 0);
}

function parseCursorAttribute(raw: string | null): CursorMode | null {
  switch (raw) {
    case 'default':
    case 'token-inspect':
    case 'card-inspect':
    case 'drag-ready':
    case 'dragging':
    case 'navigation':
    case 'cta':
    case 'external':
    case 'native-form':
    case 'disabled':
      return raw;
    default:
      return null;
  }
}

export const CursorProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const {
    stage,
    mobileMenuOpen,
    selectedAsset,
    selectedCardId,
    hoveredAssetRef,
    draggedAssetRef,
  } = useExperience();

  const reducedMotion = useReducedMotion();
  const [hasFinePointer, setHasFinePointer] = useState<boolean>(() =>
    detectFinePointerCapability()
  );
  const [isTouchActive, setIsTouchActive] = useState<boolean>(false);
  const [cursorFailed, setCursorFailedState] = useState<boolean>(false);
  const [cursorInitialized, setCursorInitialized] = useState<boolean>(false);
  const [presentation, setPresentation] = useState<CursorPresentation>({
    mode: 'default',
    label: '',
  });

  const pointerRef = useRef<CursorPointerTelemetry>({
    x: -100,
    y: -100,
    vx: 0,
    vy: 0,
    visible: false,
  });

  const hoveredElementRef = useRef<Element | null>(null);
  const lastResolvedRef = useRef<CursorPresentation>({ mode: 'default', label: '' });

  const cursorEnabled = hasFinePointer && !isTouchActive && !cursorFailed;

  const setCursorFailed = useCallback(() => {
    setCursorFailedState(true);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('prowlx-cursor-ready');
    }
  }, []);

  const commitPresentation = useCallback((next: CursorPresentation) => {
    const prev = lastResolvedRef.current;
    if (
      prev.mode === next.mode &&
      prev.label === next.label &&
      prev.accentHex === next.accentHex
    ) {
      return;
    }
    lastResolvedRef.current = next;
    setPresentation(next);
  }, []);

  const resolveCursorState = useCallback((): CursorPresentation => {
    const el = hoveredElementRef.current;
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;

    // 1. Highest priority: text editing inputs, textareas, and active text selection
    if (
      isFormOrEditableTarget(el) ||
      hasActiveTextSelection() ||
      (activeEl &&
        el &&
        el.contains(activeEl) &&
        isFormOrEditableTarget(activeEl))
    ) {
      return { mode: 'native-form', label: '' };
    }

    // 2. Disabled interactive targets
    const disabledTarget = el?.closest(
      ':disabled, [aria-disabled="true"], [data-cursor="disabled"]'
    );
    if (disabledTarget) {
      return {
        mode: 'disabled',
        label:
          disabledTarget.getAttribute('data-cursor-label') ?? 'Unavailable',
      };
    }

    // 3. Modals, mobile drawers, and custom floating menus (isolate from underlying WebGL)
    const floatingOrDialogTarget = el?.closest(
      '[role="dialog"], [role="listbox"], [data-prowlx-floating], [data-prowlx-overlay-backdrop]'
    );
    if (mobileMenuOpen || floatingOrDialogTarget) {
      const explicitModalCtrl = el?.closest('[data-cursor]');
      const explicitMode = explicitModalCtrl
        ? parseCursorAttribute(explicitModalCtrl.getAttribute('data-cursor'))
        : null;
      if (explicitMode) {
        return {
          mode: explicitMode,
          label: explicitModalCtrl?.getAttribute('data-cursor-label') ?? '',
        };
      }
      if (el?.closest('[role="option"], [role="combobox"], button')) {
        return { mode: 'cta', label: '' };
      }
      if (el?.closest('a[href]')) {
        return { mode: 'navigation', label: '' };
      }
      return { mode: 'default', label: '' };
    }

    const navTarget = el?.closest('[data-cursor="navigation"]');
    if (navTarget) {
      return {
        mode: 'navigation',
        label: navTarget.getAttribute('data-cursor-label') ?? '',
      };
    }

    // 4. Active dragging (WebGL object or interactive stage gesture)
    const activeDrag = draggedAssetRef.current;
    if (activeDrag) {
      return {
        mode: 'dragging',
        label:
          activeDrag.kind === 'card'
            ? activeDrag.id.toUpperCase()
            : activeDrag.id,
      };
    }

    // 5. Selected WebGL asset inspection when hovering the active/selected asset
    const webglHover = hoveredAssetRef.current;
    if (webglHover) {
      const isSelectedToken =
        webglHover.kind === 'token' && webglHover.id === selectedAsset;
      const isSelectedCard =
        webglHover.kind === 'card' && webglHover.id === selectedCardId;
      if (isSelectedToken) {
        return {
          mode: 'token-inspect',
          label: `Inspect ${webglHover.id}`,
        };
      }
      if (isSelectedCard) {
        return {
          mode: 'card-inspect',
          label: 'View Card',
        };
      }
    }

    // 6. Interactive HTML elements & bespoke custom UI triggers
    const cursorMetaEl = el?.closest('[data-cursor]');
    if (cursorMetaEl) {
      const parsed = parseCursorAttribute(
        cursorMetaEl.getAttribute('data-cursor')
      );
      if (parsed && parsed !== 'default') {
        return {
          mode: parsed,
          label: cursorMetaEl.getAttribute('data-cursor-label') ?? '',
          accentHex:
            cursorMetaEl.getAttribute('data-cursor-accent') ?? undefined,
        };
      }
    }

    const extLink = el?.closest('a[target="_blank"], a[href^="mailto:"]');
    if (extLink) {
      return { mode: 'external', label: '' };
    }

    const interactiveHtml = el?.closest(
      'a[href], button, [role="button"], [role="combobox"], [role="tab"], [role="switch"], [role="checkbox"], [role="radio"]'
    );
    if (interactiveHtml) {
      return {
        mode: interactiveHtml.tagName === 'A' ? 'navigation' : 'cta',
        label: '',
      };
    }

    // 7. Interactive WebGL objects (non-selected ambient/secondary tokens or cards)
    if (webglHover) {
      if (webglHover.kind === 'card') {
        return {
          mode: 'card-inspect',
          label: 'View Card',
        };
      }
      return {
        mode: 'token-inspect',
        label: `Inspect ${webglHover.id}`,
      };
    }

    // 8. Default ambient reticle
    return { mode: 'default', label: '' };
  }, [
    draggedAssetRef,
    hoveredAssetRef,
    mobileMenuOpen,
    selectedAsset,
    selectedCardId,
  ]);

  const clearTransientState = useCallback(() => {
    hoveredElementRef.current = null;
    hoveredAssetRef.current = null;
    draggedAssetRef.current = null;
    commitPresentation(resolveCursorState());
  }, [commitPresentation, draggedAssetRef, hoveredAssetRef, resolveCursorState]);

  // Listen to input capability media query changes (supports hybrid touchscreen laptops)
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const fineMq = window.matchMedia('(any-pointer: fine)');
    const hoverMq = window.matchMedia('(any-hover: hover)');
    const updateCap = () => setHasFinePointer(detectFinePointerCapability());
    fineMq.addEventListener('change', updateCap);
    hoverMq.addEventListener('change', updateCap);
    return () => {
      fineMq.removeEventListener('change', updateCap);
      hoverMq.removeEventListener('change', updateCap);
    };
  }, []);

  // Poll lightweight scene hover/drag refs smoothly and sync HTML pointer targets
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        setIsTouchActive(true);
        pointerRef.current.visible = false;
        hoveredElementRef.current = null;
        return;
      }

      if (!hasFinePointer) return;
      setIsTouchActive(false);

      const prevX = pointerRef.current.x;
      const prevY = pointerRef.current.y;
      pointerRef.current.vx =
        pointerRef.current.visible ? e.clientX - prevX : 0;
      pointerRef.current.vy =
        pointerRef.current.visible ? e.clientY - prevY : 0;
      pointerRef.current.x = e.clientX;
      pointerRef.current.y = e.clientY;
      pointerRef.current.visible = true;

      hoveredElementRef.current = document.elementFromPoint(e.clientX, e.clientY);
      commitPresentation(resolveCursorState());
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        setIsTouchActive(true);
        pointerRef.current.visible = false;
        return;
      }
      hoveredElementRef.current = document.elementFromPoint(e.clientX, e.clientY);
      commitPresentation(resolveCursorState());
    };

    const onPointerUp = () => {
      commitPresentation(resolveCursorState());
    };

    const onMouseLeave = () => {
      pointerRef.current.visible = false;
      hoveredElementRef.current = null;
      commitPresentation({ mode: 'default', label: '' });
    };

    const onFocusOrSelection = () => {
      commitPresentation(resolveCursorState());
    };

    const onScroll = () => {
      // Clear stale HTML element references while scrolling so cursor state never sticks
      if (pointerRef.current.visible && pointerRef.current.x >= 0) {
        hoveredElementRef.current = document.elementFromPoint(
          pointerRef.current.x,
          pointerRef.current.y
        );
      }
      if (!draggedAssetRef.current) {
        hoveredAssetRef.current = null;
      }
      commitPresentation(resolveCursorState());
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('blur', onMouseLeave);
    document.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('focusin', onFocusOrSelection);
    document.addEventListener('focusout', onFocusOrSelection);
    document.addEventListener('selectionchange', onFocusOrSelection);
    window.addEventListener('scroll', onScroll, { passive: true });

    // Light periodic check catches WebGL raycast hover transitions triggered without HTML element change
    const syncTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && pointerRef.current.visible) {
        commitPresentation(resolveCursorState());
      }
    }, 60);

    return () => {
      window.clearInterval(syncTimer);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('blur', onMouseLeave);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('focusin', onFocusOrSelection);
      document.removeEventListener('focusout', onFocusOrSelection);
      document.removeEventListener('selectionchange', onFocusOrSelection);
      window.removeEventListener('scroll', onScroll);
    };
  }, [
    hasFinePointer,
    commitPresentation,
    resolveCursorState,
    draggedAssetRef,
    hoveredAssetRef,
  ]);

  // Synchronize with scene stage / menu changes
  useEffect(() => {
    commitPresentation(resolveCursorState());
  }, [stage, mobileMenuOpen, selectedAsset, selectedCardId, commitPresentation, resolveCursorState]);

  // Only hide native cursor when custom cursor has initialized successfully AND is not over a native form control
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (cursorEnabled && cursorInitialized && presentation.mode !== 'native-form') {
      root.classList.add('prowlx-cursor-ready');
    } else {
      root.classList.remove('prowlx-cursor-ready');
    }
    return () => {
      root.classList.remove('prowlx-cursor-ready');
    };
  }, [cursorEnabled, cursorInitialized, presentation.mode]);

  useEffect(() => {
    if (cursorEnabled) {
      setCursorInitialized(true);
    } else {
      setCursorInitialized(false);
    }
  }, [cursorEnabled]);

  return (
    <CursorContext.Provider
      value={{
        cursorEnabled,
        cursorInitialized,
        isTouchActive,
        reducedMotion,
        presentation,
        pointerRef,
        clearTransientState,
        setCursorFailed,
      }}
    >
      {children}
    </CursorContext.Provider>
  );
};

export function useCursor(): CursorContextValue {
  const ctx = useContext(CursorContext);
  if (!ctx) {
    throw new Error('useCursor must be used inside CursorProvider');
  }
  return ctx;
}
