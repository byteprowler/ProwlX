import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { BUSINESS_CONFIG } from '@/src/config/business';
import {
  HeroActionFocus,
  NdcZoneRect,
} from '@/src/context/ExperienceContext';
import {
  GIFT_CARD_VISUAL_ASSETS,
  GiftCardVisualAssetDefinition,
} from '@/src/three/assetRegistry';
import {
  createGiftCardBackTexture,
  createGiftCardFrontTexture,
} from '@/src/three/proceduralTextures';
import { getSceneViewportProfile } from '@/src/three/responsiveScene';
import {
  blendTransformPoses,
  getAssetPhase,
  resolveCardScenePose,
} from '@/src/three/director/sceneDefinitions';
import {
  AssetIdentifier,
  AssetInteractionState,
  AssetKind,
  GiftCardAssetId,
  SceneEvalContext,
  ScrollChoreographyState,
} from '@/src/three/director/types';
import { CryptoSymbol, ExchangeDirection, GiftCardProduct } from '@/src/types';

interface CardRigRefs {
  sceneGroup: THREE.Group | null;
  ambientGroup: THREE.Group | null;
  selectionGroup: THREE.Group | null;
  hoverGroup: THREE.Group | null;
  dragGroup: THREE.Group | null;
}

interface GiftCards3DProps {
  choreographyRef: React.MutableRefObject<ScrollChoreographyState>;
  selectedAsset: CryptoSymbol;
  exchangeDirection: ExchangeDirection;
  selectedCardId: string;
  onSelectCard: (id: string) => void;
  cardFlipped: boolean;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  scrollProgressRef: React.MutableRefObject<number>;
  heroActionFocusRef: React.MutableRefObject<HeroActionFocus>;
  protectedZonesRef: React.MutableRefObject<Record<string, NdcZoneRect>>;
  getAssetInteractionState: (kind: AssetKind, id: string) => AssetInteractionState;
  hoveredAssetRef: React.MutableRefObject<AssetIdentifier | null>;
  draggedAssetRef: React.MutableRefObject<AssetIdentifier | null>;
  onStartDirectDrag: (id: GiftCardAssetId, clientX: number, clientY: number) => void;
  onHoverAsset: (id: GiftCardAssetId, hovered: boolean) => void;
  isSoftwareGl: boolean;
}

function createCardSlabGeometry(
  width: number,
  height: number,
  depth: number,
  radius: number,
  bevelThickness: number,
  bevelSize: number,
  bevelSegments: number
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;

  shape.moveTo(-hw + radius, -hh);
  shape.lineTo(hw - radius, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + radius);
  shape.lineTo(hw, hh - radius);
  shape.quadraticCurveTo(hw, hh, hw - radius, hh);
  shape.lineTo(-hw + radius, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - radius);
  shape.lineTo(-hw, -hh + radius);
  shape.quadraticCurveTo(-hw, -hh, -hw + radius, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments,
  });
  geo.center();
  return geo;
}

function createCardFacePlane(
  width: number,
  height: number,
  radius: number
): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;

  shape.moveTo(-hw + radius, -hh);
  shape.lineTo(hw - radius, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + radius);
  shape.lineTo(hw, hh - radius);
  shape.quadraticCurveTo(hw, hh, hw - radius, hh);
  shape.lineTo(-hw + radius, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - radius);
  shape.lineTo(-hw, -hh + radius);
  shape.quadraticCurveTo(-hw, -hh, -hw + radius, -hh);

  const geo = new THREE.ShapeGeometry(shape);
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uvs[i * 2] = (x + hw) / width;
    uvs[i * 2 + 1] = (y + hh) / height;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

