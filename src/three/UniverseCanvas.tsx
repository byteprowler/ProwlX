import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperience } from '@/src/context/ExperienceContext';
import { CRYPTO_VISUAL_ASSETS } from '@/src/three/assetRegistry';
import { AtmosphereBackdrop, StudioEnvironment } from '@/src/three/AtmosphereBackdrop';
import { CryptoTokens3D } from '@/src/three/CryptoTokens3D';
import { GiftCards3D } from '@/src/three/GiftCards3D';
import { UniverseFallback } from '@/src/three/UniverseFallback';
import { PostProcessingRig } from '@/src/three/PostProcessingRig';
import { disposeAllProceduralTextures } from '@/src/three/proceduralTextures';
import {
  getQualityTierConfig,
  RenderingQualityTier,
  resolveRenderingQualityTier,
} from '@/src/three/qualityTiers';
import { getSceneViewportProfile, SceneViewportMode } from '@/src/three/responsiveScene';
import {
  blendCameraPoses,
  resolveCameraPose,
  resolveSceneLighting,
} from '@/src/three/director/sceneDefinitions';
import { evaluateScrollChoreography } from '@/src/three/director/scrollChoreography';
import { publishDevSceneTelemetry } from '@/src/three/director/sceneDebug';
import {
  AssetKind,
  InteractionPriority,
  SceneId,
  ScrollDirection,
} from '@/src/three/director/types';
import { MOTION_TOKENS } from '@/src/animation/motionTokens';
import { useWebGLSupport } from '@/src/hooks/useWebGLSupport';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';

const _lookTarget = new THREE.Vector3();
const _lookMat = new THREE.Matrix4();
const _targetQuat = new THREE.Quaternion();
const _targetHighlightColor = new THREE.Color();

/**
 * Ensures WebGL renderer size, CSS canvas box, pixel ratio, and perspective camera
 * FOV/aspect remain locked to the viewport container across window resize,
 * visualViewport changes, and orientation updates with zero boundary strips.
 */
const ViewportResizeSync: React.FC<{ isSoftwareRenderer: boolean }> = ({
  isSoftwareRenderer,
}) => {
  const { gl, camera } = useThree();

  useEffect(() => {
    const canvas = gl.domElement;
    const parent = canvas.parentElement;

    const enforceCanvasCss = () => {
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
    };

    const syncViewport = () => {
      enforceCanvasCss();
      const rect = parent?.getBoundingClientRect();
      const width = Math.max(
        1,
        Math.round(rect?.width || parent?.clientWidth || window.innerWidth)
      );
      const height = Math.max(
        1,
        Math.round(rect?.height || parent?.clientHeight || window.innerHeight)
      );
      const profile = getSceneViewportProfile(width, height, isSoftwareRenderer);

      const persp = camera as THREE.PerspectiveCamera;
      if (persp.isPerspectiveCamera) {
        persp.fov = profile.fov;
        persp.aspect = width / height;
        persp.updateProjectionMatrix();
      }
      gl.setPixelRatio(
        isSoftwareRenderer ? 1 : Math.min(window.devicePixelRatio || 1, profile.maxDpr)
      );
      gl.setSize(width, height, false);
    };

    syncViewport();
    const rafSync = requestAnimationFrame(syncViewport);

    let ro: ResizeObserver | null = null;
    if (parent && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(syncViewport);
      ro.observe(parent);
    }
    window.addEventListener('resize', syncViewport, { passive: true });
    window.addEventListener('orientationchange', syncViewport, { passive: true });
    const vv = window.visualViewport;
    vv?.addEventListener('resize', syncViewport, { passive: true });

    return () => {
      cancelAnimationFrame(rafSync);
      ro?.disconnect();
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      vv?.removeEventListener('resize', syncViewport);
    };
  }, [gl, camera, isSoftwareRenderer]);

  return null;
};

