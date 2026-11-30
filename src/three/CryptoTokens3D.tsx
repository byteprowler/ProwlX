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
import { createAuthenticCoinFaceTexture } from '@/src/three/proceduralTextures';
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
import { CryptoSymbol, ExchangeDirection } from '@/src/types';

interface TokenRigRefs {
  sceneGroup: THREE.Group | null;
  ambientGroup: THREE.Group | null;
  selectionGroup: THREE.Group | null;
  hoverGroup: THREE.Group | null;
  dragGroup: THREE.Group | null;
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
}

function createSolanaBarGeometry(tiltSign: 1 | -1): THREE.ExtrudeGeometry {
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
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createEthereumHalfGeometry(isUpper: boolean): THREE.ExtrudeGeometry {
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
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.08);
  return geo;
}

const SingleTokenSculpture: React.FC<{
  symbol: VisualTokenSymbol;
  selected: boolean;
  hovered: boolean;
  exchangeDirection: ExchangeDirection;
  isSoftwareGl: boolean;
  solTopRef?: React.Ref<THREE.Mesh>;
  solMidRef?: React.Ref<THREE.Mesh>;
  solBotRef?: React.Ref<THREE.Mesh>;
}> = ({
  symbol,
  selected,
  hovered,
  exchangeDirection,
  isSoftwareGl,
  solTopRef,
  solMidRef,
  solBotRef,
}) => {
  const def = CRYPTO_VISUAL_ASSETS[symbol];
  const faceTex = useMemo(() => createAuthenticCoinFaceTexture(symbol), [symbol]);

  const customGeos = useMemo(() => {
    return {
      solUp: createSolanaBarGeometry(1),
      solDown: createSolanaBarGeometry(-1),
      ethUpper: createEthereumHalfGeometry(true),
      ethLower: createEthereumHalfGeometry(false),
    };
  }, []);

  useEffect(() => {
    return () => {
      faceTex.dispose();
      Object.values(customGeos).forEach((g) => g.dispose());
    };
  }, [faceTex, customGeos]);

  const segs = isSoftwareGl ? 32 : 56;
  const hoverLift =
    hovered && def.representation === 'eth-crystal'
      ? 0.16
      : hovered && def.representation === 'sol-bars'
        ? 0.14
        : hovered
          ? 0.1
          : 0;
  const activeEmissive =
    (selected ? (exchangeDirection === 'buy' ? 0.22 : 0.12) : 0.04) + hoverLift;
  const envBoost =
    def.representation === 'eth-crystal'
      ? 0.55
      : def.representation === 'sol-bars'
        ? 0.45
        : 0.35;
  const envIntensity = def.material.envMapIntensity + (hovered ? envBoost : 0);
  const r = def.geometry.radius;
  const thick = def.geometry.thickness;
  const rimTube = def.geometry.rimTube;

  if (def.representation === 'eth-crystal') {
    return (
      <group>
        <mesh geometry={customGeos.ethUpper} position={[0, hovered ? 0.125 : 0.1, 0]}>
          <meshPhysicalMaterial
            color="#B8BDCB"
            metalness={0.82}
            roughness={hovered ? 0.1 : 0.14}
            clearcoat={1.0}
            envMapIntensity={envIntensity}
            emissive={def.material.accentColor}
            emissiveIntensity={activeEmissive * 0.95}
          />
        </mesh>
        <mesh geometry={customGeos.ethLower} position={[0, hovered ? -0.06 : -0.04, 0]}>
          <meshPhysicalMaterial
            color="#4B505E"
            metalness={0.84}
            roughness={hovered ? 0.14 : 0.18}
            clearcoat={0.95}
            envMapIntensity={envIntensity}
            emissive={def.material.accentColor}
            emissiveIntensity={activeEmissive * 0.7}
          />
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[0.66, 0.035, 0.15]} />
          <meshStandardMaterial color="#E8E8F0" metalness={0.95} roughness={0.14} />
        </mesh>
      </group>
    );
  }

  if (def.representation === 'sol-bars') {
    return (
      <group>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[r, r, 0.09, segs]} />
          <meshPhysicalMaterial
            color="#15151C"
            metalness={0.8}
            roughness={0.26}
            clearcoat={0.65}
            envMapIntensity={envIntensity}
          />
        </mesh>
        <mesh>
          <torusGeometry args={[r, 0.04, 16, segs]} />
          <meshStandardMaterial color="#2D2C3D" metalness={0.9} roughness={0.22} />
        </mesh>
        <mesh ref={solTopRef} geometry={customGeos.solUp} position={[0, 0.34, 0.075]}>
          <meshPhysicalMaterial
            map={faceTex}
            color="#00FFA3"
            metalness={0.55}
            roughness={0.14}
            clearcoat={1}
            iridescence={0.85}
            emissive="#03E1FF"
            emissiveIntensity={activeEmissive * 0.65}
          />
        </mesh>
        <mesh ref={solMidRef} geometry={customGeos.solDown} position={[0, 0, 0.075]}>
          <meshPhysicalMaterial
            map={faceTex}
            color="#03E1FF"
            metalness={0.55}
            roughness={0.14}
            clearcoat={1}
            iridescence={0.85}
            emissive="#03E1FF"
            emissiveIntensity={activeEmissive * 0.65}
          />
        </mesh>
        <mesh ref={solBotRef} geometry={customGeos.solUp} position={[0, -0.34, 0.075]}>
          <meshPhysicalMaterial
            map={faceTex}
            color="#DC1FFF"
            metalness={0.55}
            roughness={0.14}
            clearcoat={1}
            iridescence={0.85}
            emissive="#9945FF"
            emissiveIntensity={activeEmissive * 0.75}
          />
        </mesh>
      </group>
    );
  }

  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[r, r, thick, segs]} />
        <meshPhysicalMaterial
          color={def.material.rimColor}
          metalness={0.92}
          roughness={0.2}
          clearcoat={0.75}
          envMapIntensity={envIntensity}
        />
      </mesh>
      <mesh>
        <torusGeometry args={[r, rimTube, 16, segs]} />
        <meshStandardMaterial
          color={def.material.rimColor}
          metalness={0.9}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[0, 0, thick * 0.54]}>
        <circleGeometry args={[r * 0.935, segs]} />
        <meshPhysicalMaterial
          map={faceTex}
          metalness={def.material.metalness}
          roughness={hovered ? Math.max(0.1, def.material.roughness * 0.8) : def.material.roughness}
          clearcoat={def.material.clearcoat}
          envMapIntensity={envIntensity}
          emissive={def.material.accentColor}
          emissiveIntensity={activeEmissive}
        />
      </mesh>
      <mesh position={[0, 0, -thick * 0.54]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[r * 0.935, segs]} />
        <meshPhysicalMaterial
          map={faceTex}
          metalness={def.material.metalness}
          roughness={def.material.roughness}
          clearcoat={def.material.clearcoat}
          envMapIntensity={envIntensity}
        />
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
}) => {
  const { camera, size } = useThree();
  // Keyed strictly by stable CryptoAssetId, never by array index
  const rigMapRef = useRef<Record<string, TokenRigRefs>>({});
  const rigInitializedRef = useRef<Record<string, boolean>>({});
  const tapPulseMapRef = useRef<Record<string, number>>({});
  const solBarsRef = useRef<{
    top: THREE.Mesh | null;
    mid: THREE.Mesh | null;
    bot: THREE.Mesh | null;
  }>({ top: null, mid: null, bot: null });
  const [hoveredSymbol, setHoveredSymbol] = useState<VisualTokenSymbol | null>(null);

  const ensureRig = (id: CryptoAssetId): TokenRigRefs => {
    if (!rigMapRef.current[id]) {
      rigMapRef.current[id] = {
        sceneGroup: null,
        ambientGroup: null,
        selectionGroup: null,
        hoverGroup: null,
        dragGroup: null,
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
    };

    const isBlending =
      choreo.fromScene !== choreo.toScene && choreo.transitionProgress > 0.0005;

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

      // Differentiated hover responsiveness & motion personality by sculpture archetype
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

      // Mobile touch tap-depth pulse decay
      const tapPulse = THREE.MathUtils.damp(
        tapPulseMapRef.current[id] ?? 0,
        0,
        7.5,
        delta
      );
      tapPulseMapRef.current[id] = tapPulse > 0.002 ? tapPulse : 0;

      // Update angular inertia / settle back cleanly in non-inspection scenes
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
        // In non-showcase scenes (Hero / Footer / Contact), gently return temporary drag tilt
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

      // Layer 1: Scene-controlled base transform (snap initial frame-0 deep-link pose, then smoothly damp)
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

      // Layer 2: Ambient organic motion (distinct per-asset phase, bounded to prevent edge-on stalls)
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
                      isSoftwareGl={isSoftwareGl}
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
