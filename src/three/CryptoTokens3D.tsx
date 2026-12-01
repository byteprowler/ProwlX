import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import {
  HeroActionFocus,
  NdcZoneRect,
} from '@/src/context/ExperienceContext';
import {
  CRYPTO_VISUAL_ASSETS,
  VisualTokenSymbol,
} from '@/src/three/assetRegistry';
import {
  getCachedCoinEdgeMaps,
  getCachedCoinTextureSet,
} from '@/src/three/proceduralTextures';
import {
  getQualityTierConfig,
  QualityTierConfig,
  RenderingQualityTier,
} from '@/src/three/qualityTiers';
import {
  applyMedallionShader,
  applySolanaIridescentShader,
  updateShaderUniforms,
} from '@/src/three/shaders/materialShaders';
import { getSceneViewportProfile } from '@/src/three/responsiveScene';
import {
  ALL_TOKEN_IDS,
  applyRouteTransitionArc,
  blendTransformPoses,
  getAssetPhase,
  resolveTokenScenePose,
} from '@/src/three/director/sceneDefinitions';
import {
  AssetIdentifier,
  AssetInteractionState,
  AssetKind,
  CryptoAssetId,
  SceneEvalContext,
  ScrollChoreographyState,
} from '@/src/three/director/types';
import type { ConstellationMetric } from '@/src/services/constellationMetrics';
import { CryptoSymbol, ExchangeDirection } from '@/src/types';

interface TokenRigRefs {
  sceneGroup: THREE.Group | null;
  ambientGroup: THREE.Group | null;
  selectionGroup: THREE.Group | null;
  hoverGroup: THREE.Group | null;
  dragGroup: THREE.Group | null;
  momentumRing: THREE.Mesh | null;
  shaderMats: THREE.Material[];
}

interface CryptoTokens3DProps {
  choreographyRef: React.MutableRefObject<ScrollChoreographyState>;
  selectedAsset: CryptoSymbol;
  onSelectAsset: (asset: CryptoSymbol) => void;
  exchangeDirection: ExchangeDirection;
  selectedCardId: string;
  cardFlipped: boolean;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  scrollProgressRef: React.MutableRefObject<number>;
  heroActionFocusRef: React.MutableRefObject<HeroActionFocus>;
  protectedZonesRef: React.MutableRefObject<Record<string, NdcZoneRect>>;
  activeTokenPosRef: React.MutableRefObject<THREE.Vector3>;
  getAssetInteractionState: (kind: AssetKind, id: string) => AssetInteractionState;
  hoveredAssetRef: React.MutableRefObject<AssetIdentifier | null>;
  draggedAssetRef: React.MutableRefObject<AssetIdentifier | null>;
  onStartDirectDrag: (id: CryptoAssetId, clientX: number, clientY: number) => void;
  onHoverAsset: (id: CryptoAssetId, hovered: boolean) => void;
  isSoftwareGl: boolean;
  qualityTier: RenderingQualityTier;
  marketMetricsRef: React.MutableRefObject<Record<CryptoSymbol, ConstellationMetric>>;
}

interface SharedTokenGeometries {
  solUp: THREE.ExtrudeGeometry;
  solDown: THREE.ExtrudeGeometry;
  ethUpper: THREE.ExtrudeGeometry;
  ethLower: THREE.ExtrudeGeometry;
}

function createSolanaBarGeometry(tiltSign: 1 | -1, bevelSegments: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const hw = 0.56;
  const hh = 0.115;
  const skew = 0.145 * tiltSign;

  shape.moveTo(-hw + skew, -hh);
  shape.lineTo(hw + skew, -hh);
  shape.lineTo(hw - skew, hh);
  shape.lineTo(-hw - skew, hh);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.02,
    bevelSegments,
  });
  geo.center();
  return geo;
}

function createEthereumHalfGeometry(
  isUpper: boolean,
  bevelSegments: number
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  if (isUpper) {
    shape.moveTo(0, 0.72);
    shape.lineTo(0.46, 0.06);
    shape.lineTo(0, -0.14);
    shape.lineTo(-0.46, 0.06);
  } else {
    shape.moveTo(0, -0.12);
    shape.lineTo(0.46, 0.08);
    shape.lineTo(0, -0.74);
    shape.lineTo(-0.46, 0.08);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.042,
    bevelSegments,
  });
  geo.translate(0, 0, -0.08);
  return geo;
}