const SceneDirectorController: React.FC<{
  activeTokenPosRef: React.MutableRefObject<THREE.Vector3>;
  lastSelectionAtRef: React.MutableRefObject<number>;
  isSoftwareRenderer: boolean;
  reducedMotion: boolean;
  qualityTier: RenderingQualityTier;
  postProcessingActive: boolean;
}> = ({
  activeTokenPosRef,
  lastSelectionAtRef,
  isSoftwareRenderer,
  reducedMotion,
  qualityTier,
  postProcessingActive,
}) => {
  const {
    setStage,
    mobileMenuOpen,
    selectedAsset,
    selectedCardId,
    pointerRef,
    scrollProgressRef,
    heroActionFocusRef,
    pathnameRef,
    sectionElementsRef,
    choreographyRef,
    transitionDirectorRef,
    hoveredAssetRef,
    draggedAssetRef,
  } = useExperience();

  const { camera, size, gl } = useThree();
  const lookCurrent = useRef({ x: 0, y: 0 });
  const localLightRef = useRef<THREE.PointLight>(null);
  const cameraInitializedRef = useRef(false);
  const emaFrameMsRef = useRef(16.67);

  const prevScrollYRef = useRef<number>(
    typeof window !== 'undefined' ? window.scrollY : 0
  );
  const prevDirectionRef = useRef<ScrollDirection>('idle');
  const lastEmittedSceneRef = useRef<SceneId>('hero');
  const previousSceneRef = useRef<SceneId>('hero');

  useFrame((_, rawDelta) => {
    const frameMs = Math.min(250, Math.max(1, rawDelta * 1000));
    emaFrameMsRef.current = emaFrameMsRef.current * 0.9 + frameMs * 0.1;
    const delta = Math.min(rawDelta, 0.05);
    const profile = getSceneViewportProfile(size.width, size.height, isSoftwareRenderer);

    // Deterministic bidirectional scroll choreography
    const scrollChoreo = evaluateScrollChoreography({
      pathname: pathnameRef.current,
      sectionElements: sectionElementsRef.current,
      prevScrollY: prevScrollYRef.current,
      prevDirection: prevDirectionRef.current,
    });

    prevScrollYRef.current = scrollChoreo.scrollY;
    if (scrollChoreo.scrollDirection !== 'idle') {
      prevDirectionRef.current = scrollChoreo.scrollDirection;
    }

    // Arbitrate cleanly between active cross-route TransitionDirector handoff and scroll choreography
    const evaluated = transitionDirectorRef.current.evaluate({
      nowMs: performance.now(),
      scrollChoreo,
      isCompact: profile.isCompact,
      reducedMotion,
    });
    const nextChoreo = evaluated.choreography;

    choreographyRef.current = nextChoreo;
    scrollProgressRef.current = nextChoreo.normalizedScroll;

    if (nextChoreo.primaryScene !== lastEmittedSceneRef.current) {
      previousSceneRef.current = lastEmittedSceneRef.current;
      lastEmittedSceneRef.current = nextChoreo.primaryScene;
      setStage(nextChoreo.primaryScene);
    }

    const isBlending =
      nextChoreo.fromScene !== nextChoreo.toScene &&
      nextChoreo.transitionProgress > 0.0005;

    const camEvalCtx = {
      pointer: pointerRef.current,
      heroActionFocus: heroActionFocusRef.current,
      profile,
    };

    const camA = resolveCameraPose(nextChoreo.fromScene, camEvalCtx);
    const camTarget = isBlending
      ? blendCameraPoses(
          camA,
          resolveCameraPose(nextChoreo.toScene, camEvalCtx),
          nextChoreo.transitionProgress
        )
      : camA;

    const routeFovPulse =
      evaluated.owner === 'route' && isBlending && !reducedMotion
        ? Math.sin(nextChoreo.transitionProgress * Math.PI) *
          MOTION_TOKENS.limits.transitionFovPulseMax *
          (profile.isCompact ? 0.5 : 1)
        : 0;
    const targetFov = profile.fov + camTarget.fovDelta + routeFovPulse;
    const persp = camera as THREE.PerspectiveCamera;

    // On initial mount (including direct URL deep-links), lock frame-0 camera pose without fly-in from Hero
    if (!cameraInitializedRef.current) {
      cameraInitializedRef.current = true;
      camera.position.set(camTarget.x, camTarget.y, camTarget.z);
      lookCurrent.current = { x: camTarget.lx, y: camTarget.ly };
      _lookTarget.set(camTarget.lx, camTarget.ly, 0);
      camera.lookAt(_lookTarget);
      if (persp.isPerspectiveCamera) {
        persp.fov = targetFov;
        persp.updateProjectionMatrix();
      }
      lastEmittedSceneRef.current = nextChoreo.primaryScene;
      previousSceneRef.current = nextChoreo.primaryScene;
    } else {
      const camLambda =
        evaluated.owner === 'route'
          ? MOTION_TOKENS.damping.cameraRoute
          : isBlending
            ? MOTION_TOKENS.damping.cameraScroll
            : 6.5;

      camera.position.x = THREE.MathUtils.damp(
        camera.position.x,
        camTarget.x,
        camLambda,
        delta
      );
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        camTarget.y,
        camLambda,
        delta
      );
      camera.position.z = THREE.MathUtils.damp(
        camera.position.z,
        camTarget.z,
        camLambda,
        delta
      );

      lookCurrent.current.x = THREE.MathUtils.damp(
        lookCurrent.current.x,
        camTarget.lx,
        camLambda,
        delta
      );
      lookCurrent.current.y = THREE.MathUtils.damp(
        lookCurrent.current.y,
        camTarget.ly,
        camLambda,
        delta
      );

      _lookTarget.set(lookCurrent.current.x, lookCurrent.current.y, 0);
      _lookMat.lookAt(camera.position, _lookTarget, camera.up);
      _targetQuat.setFromRotationMatrix(_lookMat);
      camera.quaternion.slerp(
        _targetQuat,
        1 - Math.exp(-camLambda * 1.15 * delta)
      );

      if (persp.isPerspectiveCamera && Math.abs(persp.fov - targetFov) > 0.015) {
        persp.fov = THREE.MathUtils.damp(
          persp.fov,
          targetFov,
          MOTION_TOKENS.damping.fov,
          delta
        );
        persp.updateProjectionMatrix();
      }
    }

    // Smooth focal highlight pointLight tracking blended lighting + showroom focus
    if (localLightRef.current) {
      const t = nextChoreo.fromScene === nextChoreo.toScene ? 0 : nextChoreo.transitionProgress;
      const giftWeight =
        (nextChoreo.fromScene === 'giftcards' ? 1 - t : 0) +
        (nextChoreo.toScene === 'giftcards' ? t : 0);

      const ctaGiftFocus =
        nextChoreo.primaryScene === 'hero' && heroActionFocusRef.current === 'giftcards';
      const targetPos = activeTokenPosRef.current;

      const showroomX = profile.isCompact ? 0 : -1.15;
      const showroomY = 0.35;
      const showroomZ = 3.2;

      const cryptoX = ctaGiftFocus ? 2.4 : targetPos.x;
      const cryptoY = ctaGiftFocus ? 0.2 : targetPos.y + 0.4;
      const cryptoZ = ctaGiftFocus ? 2.2 : targetPos.z + 1.85;

      const lightTargetX = THREE.MathUtils.lerp(cryptoX, showroomX, giftWeight);
      const lightTargetY = THREE.MathUtils.lerp(cryptoY, showroomY, giftWeight);
      const lightTargetZ = THREE.MathUtils.lerp(cryptoZ, showroomZ, giftWeight);

      localLightRef.current.position.x = THREE.MathUtils.damp(
        localLightRef.current.position.x,
        lightTargetX,
        6.5,
        delta
      );
      localLightRef.current.position.y = THREE.MathUtils.damp(
        localLightRef.current.position.y,
        lightTargetY,
        6.5,
        delta
      );
      localLightRef.current.position.z = THREE.MathUtils.damp(
        localLightRef.current.position.z,
        lightTargetZ,
        6.5,
        delta
      );

      const lightSpecA = resolveSceneLighting(
        nextChoreo.fromScene,
        selectedAsset,
        heroActionFocusRef.current
      );
      const lightSpecB = isBlending
        ? resolveSceneLighting(
            nextChoreo.toScene,
            selectedAsset,
            heroActionFocusRef.current
          )
        : lightSpecA;

      const targetIntensity = THREE.MathUtils.lerp(
        lightSpecA.highlightIntensity,
        lightSpecB.highlightIntensity,
        isBlending ? t : 0
      );

      localLightRef.current.intensity = THREE.MathUtils.damp(
        localLightRef.current.intensity,
        targetIntensity,
        5.5,
        delta
      );

      const tokenHex =
        CRYPTO_VISUAL_ASSETS[selectedAsset]?.material.localLightColor ?? '#A855F7';
      const hex = giftWeight > 0.5 || ctaGiftFocus ? '#C084FC' : tokenHex;
      _targetHighlightColor.set(hex);
      localLightRef.current.color.lerp(
        _targetHighlightColor,
        1 - Math.exp(-4.5 * delta)
      );
    }

    // Priority arbitration: Navigation > Dragging > Selection > Transition > Hover > Ambient
    let priority: InteractionPriority = 'ambient';
    if (mobileMenuOpen) {
      priority = 'navigation';
    } else if (draggedAssetRef.current) {
      priority = 'dragging';
    } else if (Date.now() - lastSelectionAtRef.current < 450) {
      priority = 'selection';
    } else if (nextChoreo.activeTransitionCount > 0) {
      priority = 'transition';
    } else if (hoveredAssetRef.current) {
      priority = 'hover';
    } else if (
      nextChoreo.primaryScene === 'tokens' ||
      nextChoreo.primaryScene === 'exchange' ||
      nextChoreo.primaryScene === 'giftcards'
    ) {
      priority = 'selection';
    }

    publishDevSceneTelemetry({
      route: nextChoreo.route,
      sourceRoute: evaluated.sourceRoute,
      destinationRoute: evaluated.destinationRoute,
      activeScene: nextChoreo.primaryScene,
      previousScene: previousSceneRef.current,
      fromScene: nextChoreo.fromScene,
      toScene: nextChoreo.toScene,
      scrollDirection: nextChoreo.scrollDirection,
      normalizedScroll: nextChoreo.normalizedScroll,
      transitionProgress: nextChoreo.transitionProgress,
      transitionIntent: evaluated.intent,
      transitionOwner: evaluated.owner,
      transitionId: evaluated.transitionId,
      interrupted: evaluated.interrupted,
      routeReady: evaluated.routeReady,
      cameraFov: persp.isPerspectiveCamera ? Number(persp.fov.toFixed(2)) : profile.fov,
      selectedAsset,
      selectedCardId,
      hoveredAsset: hoveredAssetRef.current,
      draggedAsset: draggedAssetRef.current,
      interactionPriority: priority,
      activeTransitionCount: nextChoreo.activeTransitionCount,
      viewportMode: profile.mode,
      renderingMetrics: {
        qualityTier,
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
        programs: gl.info.programs?.length ?? 0,
        avgFrameMs: Number(emaFrameMsRef.current.toFixed(2)),
        estimatedFps: Math.round(1000 / Math.max(1, emaFrameMsRef.current)),
        postProcessing: postProcessingActive,
      },
    });
  });

  return (
    <pointLight
      ref={localLightRef}
      position={[2.45, 0.9, 2.7]}
      intensity={0.62}
      distance={4.8}
      decay={2}
      color="#F59E0B"
    />
  );
};