const SinglePhysicalCard: React.FC<{
  product: GiftCardProduct;
  visualDef: GiftCardVisualAssetDefinition;
  slabGeo: THREE.ExtrudeGeometry;
  faceGeo: THREE.ShapeGeometry;
  hovered: boolean;
}> = ({ product, visualDef, slabGeo, faceGeo, hovered }) => {
  const { frontTex, backTex } = useMemo(() => {
    return {
      frontTex: createGiftCardFrontTexture(product),
      backTex: createGiftCardBackTexture(product),
    };
  }, [product]);

  useEffect(() => {
    return () => {
      frontTex.dispose();
      backTex.dispose();
    };
  }, [frontTex, backTex]);

  const { material, geometry } = visualDef;
  const faceOffset = geometry.depth * 0.5 + geometry.bevelThickness + 0.002;
  const envBoost = material.envMapIntensity + (hovered ? 0.35 : 0);

  return (
    <group>
      <mesh geometry={slabGeo}>
        <meshPhysicalMaterial
          color={material.rimColor}
          metalness={0.5}
          roughness={0.28}
          clearcoat={0.65}
          envMapIntensity={envBoost}
        />
      </mesh>

      <mesh geometry={faceGeo} position={[0, 0, faceOffset]}>
        <meshPhysicalMaterial
          map={frontTex}
          metalness={material.metalness}
          roughness={material.roughness}
          clearcoat={material.clearcoat}
          clearcoatRoughness={material.clearcoatRoughness}
          envMapIntensity={envBoost}
        />
      </mesh>

      <mesh
        geometry={faceGeo}
        position={[0, 0, -faceOffset]}
        rotation={[0, Math.PI, 0]}
      >
        <meshPhysicalMaterial
          map={backTex}
          metalness={0.08}
          roughness={0.42}
          clearcoat={0.35}
          envMapIntensity={hovered ? 1.15 : 0.85}
        />
      </mesh>
    </group>
  );
};

