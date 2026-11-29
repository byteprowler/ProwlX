import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import * as THREE from 'three';
import { CryptoSymbol, ExchangeDirection } from '@/src/types';
import { BUSINESS_CONFIG } from '@/src/config/business';
import {
  AssetIdentifier,
  AssetInteractionState,
  AssetKind,
  SceneId,
  ScrollChoreographyState,
} from '@/src/three/director/types';

export type UniverseStage = SceneId;

export type HeroActionFocus = 'crypto' | 'giftcards' | null;

export interface NdcZoneRect {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

function createInitialInteractionState(): AssetInteractionState {
  return {
    dragRotX: 0,
    dragRotY: 0,
    velRotX: 0,
    velRotY: 0,
    hoverAmount: 0,
    isDragging: false,
  };
}

interface ExperienceContextValue {
  stage: UniverseStage;
  setStage: (stage: UniverseStage) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  selectedAsset: CryptoSymbol;
  setSelectedAsset: (asset: CryptoSymbol) => void;
  exchangeDirection: ExchangeDirection;
  setExchangeDirection: (dir: ExchangeDirection) => void;
  selectedCardId: string;
  setSelectedCardId: (id: string) => void;
  cardFlipped: boolean;
  setCardFlipped: React.Dispatch<React.SetStateAction<boolean>>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  scrollProgressRef: React.MutableRefObject<number>;
  heroActionFocusRef: React.MutableRefObject<HeroActionFocus>;
  protectedZonesRef: React.MutableRefObject<Record<string, NdcZoneRect>>;
  setProtectedZone: (id: string, rect: NdcZoneRect | null) => void;

  // SceneDirector orchestration refs & per-asset stable interaction registries
  pathnameRef: React.MutableRefObject<string>;
  sectionElementsRef: React.MutableRefObject<Partial<Record<SceneId, HTMLElement | null>>>;
  registerSectionElement: (id: SceneId, el: HTMLElement | null) => void;
  choreographyRef: React.MutableRefObject<ScrollChoreographyState>;
  tokenInteractionMapRef: React.MutableRefObject<Record<string, AssetInteractionState>>;
  cardInteractionMapRef: React.MutableRefObject<Record<string, AssetInteractionState>>;
  hoveredAssetRef: React.MutableRefObject<AssetIdentifier | null>;
  draggedAssetRef: React.MutableRefObject<AssetIdentifier | null>;
  getAssetInteractionState: (kind: AssetKind, id: string) => AssetInteractionState;
  beginAssetDrag: (kind: AssetKind, id: string) => void;
  applyAssetDragDelta: (kind: AssetKind, id: string, dy: number, dx: number) => void;
  endAssetDrag: (kind: AssetKind, id?: string) => void;
  setAssetHovered: (kind: AssetKind, id: string, hovered: boolean) => void;

  nudgeTokenRotation: (dy: number, dx?: number) => void;
  nudgeCardRotation: (dy: number, dx?: number) => void;
  resetTokenOrientation: (assetId?: CryptoSymbol) => void;
  resetCardOrientation: (cardId?: string) => void;
}

const ExperienceContext = createContext<ExperienceContextValue | null>(null);

export const ExperienceProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [stage, setStage] = useState<UniverseStage>('hero');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<CryptoSymbol>('BTC');
  const [exchangeDirection, setExchangeDirection] =
    useState<ExchangeDirection>('sell');
  const [selectedCardId, setSelectedCardId] = useState<string>(
    BUSINESS_CONFIG.giftCards[0]?.id ?? 'apple'
  );
  const [cardFlipped, setCardFlipped] = useState(false);

  const pointerRef = useRef({ x: 0, y: 0 });
  const scrollProgressRef = useRef(0);
  const heroActionFocusRef = useRef<HeroActionFocus>(null);
  const protectedZonesRef = useRef<Record<string, NdcZoneRect>>({});