const SingleTokenSculpture: React.FC<{
  symbol: VisualTokenSymbol;
  selected: boolean;
  hovered: boolean;
  exchangeDirection: ExchangeDirection;
  tierConfig: QualityTierConfig;
  maxAnisotropy: number;
  sharedGeos: SharedTokenGeometries;
  registerShaderMats: (mats: THREE.Material[]) => void;
  solTopRef?: React.Ref<THREE.Mesh>;
  solMidRef?: React.Ref<THREE.Mesh>;
  solBotRef?: React.Ref<THREE.Mesh>;
}> = ({
  symbol,
  selected,
  hovered,
  exchangeDirection,
  tierConfig,
  maxAnisotropy,
  sharedGeos,
  registerShaderMats,
  solTopRef,
  solMidRef,
  solBotRef,
}) => {
  const def = CRYPTO_VISUAL_ASSETS[symbol];
  const segs = tierConfig.coinRadialSegments;
  const r = def.geometry.radius;
  const thick = def.geometry.thickness;
  const rimTube = def.geometry.rimTube;

  const coinTexSet = useMemo(
    () => getCachedCoinTextureSet(symbol, tierConfig, maxAnisotropy),
    [symbol, tierConfig, maxAnisotropy]
  );
  const edgeMaps = useMemo(
    () => getCachedCoinEdgeMaps(tierConfig, maxAnisotropy),
    [tierConfig, maxAnisotropy]
  );

  // Restrained emissive whisper (zero idle light-bulb glow; subtle accent on hover)
  const baseEmissive = 0.0;

  const materials = useMemo(() => {
    if (def.representation === 'eth-crystal') {
      const outerUpper = new THREE.MeshPhysicalMaterial({
        color: '#A6B1CC',
        flatShading: true,
        metalness: 0.74,
        roughness: 0.24,
        clearcoat: 0.22,
        clearcoatRoughness: 0.18,
        iridescence: 0.16,
        iridescenceIOR: 1.35,
        iridescenceThicknessMinimum: 160,
        iridescenceThicknessMaximum: 420,
        envMapIntensity: 0.62,
        emissive: new THREE.Color(def.material.accentColor),
        emissiveIntensity: 0.015,
      });

      const outerLower = new THREE.MeshPhysicalMaterial({
        color: '#4C5670',
        flatShading: true,
        metalness: 0.78,
        roughness: 0.28,
        clearcoat: 0.18,
        clearcoatRoughness: 0.22,
        iridescence: 0.12,
        iridescenceIOR: 1.34,
        iridescenceThicknessMinimum: 160,
        iridescenceThicknessMaximum: 400,
        envMapIntensity: 0.54,
        emissive: new THREE.Color(def.material.accentColor),
        emissiveIntensity: 0.01,
      });

      return { kind: 'eth' as const, outerUpper, outerLower };
    }

    if (def.representation === 'sol-bars') {
      const chassis = new THREE.MeshPhysicalMaterial({
        color: '#14151D',
        metalness: 0.72,
        roughness: 0.72,
        bumpMap: tierConfig.enableNormalMaps ? coinTexSet.bumpMap : null,
        bumpScale: 0.008,
        roughnessMap: tierConfig.enableRoughnessMaps ? coinTexSet.roughnessMap : null,
        clearcoat: 0.16,
        clearcoatRoughness: 0.36,
        envMapIntensity: 0.46,
      });

      const rim = new THREE.MeshStandardMaterial({
        color: '#2A2C3D',
        metalness: 0.82,
        roughness: 0.72,
        bumpMap: tierConfig.enableNormalMaps ? edgeMaps.bumpMap : null,
        bumpScale: 0.01,
        roughnessMap: tierConfig.enableRoughnessMaps ? edgeMaps.roughnessMap : null,
        envMapIntensity: 0.5,
      });

      const mkBar = (tintHex: string, emissiveHex: string, idx: number) => {
        const mat = new THREE.MeshPhysicalMaterial({
          map: coinTexSet.faceMap,
          color: tintHex,
          metalness: 0.42,
          roughness: 0.26,
          bumpMap: tierConfig.enableNormalMaps ? coinTexSet.bumpMap : null,
          bumpScale: 0.006,
          clearcoat: 0.24,
          clearcoatRoughness: 0.22,
          iridescence: 0.28,
          iridescenceIOR: 1.38,
          iridescenceThicknessMinimum: 180,
          iridescenceThicknessMaximum: 520,
          envMapIntensity: 0.54,
          emissive: new THREE.Color(emissiveHex),
          emissiveIntensity: 0.012,
        });
        if (tierConfig.enableCustomShaders) {
          applySolanaIridescentShader(mat, `${tierConfig.tier}-${idx}`);
        }
        return mat;
      };

      const barTop = mkBar('#00FFA3', '#03E1FF', 0);
      const barMid = mkBar('#03E1FF', '#03E1FF', 1);
      const barBot = mkBar('#DC1FFF', '#9945FF', 2);

      return { kind: 'sol' as const, chassis, rim, barTop, barMid, barBot };
    }

    const isBrushedBullion = def.material.surfaceFinish === 'brushed-gold';
    const frontMat = new THREE.MeshPhysicalMaterial({
      map: coinTexSet.faceMap,
      bumpMap: tierConfig.enableNormalMaps ? coinTexSet.bumpMap : null,
      bumpScale: symbol === 'BTC' ? 0.018 : 0.015,
      roughnessMap: tierConfig.enableRoughnessMaps ? coinTexSet.roughnessMap : null,
      metalnessMap: coinTexSet.metalnessMap,
      metalness: def.material.metalness,
      roughness: def.material.roughness,
      clearcoat: def.material.clearcoat,
      clearcoatRoughness: isBrushedBullion ? 0.28 : 0.24,
      anisotropy: isBrushedBullion ? 0.22 : 0.08,
      envMapIntensity: def.material.envMapIntensity,
      emissive: new THREE.Color(def.material.accentColor),
      emissiveIntensity: 0.0,
    });

    const backMat = new THREE.MeshPhysicalMaterial({
      map: coinTexSet.faceMap,
      bumpMap: tierConfig.enableNormalMaps ? coinTexSet.bumpMap : null,
      bumpScale: symbol === 'BTC' ? 0.018 : 0.015,
      roughnessMap: tierConfig.enableRoughnessMaps ? coinTexSet.roughnessMap : null,
      metalnessMap: coinTexSet.metalnessMap,
      metalness: def.material.metalness,
      roughness: def.material.roughness,
      clearcoat: def.material.clearcoat,
      clearcoatRoughness: isBrushedBullion ? 0.28 : 0.24,
      anisotropy: isBrushedBullion ? 0.22 : 0.08,
      envMapIntensity: def.material.envMapIntensity,
    });

    if (tierConfig.enableCustomShaders) {
      applyMedallionShader(frontMat, {
        cacheKey: `${symbol}-front-${tierConfig.tier}`,
        accentColor: def.material.accentColor,
        sheenStrength: isBrushedBullion ? 0.05 : 0.04,
        brushStrength: 0.0,
      });
      applyMedallionShader(backMat, {
        cacheKey: `${symbol}-back-${tierConfig.tier}`,
        accentColor: def.material.accentColor,
        sheenStrength: isBrushedBullion ? 0.04 : 0.03,
        brushStrength: 0.0,
      });
    }

    const edgeMat = new THREE.MeshPhysicalMaterial({
      color: def.material.rimColor,
      metalness: 0.82,
      roughness: 0.72,
      bumpMap: tierConfig.enableNormalMaps ? edgeMaps.bumpMap : null,
      bumpScale: 0.014,
      roughnessMap: tierConfig.enableRoughnessMaps ? edgeMaps.roughnessMap : null,
      clearcoat: 0.18,
      clearcoatRoughness: 0.28,
      envMapIntensity: def.material.envMapIntensity + 0.05,
    });

    const rimMat = new THREE.MeshStandardMaterial({
      color: def.material.rimColor,
      metalness: 0.82,
      roughness: 0.26,
      envMapIntensity: def.material.envMapIntensity + 0.06,
    });

    return { kind: 'coin' as const, frontMat, backMat, edgeMat, rimMat };
  }, [symbol, def, tierConfig, coinTexSet, edgeMaps]);

  useEffect(() => {
    const activeMats: THREE.Material[] =
      materials.kind === 'eth'
        ? [materials.outerUpper, materials.outerLower]
        : materials.kind === 'sol'
          ? [materials.barTop, materials.barMid, materials.barBot]
          : [materials.frontMat, materials.backMat];
    registerShaderMats(activeMats);

    return () => {
      registerShaderMats([]);
      if (materials.kind === 'eth') {
        materials.outerUpper.dispose();
        materials.outerLower.dispose();
      } else if (materials.kind === 'sol') {
        materials.chassis.dispose();
        materials.rim.dispose();
        materials.barTop.dispose();
        materials.barMid.dispose();
        materials.barBot.dispose();
      } else {
        materials.frontMat.dispose();
        materials.backMat.dispose();
        materials.edgeMat.dispose();
        materials.rimMat.dispose();
      }
    };
  }, [materials, registerShaderMats]);

  useEffect(() => {
    if (materials.kind === 'eth') {
      materials.outerUpper.emissiveIntensity = 0.015 + (hovered ? 0.025 : 0);
      materials.outerLower.emissiveIntensity = 0.01 + (hovered ? 0.02 : 0);
    } else if (materials.kind === 'sol') {
      const val = 0.012 + (hovered ? 0.02 : 0);
      materials.barTop.emissiveIntensity = val;
      materials.barMid.emissiveIntensity = val;
      materials.barBot.emissiveIntensity = val * 1.1;
    } else {
      materials.frontMat.emissiveIntensity = hovered ? 0.018 : baseEmissive;
      materials.frontMat.envMapIntensity =
        def.material.envMapIntensity + (hovered ? 0.14 : 0);
    }
  }, [materials, baseEmissive, hovered, def.material.envMapIntensity]);

  if (materials.kind === 'eth') {
    return (
      <group>
        <mesh
          geometry={sharedGeos.ethUpper}
          material={materials.outerUpper}
          position={[0, hovered ? 0.125 : 0.1, 0]}
        />
        <mesh
          geometry={sharedGeos.ethLower}
          material={materials.outerLower}
          position={[0, hovered ? -0.06 : -0.04, 0]}
        />
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[0.66, 0.035, 0.15]} />
          <meshStandardMaterial
            color="#94A3B8"
            metalness={0.82}
            roughness={0.26}
            envMapIntensity={0.55}
          />
        </mesh>
      </group>
    );
  }

  if (materials.kind === 'sol') {
    return (
      <group>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.chassis}>
          <cylinderGeometry args={[r, r, 0.09, segs]} />
        </mesh>
        <mesh material={materials.rim}>
          <torusGeometry
            args={[r, 0.04, tierConfig.torusRadialSegments, tierConfig.torusTubularSegments]}
          />
        </mesh>
        <mesh
          ref={solTopRef}
          geometry={sharedGeos.solUp}
          material={materials.barTop}
          position={[0, 0.34, 0.075]}
        />
        <mesh
          ref={solMidRef}
          geometry={sharedGeos.solDown}
          material={materials.barMid}
          position={[0, 0, 0.075]}
        />
        <mesh
          ref={solBotRef}
          geometry={sharedGeos.solUp}
          material={materials.barBot}
          position={[0, -0.34, 0.075]}
        />
      </group>
    );
  }

  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.edgeMat}>
        <cylinderGeometry args={[r, r, thick, segs]} />
      </mesh>
      <mesh material={materials.rimMat}>
        <torusGeometry
          args={[r, rimTube, tierConfig.torusRadialSegments, tierConfig.torusTubularSegments]}
        />
      </mesh>
      <mesh position={[0, 0, thick * 0.54]} material={materials.frontMat}>
        <circleGeometry args={[r * 0.935, segs]} />
      </mesh>
      <mesh
        position={[0, 0, -thick * 0.54]}
        rotation={[0, Math.PI, 0]}
        material={materials.backMat}
      >
        <circleGeometry args={[r * 0.935, segs]} />
      </mesh>
    </group>
  );
};