export const GiftCards3D: React.FC<GiftCards3DProps> = ({
  choreographyRef,
  selectedAsset,
  exchangeDirection,
  selectedCardId,
  onSelectCard,
  cardFlipped,
  pointerRef,
  scrollProgressRef,
  heroActionFocusRef,
  protectedZonesRef,
  getAssetInteractionState,
  hoveredAssetRef,
  draggedAssetRef,
  onStartDirectDrag,
  onHoverAsset,
  isSoftwareGl,
}) => {
  const { camera, size } = useThree();
  const cards = BUSINESS_CONFIG.giftCards;
  // Keyed strictly by stable GiftCardAssetId, never array index
  const rigMapRef = useRef<Record<string, CardRigRefs>>({});
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const defaultGeom = GIFT_CARD_VISUAL_ASSETS.apple.geometry;

  const { slabGeo, faceGeo } = useMemo(() => {
    return {
      slabGeo: createCardSlabGeometry(
        defaultGeom.width,
        defaultGeom.height,
        defaultGeom.depth,
        defaultGeom.cornerRadius,
        defaultGeom.bevelThickness,
        defaultGeom.bevelSize,
        defaultGeom.bevelSegments
      ),
      faceGeo: createCardFacePlane(
        defaultGeom.width - 0.04,
        defaultGeom.height - 0.04,
        defaultGeom.cornerRadius * 0.85
      ),
    };
  }, [defaultGeom]);

  useEffect(() => {
    return () => {
      slabGeo.dispose();
      faceGeo.dispose();
    };
  }, [slabGeo, faceGeo]);

  useEffect(() => {
    document.body.style.cursor = hoveredId ? 'grab' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoveredId]);

  const ensureRig = (id: GiftCardAssetId): CardRigRefs => {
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

    for (const card of cards) {
      const rig = rigMapRef.current[card.id];
      if (!rig?.sceneGroup) continue;

      const poseA = resolveCardScenePose(
        card.id,
        { ...sharedEval, scene: choreo.fromScene },
        camera
      );
      const targetPose = isBlending
        ? blendTransformPoses(
            poseA,
            resolveCardScenePose(
              card.id,
              { ...sharedEval, scene: choreo.toScene },
              camera
            ),
            choreo.transitionProgress
          )
        : poseA;

      const visualDef =
        GIFT_CARD_VISUAL_ASSETS[card.id] ?? GIFT_CARD_VISUAL_ASSETS.apple;
      const phase = getAssetPhase(card.id);
      const interaction = getAssetInteractionState('card', card.id);
      const isSelected = card.id === selectedCardId;
      const isHovered =
        hoveredAssetRef.current?.kind === 'card' &&
        hoveredAssetRef.current.id === card.id;
      const isDragged =
        draggedAssetRef.current?.kind === 'card' &&
        draggedAssetRef.current.id === card.id;

      const hoverTarget = isHovered && !isDragged ? 1 : 0;
      interaction.hoverAmount = THREE.MathUtils.damp(
        interaction.hoverAmount,
        hoverTarget,
        10,
        delta
      );

      // Angular inertia decay & scene-owned settle when not dragging
      if (!interaction.isDragging) {
        const decay = Math.exp(-5.4 * delta);
        if (
          Math.abs(interaction.velRotX) > 0.0001 ||
          Math.abs(interaction.velRotY) > 0.0001
        ) {
          interaction.dragRotY += interaction.velRotY;
          interaction.dragRotX = THREE.MathUtils.clamp(
            interaction.dragRotX + interaction.velRotX,
            -0.65,
            0.65
          );
          interaction.velRotX *= decay;
          interaction.velRotY *= decay;
        }
        // Outside Gift Card Showroom, gently restore temporary hero drag offset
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

      // Layer 1: Scene-controlled base transformation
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

      // Layer 2: Ambient organic float/sway
      if (rig.ambientGroup) {
        const ag = rig.ambientGroup;
        const dragAtten = isDragged ? 0.12 : 1 - interaction.hoverAmount * 0.65;
        const ambW = targetPose.ambientWeight * dragAtten;
        const speedMul = 0.8 + (phase % 1.0) * 0.35;
        ag.position.y = Math.sin(elapsed * (0.58 * speedMul) + phase) * 0.07 * ambW;
        ag.position.x = Math.cos(elapsed * (0.42 * speedMul) + phase) * 0.04 * ambW;
        ag.rotation.y =
          Math.sin(elapsed * (0.46 * speedMul) + phase) *
          visualDef.interaction.idleSwayAmplitude *
          ambW;
      }

      // Layer 3: Selection focus emphasis
      if (rig.selectionGroup) {
        const selG = rig.selectionGroup;
        const selW = isSelected ? targetPose.inspectionWeight : 0;
        const s = THREE.MathUtils.damp(selG.scale.x, 1 + 0.03 * selW, 8, delta);
        selG.scale.setScalar(s);
      }

      // Layer 4: Perspective-based Hover tilt & subtle depth pull
      if (rig.hoverGroup) {
        const hg = rig.hoverGroup;
        const h = interaction.hoverAmount;
        const hScale = THREE.MathUtils.damp(hg.scale.x, 1 + 0.075 * h, 10, delta);
        hg.scale.setScalar(hScale);
        hg.position.z = THREE.MathUtils.damp(hg.position.z, 0.22 * h, 10, delta);
        hg.rotation.y = THREE.MathUtils.damp(
          hg.rotation.y,
          pointerRef.current.x * 0.28 * h,
          10,
          delta
        );
        hg.rotation.x = THREE.MathUtils.damp(
          hg.rotation.x,
          -pointerRef.current.y * 0.18 * h,
          10,
          delta
        );
      }

      // Layer 5: User drag / inspection rotation (isolated cleanly to card ID)
      if (rig.dragGroup) {
        const dg = rig.dragGroup;
        const dragApplyWeight = isDragged
          ? 1
          : THREE.MathUtils.clamp(
              targetPose.inspectionWeight +
                (Math.abs(interaction.dragRotY) > 0.01 ? 0.12 : 0),
              0,
              1
            );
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
    }
  });

  const handleCardPointerDown = (e: ThreeEvent<PointerEvent>, id: GiftCardAssetId) => {
    e.stopPropagation();
    onSelectCard(id);
    if (e.nativeEvent.pointerType !== 'touch') {
      onStartDirectDrag(id, e.nativeEvent.clientX, e.nativeEvent.clientY);
    }
  };

  return (
    <group>
      {cards.map((card) => {
        const visualDef =
          GIFT_CARD_VISUAL_ASSETS[card.id] ?? GIFT_CARD_VISUAL_ASSETS.apple;
        const rig = ensureRig(card.id);
        return (
          <group
            key={card.id}
            ref={(el) => {
              rig.sceneGroup = el;
            }}
            onPointerDown={(e) => handleCardPointerDown(e, card.id)}
            onPointerOver={(e) => {
              e.stopPropagation();
              if (e.nativeEvent.pointerType !== 'touch') {
                setHoveredId(card.id);
                onHoverAsset(card.id, true);
              }
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              setHoveredId((prev) => (prev === card.id ? null : prev));
              onHoverAsset(card.id, false);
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
                    <SinglePhysicalCard
                      product={card}
                      visualDef={visualDef}
                      slabGeo={slabGeo}
                      faceGeo={faceGeo}
                      hovered={hoveredId === card.id}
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