export const UniverseCanvas: React.FC = () => {
  const {
    mobileMenuOpen,
    selectedAsset,
    setSelectedAsset,
    exchangeDirection,
    selectedCardId,
    setSelectedCardId,
    cardFlipped,
    pointerRef,
    scrollProgressRef,
    heroActionFocusRef,
    protectedZonesRef,
    choreographyRef,
    hoveredAssetRef,
    draggedAssetRef,
    getAssetInteractionState,
    beginAssetDrag,
    applyAssetDragDelta,
    endAssetDrag,
    setAssetHovered,
    resetTokenOrientation,
    resetCardOrientation,
    marketMetricsRef,
  } = useExperience();

  const { supported, isSoftwareRenderer, checked } = useWebGLSupport();
  const reducedMotion = useReducedMotion();
  const [contextLost, setContextLost] = useState(false);
  const [pageVisible, setPageVisible] = useState(
    () => (typeof document === 'undefined' ? true : document.visibilityState !== 'hidden')
  );
  const [viewportMode, setViewportMode] = useState<SceneViewportMode>(() =>
    typeof window === 'undefined'
      ? 'desktop'
      : getSceneViewportProfile(window.innerWidth, window.innerHeight, false).mode
  );
  const activeTokenPosRef = useRef(new THREE.Vector3(2.45, 0.58, 0.9));
  const lastSelectionAtRef = useRef<number>(0);

  const qualityTier = resolveRenderingQualityTier(isSoftwareRenderer, viewportMode);
  const tierConfig = getQualityTierConfig(qualityTier);
  const postProcessingActive =
    tierConfig.enablePostProcessing && !isSoftwareRenderer && !reducedMotion;

  const dragRef = useRef<{
    active: boolean;
    kind: AssetKind;
    id: string;
    lastX: number;
    lastY: number;
  }>({
    active: false,
    kind: 'token',
    id: 'BTC',
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    lastSelectionAtRef.current = Date.now();
  }, [selectedAsset, selectedCardId]);

  useEffect(() => {
    const syncMode = () => {
      const next = getSceneViewportProfile(
        window.innerWidth,
        window.innerHeight,
        isSoftwareRenderer
      ).mode;
      setViewportMode((prev) => (prev === next ? prev : next));
    };
    syncMode();
    window.addEventListener('resize', syncMode, { passive: true });
    return () => window.removeEventListener('resize', syncMode);
  }, [isSoftwareRenderer]);

  useEffect(() => {
    return () => {
      disposeAllProceduralTextures();
    };
  }, []);

  useEffect(() => {
    if (mobileMenuOpen && dragRef.current.active) {
      endAssetDrag(dragRef.current.kind, dragRef.current.id);
      dragRef.current.active = false;
    }
  }, [mobileMenuOpen, endAssetDrag]);

  useEffect(() => {
    const onVisibility = () => {
      setPageVisible(document.visibilityState !== 'hidden');
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const startDirectDrag = useCallback(
    (kind: AssetKind, id: string, clientX: number, clientY: number) => {
      if (mobileMenuOpen) return;
      if (dragRef.current.active) {
        endAssetDrag(dragRef.current.kind, dragRef.current.id);
      }
      dragRef.current = {
        active: true,
        kind,
        id,
        lastX: clientX,
        lastY: clientY,
      };
      beginAssetDrag(kind, id);
    },
    [mobileMenuOpen, beginAssetDrag, endAssetDrag]
  );

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') {
        const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
        pointerRef.current = { x: nx, y: ny };
      }

      if (dragRef.current.active && e.pointerType !== 'touch') {
        const dx = e.clientX - dragRef.current.lastX;
        const dy = e.clientY - dragRef.current.lastY;
        dragRef.current.lastX = e.clientX;
        dragRef.current.lastY = e.clientY;

        applyAssetDragDelta(
          dragRef.current.kind,
          dragRef.current.id,
          dx * 0.009,
          dy * 0.005
        );
      }
    };

    const endDrag = () => {
      if (dragRef.current.active) {
        endAssetDrag(dragRef.current.kind, dragRef.current.id);
        dragRef.current.active = false;
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    window.addEventListener('blur', endDrag);
    window.addEventListener('scroll', endDrag, { passive: true, capture: true });

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      window.removeEventListener('blur', endDrag);
      window.removeEventListener('scroll', endDrag, true);
    };
  }, [pointerRef, applyAssetDragDelta, endAssetDrag]);

  // Wait until WebGL capability probe completes before creating the R3F context
  const shouldFallback = !checked || !supported || contextLost || reducedMotion;

  if (shouldFallback) {
    return <UniverseFallback />;
  }

  return (
    <div
      className={`fixed inset-0 z-0 bg-[#05040A] ${
        mobileMenuOpen ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
      style={{ touchAction: 'pan-y pinch-zoom' }}
      onPointerDown={(e) => {
        // Touch dragging is scoped to dedicated StageGestureSurface zones so mobile scrolling never hijacks
        if (mobileMenuOpen || e.pointerType === 'touch') return;
        const activeScene = choreographyRef.current.primaryScene;
        const fallbackKind: AssetKind = activeScene === 'giftcards' ? 'card' : 'token';
        const fallbackId = fallbackKind === 'card' ? selectedCardId : selectedAsset;
        startDirectDrag(fallbackKind, fallbackId, e.clientX, e.clientY);
      }}
      onDoubleClick={() => {
        if (mobileMenuOpen) return;
        const hovered = hoveredAssetRef.current;
        if (hovered?.kind === 'card') {
          resetCardOrientation(hovered.id);
        } else if (hovered?.kind === 'token') {
          resetTokenOrientation(hovered.id as never);
        } else if (choreographyRef.current.primaryScene === 'giftcards') {
          resetCardOrientation();
        } else {
          resetTokenOrientation();
        }
      }}
    >
      <Canvas
        frameloop={pageVisible ? 'always' : 'demand'}
        dpr={isSoftwareRenderer ? 1 : [1, 1.75]}
        resize={{ scroll: true, debounce: 0 }}
        style={{ width: '100%', height: '100%', display: 'block' }}
        camera={{ position: [0, 0.12, 7.4], fov: 42, near: 0.1, far: 80 }}
        gl={{
          antialias: !isSoftwareRenderer,
          powerPreference: 'high-performance',
          alpha: false,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 0.96,
        }}
        onCreated={({ gl, scene }) => {
          scene.fog = new THREE.FogExp2('#05040A', 0.028);
          const canvas = gl.domElement;
          canvas.style.display = 'block';
          canvas.style.width = '100%';
          canvas.style.height = '100%';
          canvas.addEventListener(
            'webglcontextlost',
            (e) => {
              e.preventDefault();
              setContextLost(true);
            },
            false
          );
          canvas.addEventListener(
            'webglcontextrestored',
            () => {
              setContextLost(false);
            },
            false
          );
        }}
      >
        <ViewportResizeSync isSoftwareRenderer={isSoftwareRenderer} />
        <StudioEnvironment qualityTier={qualityTier} />
        <SceneDirectorController
          activeTokenPosRef={activeTokenPosRef}
          lastSelectionAtRef={lastSelectionAtRef}
          isSoftwareRenderer={isSoftwareRenderer}
          reducedMotion={reducedMotion}
          qualityTier={qualityTier}
          postProcessingActive={postProcessingActive}
        />

        {/* Controlled nocturnal 3-point studio lighting preserving dark contrast */}
        <hemisphereLight args={['#7E86A8', '#05040A', 0.24]} />
        <directionalLight position={[4.5, 5.2, 5.5]} intensity={1.12} color="#FFF4E6" />
        <directionalLight position={[-5.5, 1.2, -4.2]} intensity={0.85} color="#8B5CF6" />
        <directionalLight position={[0, -4.5, 2.5]} intensity={0.22} color="#38BDF8" />

        <AtmosphereBackdrop
          choreographyRef={choreographyRef}
          selectedAsset={selectedAsset}
          heroActionFocusRef={heroActionFocusRef}
          pointerRef={pointerRef}
          isSoftwareGl={isSoftwareRenderer}
        />

        <CryptoTokens3D
          choreographyRef={choreographyRef}
          selectedAsset={selectedAsset}
          onSelectAsset={(asset) => {
            lastSelectionAtRef.current = Date.now();
            setSelectedAsset(asset);
            resetTokenOrientation(asset);
          }}
          exchangeDirection={exchangeDirection}
          selectedCardId={selectedCardId}
          cardFlipped={cardFlipped}
          pointerRef={pointerRef}
          scrollProgressRef={scrollProgressRef}
          heroActionFocusRef={heroActionFocusRef}
          protectedZonesRef={protectedZonesRef}
          activeTokenPosRef={activeTokenPosRef}
          getAssetInteractionState={getAssetInteractionState}
          hoveredAssetRef={hoveredAssetRef}
          draggedAssetRef={draggedAssetRef}
          onStartDirectDrag={(id, clientX, clientY) =>
            startDirectDrag('token', id, clientX, clientY)
          }
          onHoverAsset={(id, hovered) => setAssetHovered('token', id, hovered)}
          isSoftwareGl={isSoftwareRenderer}
          qualityTier={qualityTier}
          marketMetricsRef={marketMetricsRef}
        />

        <GiftCards3D
          choreographyRef={choreographyRef}
          selectedAsset={selectedAsset}
          exchangeDirection={exchangeDirection}
          selectedCardId={selectedCardId}
          onSelectCard={(id) => {
            lastSelectionAtRef.current = Date.now();
            setSelectedCardId(id);
            resetCardOrientation(id);
          }}
          cardFlipped={cardFlipped}
          pointerRef={pointerRef}
          scrollProgressRef={scrollProgressRef}
          heroActionFocusRef={heroActionFocusRef}
          protectedZonesRef={protectedZonesRef}
          getAssetInteractionState={getAssetInteractionState}
          hoveredAssetRef={hoveredAssetRef}
          draggedAssetRef={draggedAssetRef}
          onStartDirectDrag={(id, clientX, clientY) =>
            startDirectDrag('card', id, clientX, clientY)
          }
          onHoverAsset={(id, hovered) => setAssetHovered('card', id, hovered)}
          isSoftwareGl={isSoftwareRenderer}
          qualityTier={qualityTier}
        />

        {postProcessingActive && <PostProcessingRig enabled={postProcessingActive} />}
      </Canvas>
    </div>
  );
};
