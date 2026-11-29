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
}> = ({ symbol, selected, hovered, exchangeDirection, isSoftwareGl }) => {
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
  const hoverLift = hovered ? 0.1 : 0;
  const activeEmissive =
    (selected ? (exchangeDirection === 'buy' ? 0.22 : 0.12) : 0.04) + hoverLift;
  const envIntensity = def.material.envMapIntensity + (hovered ? 0.35 : 0);
  const r = def.geometry.radius;
  const thick = def.geometry.thickness;
  const rimTube = def.geometry.rimTube;

  if (def.representation === 'eth-crystal') {
    return (
      <group>
        <mesh geometry={customGeos.ethUpper} position={[0, 0.1, 0]}>
          <meshPhysicalMaterial
            color="#B8BDCB"
            metalness={0.82}
            roughness={0.14}
            clearcoat={1.0}
            envMapIntensity={envIntensity}
            emissive={def.material.accentColor}
            emissiveIntensity={activeEmissive * 0.9}
          />
        </mesh>
        <mesh geometry={customGeos.ethLower} position={[0, -0.04, 0]}>
          <meshPhysicalMaterial
            color="#4B505E"
            metalness={0.84}
            roughness={0.18}
            clearcoat={0.95}
            envMapIntensity={envIntensity}
            emissive={def.material.accentColor}
            emissiveIntensity={activeEmissive * 0.65}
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
        <mesh geometry={customGeos.solUp} position={[0, 0.34, 0.075]}>
          <meshPhysicalMaterial
            map={faceTex}
            color="#00FFA3"
            metalness={0.55}
            roughness={0.14}
            clearcoat={1}
            iridescence={0.85}
            emissive="#03E1FF"
            emissiveIntensity={activeEmissive * 0.6}
          />
        </mesh>
        <mesh geometry={customGeos.solDown} position={[0, 0, 0.075]}>
          <meshPhysicalMaterial
            map={faceTex}
            color="#03E1FF"
            metalness={0.55}
            roughness={0.14}
            clearcoat={1}
            iridescence={0.85}
            emissive="#03E1FF"
            emissiveIntensity={activeEmissive * 0.6}
          />
        </mesh>
        <mesh geometry={customGeos.solUp} position={[0, -0.34, 0.075]}>
          <meshPhysicalMaterial
            map={faceTex}
            color="#DC1FFF"
            metalness={0.55}
            roughness={0.14}
            clearcoat={1}
            iridescence={0.85}
            emissive="#9945FF"
            emissiveIntensity={activeEmissive * 0.7}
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
          roughness={def.material.roughness}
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
    document.body.style.cursor = hoveredSymbol ? 'grab' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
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
      const targetPose = isBlending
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

      const def = CRYPTO_VISUAL_ASSETS[id];
      const phase = getAssetPhase(id);
      const interaction = getAssetInteractionState('token', id);
      const isSelected = def.commerciallyAvailable && id === selectedAsset;
      const isHovered =
        hoveredAssetRef.current?.kind === 'token' &&
        hoveredAssetRef.current.id === id;
      const isDragged =
        draggedAssetRef.current?.kind === 'token' &&
        draggedAssetRef.current.id === id;

      // Update per-asset hover scalar smoothly (priority yields if actively dragged)
      const hoverTarget = isHovered && !isDragged ? 1 : 0;
      interaction.hoverAmount = THREE.MathUtils.damp(
        interaction.hoverAmount,
        hoverTarget,
        10,
        delta
      );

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

      // Layer 1: Scene-controlled base transform
      const sceneLambda = isBlending ? 12.5 : 8.0;
      const sg = rig.sceneGroup;
      sg.position.x = THREE.MathUtils.damp(sg.position.x, targetPose.x, sceneLambda, delta);
      sg.position.y = THREE.MathUtils.damp(sg.position.y, targetPose.y, sceneLambda, delta);
      sg.position.z = THREE.MathUtils.damp(sg.position.z, targetPose.z, sceneLambda, delta);
      sg.rotation.x = THREE.MathUtils.damp(sg.rotation.x, targetPose.rx, sceneLambda, delta);
      sg.rotation.y = THREE.MathUtils.damp(sg.rotation.y, targetPose.ry, sceneLambda, delta);
      sg.rotation.z = THREE.MathUtils.damp(sg.rotation.z, targetPose.rz, sceneLambda, delta);
      const nextScale = THREE.MathUtils.damp(sg.scale.x, targetPose.scale, sceneLambda, delta);
      sg.scale.setScalar(nextScale);
      sg.visible = targetPose.visible || nextScale > 0.075;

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

      // Layer 4: Hover interaction (viewer-facing turn, lift, scale)
      if (rig.hoverGroup) {
        const hg = rig.hoverGroup;
        const h = interaction.hoverAmount;
        const hScale = THREE.MathUtils.damp(hg.scale.x, 1 + 0.1 * h, 10, delta);
        hg.scale.setScalar(hScale);
        hg.position.z = THREE.MathUtils.damp(hg.position.z, 0.24 * h, 10, delta);
        hg.rotation.y = THREE.MathUtils.damp(
          hg.rotation.y,
          pointerRef.current.x * 0.24 * h,
          10,
          delta
        );
        hg.rotation.x = THREE.MathUtils.damp(
          hg.rotation.x,
          -pointerRef.current.y * 0.16 * h,
          10,
          delta
        );
      }

      // Layer 5: User drag / inspection rotation
      if (rig.dragGroup) {
        const dg = rig.dragGroup;
        const dragApplyWeight = isDragged
          ? 1
          : THREE.MathUtils.clamp(targetPose.inspectionWeight + (Math.abs(interaction.dragRotY) > 0.01 ? 0.15 : 0), 0, 1);
        dg.rotation.y = THREE.MathUtils.damp(
          dg.rotation.y,
          interaction.dragRotY * dragApplyWeight,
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
    if (def.interaction.draggable && e.nativeEvent.pointerType !== 'touch') {
      onStartDirectDrag(symbol, e.nativeEvent.clientX, e.nativeEvent.clientY);
    }
  };

  return (
    <group>
      {ALL_TOKEN_IDS.map((symbol) => {
        const rig = ensureRig(symbol);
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