  const pathnameRef = useRef<string>(
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const sectionElementsRef = useRef<Partial<Record<SceneId, HTMLElement | null>>>({});
  const choreographyRef = useRef<ScrollChoreographyState>({
    route: typeof window !== 'undefined' ? window.location.pathname : '/',
    primaryScene: 'hero',
    fromScene: 'hero',
    toScene: 'hero',
    transitionProgress: 0,
    scrollDirection: 'idle',
    normalizedScroll: 0,
    scrollY: 0,
    activeTransitionCount: 0,
  });

  const tokenInteractionMapRef = useRef<Record<string, AssetInteractionState>>({});
  const cardInteractionMapRef = useRef<Record<string, AssetInteractionState>>({});
  const hoveredAssetRef = useRef<AssetIdentifier | null>(null);
  const draggedAssetRef = useRef<AssetIdentifier | null>(null);

  const registerSectionElement = useCallback(
    (id: SceneId, el: HTMLElement | null) => {
      if (el === null) {
        delete sectionElementsRef.current[id];
      } else {
        sectionElementsRef.current[id] = el;
      }
    },
    []
  );

  const getAssetInteractionState = useCallback(
    (kind: AssetKind, id: string): AssetInteractionState => {
      const map =
        kind === 'card'
          ? cardInteractionMapRef.current
          : tokenInteractionMapRef.current;
      if (!map[id]) {
        map[id] = createInitialInteractionState();
      }
      return map[id];
    },
    []
  );

  const beginAssetDrag = useCallback(
    (kind: AssetKind, id: string) => {
      const state = getAssetInteractionState(kind, id);
      state.isDragging = true;
      state.velRotX = 0;
      state.velRotY = 0;
      draggedAssetRef.current = { kind, id };
    },
    [getAssetInteractionState]
  );

  const applyAssetDragDelta = useCallback(
    (kind: AssetKind, id: string, dy: number, dx: number) => {
      const state = getAssetInteractionState(kind, id);
      const maxTiltX = kind === 'card' ? 0.65 : 0.78;
      // Gentle resistance near vertical tilt limits
      const edgeFactor =
        Math.abs(state.dragRotX) > maxTiltX * 0.75 ? 0.45 : 1.0;

      state.dragRotY += dy;
      state.dragRotX = THREE.MathUtils.clamp(
        state.dragRotX + dx * edgeFactor,
        -maxTiltX,
        maxTiltX
      );
      state.velRotY = THREE.MathUtils.clamp(dy * 0.72, -0.18, 0.18);
      state.velRotX = THREE.MathUtils.clamp(dx * 0.65, -0.12, 0.12);
    },
    [getAssetInteractionState]
  );

  const endAssetDrag = useCallback(
    (kind: AssetKind, id?: string) => {
      const targetId =
        id ??
        (draggedAssetRef.current?.kind === kind
          ? draggedAssetRef.current.id
          : undefined);
      if (targetId) {
        const state = getAssetInteractionState(kind, targetId);
        state.isDragging = false;
      }
      if (
        draggedAssetRef.current &&
        draggedAssetRef.current.kind === kind &&
        (!id || draggedAssetRef.current.id === id)
      ) {
        draggedAssetRef.current = null;
      }
    },
    [getAssetInteractionState]
  );

  const setAssetHovered = useCallback(
    (kind: AssetKind, id: string, hovered: boolean) => {
      if (hovered) {
        hoveredAssetRef.current = { kind, id };
      } else if (
        hoveredAssetRef.current?.kind === kind &&
        hoveredAssetRef.current?.id === id
      ) {
        hoveredAssetRef.current = null;
      }
    },
    []
  );

  const setProtectedZone = useCallback((id: string, rect: NdcZoneRect | null) => {
    if (rect === null) {
      delete protectedZonesRef.current[id];
    } else {
      protectedZonesRef.current[id] = rect;
    }
  }, []);

  const nudgeTokenRotation = useCallback(
    (dy: number, dx = 0) => {
      const state = getAssetInteractionState('token', selectedAsset);
      state.dragRotY += dy;
      state.dragRotX = THREE.MathUtils.clamp(state.dragRotX + dx, -0.78, 0.78);
      state.velRotX = 0;
      state.velRotY = 0;
    },
    [getAssetInteractionState, selectedAsset]
  );

  const nudgeCardRotation = useCallback(
    (dy: number, dx = 0) => {
      const state = getAssetInteractionState('card', selectedCardId);
      state.dragRotY += dy;
      state.dragRotX = THREE.MathUtils.clamp(state.dragRotX + dx, -0.65, 0.65);
      state.velRotX = 0;
      state.velRotY = 0;
    },
    [getAssetInteractionState, selectedCardId]
  );

  const resetTokenOrientation = useCallback(
    (assetId?: CryptoSymbol) => {
      const targetId = assetId ?? selectedAsset;
      const state = getAssetInteractionState('token', targetId);
      state.dragRotX = 0;
      state.dragRotY = 0;
      state.velRotX = 0;
      state.velRotY = 0;
      state.isDragging = false;
    },
    [getAssetInteractionState, selectedAsset]
  );

  const resetCardOrientation = useCallback(
    (cardId?: string) => {
      const targetId = cardId ?? selectedCardId;
      const state = getAssetInteractionState('card', targetId);
      state.dragRotX = 0;
      state.dragRotY = 0;
      state.velRotX = 0;
      state.velRotY = 0;
      state.isDragging = false;
      setCardFlipped(false);
    },
    [getAssetInteractionState, selectedCardId]
  );

  return (
    <ExperienceContext.Provider
      value={{
        stage,
        setStage,
        mobileMenuOpen,
        setMobileMenuOpen,
        selectedAsset,
        setSelectedAsset,
        exchangeDirection,
        setExchangeDirection,
        selectedCardId,
        setSelectedCardId,
        cardFlipped,
        setCardFlipped,
        pointerRef,
        scrollProgressRef,
        heroActionFocusRef,
        protectedZonesRef,
        setProtectedZone,
        pathnameRef,
        sectionElementsRef,
        registerSectionElement,
        choreographyRef,
        tokenInteractionMapRef,
        cardInteractionMapRef,
        hoveredAssetRef,
        draggedAssetRef,
        getAssetInteractionState,
        beginAssetDrag,
        applyAssetDragDelta,
        endAssetDrag,
        setAssetHovered,
        nudgeTokenRotation,
        nudgeCardRotation,
        resetTokenOrientation,
        resetCardOrientation,
      }}
    >
      {children}
    </ExperienceContext.Provider>
  );
};

export function useExperience(): ExperienceContextValue {
  const ctx = useContext(ExperienceContext);
  if (!ctx) {
    throw new Error('useExperience must be used inside ExperienceProvider');
  }
  return ctx;
}