export const CryptoTokens3D: React.FC<CryptoTokens3DProps> = ({
  choreographyRef,
  selectedAsset,
  onSelectAsset,
  exchangeDirection,
  selectedCardId,
  cardFlipped,
  pointerRef,
  scrollProgressRef,
  heroActionFocusRef,
  protectedZonesRef,
  activeTokenPosRef,
  getAssetInteractionState,
  hoveredAssetRef,
  draggedAssetRef,
  onStartDirectDrag,
  onHoverAsset,
  isSoftwareGl,
  qualityTier,
  marketMetricsRef,
}) => {
  const { camera, size, gl } = useThree();
  const rigMapRef = useRef<Record<string, TokenRigRefs>>({});
  const rigInitializedRef = useRef<Record<string, boolean>>({});
  const tapPulseMapRef = useRef<Record<string, number>>({});
  const solBarsRef = useRef<{
    top: THREE.Mesh | null;
    mid: THREE.Mesh | null;
    bot: THREE.Mesh | null;
  }>({ top: null, mid: null, bot: null });
  const [hoveredSymbol, setHoveredSymbol] = useState<VisualTokenSymbol | null>(null);

  const tierConfig = useMemo(() => getQualityTierConfig(qualityTier), [qualityTier]);
  const maxAnisotropy = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);

  const sharedGeos = useMemo<SharedTokenGeometries>(() => {
    return {
      solUp: createSolanaBarGeometry(1, tierConfig.bevelSegments),
      solDown: createSolanaBarGeometry(-1, tierConfig.bevelSegments),
      ethUpper: createEthereumHalfGeometry(true, tierConfig.bevelSegments),
      ethLower: createEthereumHalfGeometry(false, tierConfig.bevelSegments),
    };
  }, [tierConfig.bevelSegments]);

  useEffect(() => {
    return () => {
      sharedGeos.solUp.dispose();
      sharedGeos.solDown.dispose();
      sharedGeos.ethUpper.dispose();
      sharedGeos.ethLower.dispose();
    };
  }, [sharedGeos]);

  const ensureRig = (id: CryptoAssetId): TokenRigRefs => {
    if (!rigMapRef.current[id]) {
      rigMapRef.current[id] = {
        sceneGroup: null,
        ambientGroup: null,
        selectionGroup: null,
        hoverGroup: null,
        dragGroup: null,
        momentumRing: null,
        shaderMats: [],
      };
    }
    return rigMapRef.current[id];
  };

  useEffect(() => {
    if (document.documentElement.classList.contains('prowlx-cursor-ready')) {
      document.body.style.cursor = '';
      return;
    }
    document.body.style.cursor = hoveredSymbol ? 'grab' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hoveredSymbol]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const elapsed = state.clock.getElapsedTime();
    const profile = getSceneViewportProfile(size.width, size.height, isSoftwareGl);
    const choreo = choreographyRef.current;

    const sharedEval: Omit<SceneEvalContext, 'scene'> = {
      selectedAsset,
      exchangeDirection,
      selectedCardId,
      cardFlipped,
      heroActionFocus: heroActionFocusRef.current,
      pointer: pointerRef.current,
      profile,
      zones: protectedZonesRef.current,
      elapsed,
      scrollProgress: scrollProgressRef.current,
      marketMetrics: marketMetricsRef.current,
    };

    const isBlending =
      choreo.fromScene !== choreo.toScene && choreo.transitionProgress > 0.0005;
    const blendT = isBlending ? choreo.transitionProgress : 0;
    const marketsWeight =
      (choreo.fromScene === 'markets' ? 1 - blendT : 0) +
      (choreo.toScene === 'markets' ? blendT : 0);

    for (const id of ALL_TOKEN_IDS) {
      const rig = rigMapRef.current[id];
      if (!rig?.sceneGroup) continue;

      const poseA = resolveTokenScenePose(
        id,
        { ...sharedEval, scene: choreo.fromScene },
        camera
      );
      const def = CRYPTO_VISUAL_ASSETS[id];
      const phase = getAssetPhase(id);
      const interaction = getAssetInteractionState('token', id);
      const isSelected = def.commerciallyAvailable && id === selectedAsset;

      const rawTargetPose = isBlending
        ? blendTransformPoses(
            poseA,
            resolveTokenScenePose(
              id,
              { ...sharedEval, scene: choreo.toScene },
              camera
            ),
            choreo.transitionProgress
          )
        : poseA;
      const targetPose =
        isBlending && choreo.transitionOwner === 'route'
          ? applyRouteTransitionArc(
              rawTargetPose,
              choreo.transitionProgress,
              isSelected,
              profile.isCompact
            )
          : rawTargetPose;

      const isHovered =
        hoveredAssetRef.current?.kind === 'token' &&
        hoveredAssetRef.current.id === id;
      const isDragged =
        draggedAssetRef.current?.kind === 'token' &&
        draggedAssetRef.current.id === id;

      const hoverDamp =
        def.representation === 'sol-bars'
          ? 13.5
          : def.representation === 'eth-crystal'
            ? 12.5
            : 9.5;
      const hoverTarget = isHovered && !isDragged ? 1 : 0;
      interaction.hoverAmount = THREE.MathUtils.damp(
        interaction.hoverAmount,
        hoverTarget,
        hoverDamp,
        delta
      );

      const tapPulse = THREE.MathUtils.damp(
        tapPulseMapRef.current[id] ?? 0,
        0,
        7.5,
        delta
      );
      tapPulseMapRef.current[id] = tapPulse > 0.002 ? tapPulse : 0;

      // Update custom material shader uniforms cleanly in lockstep with hover/selection
      const activeShaderLevel = Math.min(
        1,
        interaction.hoverAmount + (isDragged ? 0.65 : 0) + tapPulse * 0.5
      );
      for (const mat of rig.shaderMats) {
        updateShaderUniforms(mat, elapsed + phase, activeShaderLevel, isSelected);
      }

      if (!interaction.isDragging) {
        const decay = Math.exp(-5.4 * delta);
        if (
          Math.abs(interaction.velRotX) > 0.0001 ||
          Math.abs(interaction.velRotY) > 0.0001
        ) {
          interaction.dragRotY += interaction.velRotY;
          interaction.dragRotX = THREE.MathUtils.clamp(
            interaction.dragRotX + interaction.velRotX,
            -0.78,
            0.78
          );
          interaction.velRotX *= decay;
          interaction.velRotY *= decay;
        }
        if (targetPose.inspectionWeight < 0.15) {
          interaction.dragRotX = THREE.MathUtils.damp(
            interaction.dragRotX,
            0,
            4.2,
            delta
          );
          interaction.dragRotY = THREE.MathUtils.damp(
            interaction.dragRotY,
            0,
            4.2,
            delta
          );
        }
      }

      // Layer 1: Scene-controlled base transform
      const sg = rig.sceneGroup;
      if (!rigInitializedRef.current[id]) {
        rigInitializedRef.current[id] = true;
        sg.position.set(targetPose.x, targetPose.y, targetPose.z);
        sg.rotation.set(targetPose.rx, targetPose.ry, targetPose.rz);
        sg.scale.setScalar(targetPose.scale);
        sg.visible = targetPose.visible;
      } else {
        const sceneLambda =
          choreo.transitionOwner === 'route' && isBlending
            ? 10.2
            : isBlending
              ? 12.5
              : 8.0;
        sg.position.x = THREE.MathUtils.damp(sg.position.x, targetPose.x, sceneLambda, delta);
        sg.position.y = THREE.MathUtils.damp(sg.position.y, targetPose.y, sceneLambda, delta);
        sg.position.z = THREE.MathUtils.damp(sg.position.z, targetPose.z, sceneLambda, delta);
        sg.rotation.x = THREE.MathUtils.damp(sg.rotation.x, targetPose.rx, sceneLambda, delta);
        sg.rotation.y = THREE.MathUtils.damp(sg.rotation.y, targetPose.ry, sceneLambda, delta);
        sg.rotation.z = THREE.MathUtils.damp(sg.rotation.z, targetPose.rz, sceneLambda, delta);
        const nextScale = THREE.MathUtils.damp(sg.scale.x, targetPose.scale, sceneLambda, delta);
        sg.scale.setScalar(nextScale);
        sg.visible = targetPose.visible || nextScale > 0.075;
      }

      // Layer 2: Ambient organic motion
      if (rig.ambientGroup) {
        const ag = rig.ambientGroup;
        const dragAtten = isDragged ? 0.15 : 1 - interaction.hoverAmount * 0.55;
        const ambW = targetPose.ambientWeight * dragAtten;
        const swayAmp = def.interaction.idleSwayAmplitude * 0.85;
        const speedMul = 0.82 + (phase % 1.0) * 0.34;
        ag.position.y = Math.cos(elapsed * (0.65 * speedMul) + phase) * 0.08 * ambW;
        ag.position.x = Math.sin(elapsed * (0.48 * speedMul) + phase * 1.4) * 0.045 * ambW;
        ag.rotation.y = Math.sin(elapsed * (0.52 * speedMul) + phase) * swayAmp * ambW;
        ag.rotation.x = Math.cos(elapsed * (0.41 * speedMul) + phase * 0.7) * 0.11 * ambW;
      }

      // Layer 3: Selection emphasis
      if (rig.selectionGroup) {
        const selG = rig.selectionGroup;
        const selW = isSelected ? targetPose.inspectionWeight : 0;
        const targetSelScale = 1 + 0.035 * selW;
        const s = THREE.MathUtils.damp(selG.scale.x, targetSelScale, 8, delta);
        selG.scale.setScalar(s);
        selG.position.z = THREE.MathUtils.damp(selG.position.z, 0.06 * selW, 8, delta);
      }

      // Layer 4: Representation-specific hover interaction + mobile tap-depth pulse
      if (rig.hoverGroup) {
        const hg = rig.hoverGroup;
        const h = interaction.hoverAmount;
        const scaleBoost =
          def.representation === 'eth-crystal'
            ? 0.11
            : def.representation === 'sol-bars'
              ? 0.1
              : 0.095;
        const liftY = def.representation === 'eth-crystal' ? 0.1 : 0.025;
        const yawAmp =
          def.representation === 'eth-crystal'
            ? 0.36
            : def.representation === 'sol-bars'
              ? 0.3
              : 0.24;
        const pitchAmp =
          def.representation === 'sol-bars'
            ? 0.24
            : def.representation === 'eth-crystal'
              ? 0.21
              : 0.16;

        const hScale = THREE.MathUtils.damp(
          hg.scale.x,
          1 + scaleBoost * h + 0.055 * tapPulse,
          hoverDamp,
          delta
        );
        hg.scale.setScalar(hScale);
        hg.position.z = THREE.MathUtils.damp(
          hg.position.z,
          0.24 * h + 0.18 * tapPulse,
          hoverDamp,
          delta
        );
        hg.position.y = THREE.MathUtils.damp(hg.position.y, liftY * h, hoverDamp, delta);
        hg.rotation.y = THREE.MathUtils.damp(
          hg.rotation.y,
          pointerRef.current.x * yawAmp * h,
          hoverDamp,
          delta
        );
        hg.rotation.x = THREE.MathUtils.damp(
          hg.rotation.x,
          -pointerRef.current.y * pitchAmp * h,
          hoverDamp,
          delta
        );
      }

      // Layer 4b: Dynamic 3-bar separation for SOL layered sculpture
      if (def.representation === 'sol-bars') {
        const split = Math.min(
          1,
          interaction.hoverAmount +
            tapPulse * 0.7 +
            (isDragged ? 0.85 : isSelected && targetPose.inspectionWeight > 0.35 ? 0.25 : 0)
        );
        if (solBarsRef.current.top) {
          solBarsRef.current.top.position.z = THREE.MathUtils.damp(
            solBarsRef.current.top.position.z,
            0.075 + split * 0.052,
            13,
            delta
          );
          solBarsRef.current.top.position.x = THREE.MathUtils.damp(
            solBarsRef.current.top.position.x,
            pointerRef.current.x * 0.028 * interaction.hoverAmount,
            13,
            delta
          );
        }
        if (solBarsRef.current.mid) {
          solBarsRef.current.mid.position.z = THREE.MathUtils.damp(
            solBarsRef.current.mid.position.z,
            0.075 + split * 0.022,
            13,
            delta
          );
        }
        if (solBarsRef.current.bot) {
          solBarsRef.current.bot.position.z = THREE.MathUtils.damp(
            solBarsRef.current.bot.position.z,
            0.075 - split * 0.012,
            13,
            delta
          );
          solBarsRef.current.bot.position.x = THREE.MathUtils.damp(
            solBarsRef.current.bot.position.x,
            -pointerRef.current.x * 0.024 * interaction.hoverAmount,
            13,
            delta
          );
        }
      }

      // Layer 5: User drag / inspection rotation
      if (rig.dragGroup) {
        const dg = rig.dragGroup;
        const dragApplyWeight = isDragged
          ? 1
          : THREE.MathUtils.clamp(
              targetPose.inspectionWeight +
                (Math.abs(interaction.dragRotY) > 0.01 ? 0.15 : 0),
              0,
              1
            );
        dg.rotation.y = THREE.MathUtils.damp(
          dg.rotation.y,
          interaction.dragRotY * dragApplyWeight + tapPulse * 0.14,
          12,
          delta
        );
        dg.rotation.x = THREE.MathUtils.damp(
          dg.rotation.x,
          interaction.dragRotX * dragApplyWeight,
          12,
          delta
        );
      }

      // Layer 6: Separate non-recoloring contextual 24h momentum ring strictly for 'markets' scene
      if (rig.momentumRing) {
        const ring = rig.momentumRing;
        const shouldShowRing = def.commerciallyAvailable && marketsWeight > 0.04;
        ring.visible = shouldShowRing;
        if (shouldShowRing) {
          const metric = marketMetricsRef.current[id as CryptoSymbol];
          const mat = ring.material as THREE.MeshBasicMaterial;
          const colorHex =
            metric?.momentum === 'up'
              ? '#34D399'
              : metric?.momentum === 'down'
                ? '#F59E0B'
                : '#8D899E';
          mat.color.set(colorHex);
          const focusBoost = isSelected ? 0.34 : isHovered ? 0.36 : 0.2;
          mat.opacity = focusBoost * marketsWeight;
          const cadence = metric?.activityCadence ?? 1.0;
          const breath =
            1 + Math.sin(elapsed * (1.25 * cadence) + phase) * 0.025;
          ring.scale.setScalar(breath);
        }
      }

      if (isSelected) {
        activeTokenPosRef.current.copy(sg.position);
      }
    }
  });

  const handlePointerDown = (e: ThreeEvent<PointerEvent>, symbol: VisualTokenSymbol) => {
    e.stopPropagation();
    const def = CRYPTO_VISUAL_ASSETS[symbol];
    if (def.commerciallyAvailable && def.interaction.selectable) {
      onSelectAsset(symbol as CryptoSymbol);
    }
    if (e.nativeEvent.pointerType === 'touch') {
      tapPulseMapRef.current[symbol] = 1;
    } else if (def.interaction.draggable) {
      onStartDirectDrag(symbol, e.nativeEvent.clientX, e.nativeEvent.clientY);
    }
  };

  return (
    <group>
      {ALL_TOKEN_IDS.map((symbol) => {
        const rig = ensureRig(symbol);
        const isSol = CRYPTO_VISUAL_ASSETS[symbol].representation === 'sol-bars';
        return (
          <group
            key={symbol}
            ref={(el) => {
              rig.sceneGroup = el;
            }}
            onPointerDown={(e) => handlePointerDown(e, symbol)}
            onPointerOver={(e) => {
              e.stopPropagation();
              if (e.nativeEvent.pointerType !== 'touch') {
                setHoveredSymbol(symbol);
                onHoverAsset(symbol, true);
              }
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              setHoveredSymbol((prev) => (prev === symbol ? null : prev));
              onHoverAsset(symbol, false);
            }}
          >
            <group
              ref={(el) => {
                rig.ambientGroup = el;
              }}
            >
              <group
                ref={(el) => {
                  rig.selectionGroup = el;
                }}
              >
                <group
                  ref={(el) => {
                    rig.hoverGroup = el;
                  }}
                >
                  <group
                    ref={(el) => {
                      rig.dragGroup = el;
                    }}
                  >
                    <SingleTokenSculpture
                      symbol={symbol}
                      selected={symbol === selectedAsset}
                      hovered={hoveredSymbol === symbol}
                      exchangeDirection={exchangeDirection}
                      tierConfig={tierConfig}
                      maxAnisotropy={maxAnisotropy}
                      sharedGeos={sharedGeos}
                      registerShaderMats={(mats) => {
                        rig.shaderMats = mats;
                      }}
                      solTopRef={
                        isSol
                          ? (el) => {
                              solBarsRef.current.top = el;
                            }
                          : undefined
                      }
                      solMidRef={
                        isSol
                          ? (el) => {
                              solBarsRef.current.mid = el;
                            }
                          : undefined
                      }
                      solBotRef={
                        isSol
                          ? (el) => {
                              solBarsRef.current.bot = el;
                            }
                          : undefined
                      }
                    />
                    {CRYPTO_VISUAL_ASSETS[symbol].commerciallyAvailable && (
                      <mesh
                        ref={(el) => {
                          rig.momentumRing = el;
                        }}
                        visible={false}
                        position={[0, 0, -0.22]}
                      >
                        <ringGeometry
                          args={[
                            CRYPTO_VISUAL_ASSETS[symbol].geometry.radius * 1.18,
                            CRYPTO_VISUAL_ASSETS[symbol].geometry.radius * 1.24,
                            48,
                          ]}
                        />
                        <meshBasicMaterial
                          color="#8D899E"
                          transparent
                          opacity={0.22}
                          depthWrite={false}
                          side={THREE.DoubleSide}
                        />
                      </mesh>
                    )}
                  </group>
                </group>
              </group>
            </group>
          </group>
        );
      })}
    </group>
  );
};
