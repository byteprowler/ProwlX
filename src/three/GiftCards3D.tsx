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
  getCachedCardFinishMaps,
  getCachedGiftCardTextureSet,
} from '@/src/three/proceduralTextures';
import {
  getQualityTierConfig,
  QualityTierConfig,
  RenderingQualityTier,
} from '@/src/three/qualityTiers';
import { updateShaderUniforms } from '@/src/three/shaders/materialShaders';
import { SceneViewportProfile } from '@/src/three/responsiveScene';
import {
  applyRouteTransitionArc,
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
  backMesh: THREE.Mesh | null;
  frontMat: THREE.Material | null;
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
  viewportProfileRef: React.MutableRefObject<SceneViewportProfile>;
  elapsedRef: React.MutableRefObject<number>;
  secondaryUpdateStride: 1 | 2;
  pausedForDrawer?: boolean;
  qualityTier: RenderingQualityTier;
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
  tierConfig: QualityTierConfig;
  maxAnisotropy: number;
  registerFrontMat: (mat: THREE.Material | null) => void;
  backMeshRef?: React.Ref<THREE.Mesh>;
}> = ({
  product,
  visualDef,
  slabGeo,
  faceGeo,
  hovered,
  tierConfig,
  maxAnisotropy,
  registerFrontMat,
  backMeshRef,
}) => {
  const { frontMap, backMap } = useMemo(
    () => getCachedGiftCardTextureSet(product, tierConfig, maxAnisotropy),
    [product, tierConfig, maxAnisotropy]
  );
  const finishMaps = useMemo(
    () => getCachedCardFinishMaps(visualDef.material.surfaceFinish, tierConfig, maxAnisotropy),
    [visualDef.material.surfaceFinish, tierConfig, maxAnisotropy]
  );

  const { material, geometry } = visualDef;
  const faceOffset = geometry.depth * 0.5 + geometry.bevelThickness + 0.002;
  const hoverSpecDelta =
    material.surfaceFinish === 'high-gloss' || material.surfaceFinish === 'gloss-pearl'
      ? 0.09
      : material.surfaceFinish === 'pearl-satin'
        ? 0.07
        : 0.05;

  const mats = useMemo(() => {
    const rimMat = tierConfig.enableBackClearcoat
      ? new THREE.MeshPhysicalMaterial({
          color: material.rimColor,
          metalness: 0.42,
          roughness: 0.34,
          clearcoat: 0.24,
          clearcoatRoughness: 0.28,
          envMapIntensity: material.envMapIntensity + 0.08,
        })
      : new THREE.MeshStandardMaterial({
          color: material.rimColor,
          metalness: 0.44,
          roughness: 0.32,
          envMapIntensity: material.envMapIntensity + 0.08,
        });

    const isPearl =
      material.surfaceFinish === 'pearl-satin' || material.surfaceFinish === 'gloss-pearl';

    const frontMat = new THREE.MeshPhysicalMaterial({
      map: frontMap,
      bumpMap: tierConfig.enableNormalMaps ? finishMaps.bumpMap : null,
      bumpScale: isPearl ? 0.003 : 0.0045,
      roughnessMap: tierConfig.enableRoughnessMaps ? finishMaps.roughnessMap : null,
      metalness: material.metalness,
      roughness: material.roughness,
      clearcoat: material.clearcoat,
      clearcoatRoughness: material.clearcoatRoughness,
      sheen: 0,
      envMapIntensity: material.envMapIntensity,
    });

    const backMat = tierConfig.enableBackClearcoat
      ? new THREE.MeshPhysicalMaterial({
          map: backMap,
          bumpMap: tierConfig.enableNormalMaps ? finishMaps.bumpMap : null,
          bumpScale: 0.0035,
          roughnessMap: tierConfig.enableRoughnessMaps ? finishMaps.backRoughnessMap : null,
          metalness: 0.04,
          roughness: 0.74,
          clearcoat: 0.1,
          clearcoatRoughness: 0.42,
          envMapIntensity: 0.3,
        })
      : new THREE.MeshStandardMaterial({
          map: backMap,
          bumpMap: tierConfig.enableNormalMaps ? finishMaps.bumpMap : null,
          bumpScale: 0.0035,
          roughnessMap: tierConfig.enableRoughnessMaps ? finishMaps.backRoughnessMap : null,
          metalness: 0.04,
          roughness: 0.74,
          envMapIntensity: 0.3,
        });

    return { rimMat, frontMat, backMat };
  }, [material, frontMap, backMap, finishMaps, tierConfig]);

  useEffect(() => {
    registerFrontMat(mats.frontMat);
    return () => {
      registerFrontMat(null);
      mats.rimMat.dispose();
      mats.frontMat.dispose();
      mats.backMat.dispose();
    };
  }, [mats, registerFrontMat]);

  useEffect(() => {
    const envBoost = material.envMapIntensity + (hovered ? hoverSpecDelta : 0);
    mats.rimMat.envMapIntensity = envBoost + 0.08;
    mats.frontMat.envMapIntensity = envBoost;
    mats.frontMat.clearcoatRoughness = hovered
      ? Math.max(0.18, material.clearcoatRoughness * 0.85)
      : material.clearcoatRoughness;
    mats.backMat.envMapIntensity = hovered ? 0.38 : 0.3;
  }, [mats, hovered, material, hoverSpecDelta]);

  return (
    <group>
      <mesh geometry={slabGeo} material={mats.rimMat} />
      <mesh geometry={faceGeo} position={[0, 0, faceOffset]} material={mats.frontMat} />
      <mesh
        ref={backMeshRef}
        geometry={faceGeo}
        position={[0, 0, -faceOffset]}
        rotation={[0, Math.PI, 0]}
        material={mats.backMat}
      />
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
  viewportProfileRef,
  elapsedRef,
  secondaryUpdateStride,
  pausedForDrawer = false,
  qualityTier,
}) => {
  const { camera, gl } = useThree();
  const cards = BUSINESS_CONFIG.giftCards;
  const rigMapRef = useRef<Record<string, CardRigRefs>>({});
  const rigInitializedRef = useRef<Record<string, boolean>>({});
  const tapPulseMapRef = useRef<Record<string, number>>({});
  const frameTickRef = useRef(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const tierConfig = useMemo(() => getQualityTierConfig(qualityTier), [qualityTier]);
  const maxAnisotropy = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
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
        tierConfig.bevelSegments
      ),
      faceGeo: createCardFacePlane(
        defaultGeom.width - 0.04,
        defaultGeom.height - 0.04,
        defaultGeom.cornerRadius * 0.85
      ),
    };
  }, [defaultGeom, tierConfig.bevelSegments]);

  useEffect(() => {
    return () => {
      slabGeo.dispose();
      faceGeo.dispose();
    };
  }, [slabGeo, faceGeo]);

  // Reusable mutable context object — zero per-frame object spread allocations
  const evalCtxRef = useRef<SceneEvalContext>({
    scene: 'hero',
    selectedAsset,
    exchangeDirection,
    selectedCardId,
    cardFlipped,
    heroActionFocus: null,
    pointer: { x: 0, y: 0 },
    profile: viewportProfileRef.current,
    zones: protectedZonesRef.current,
    elapsed: 0,
    scrollProgress: 0,
  });

  useEffect(() => {
    if (document.documentElement.classList.contains('prowlx-cursor-ready')) {
      document.body.style.cursor = '';
      return;
    }
    document.body.style.cursor = hoveredId ? 'grab' : '';
    return () => {
      document.body.style.cursor = '';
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
        backMesh: null,
        frontMat: null,
      };
    }
    return rigMapRef.current[id];
  };

  useFrame((_, rawDelta) => {
    if (pausedForDrawer) return;
    const delta = Math.min(rawDelta, 0.05);
    const elapsed = elapsedRef.current;
    const profile = viewportProfileRef.current;
    const choreo = choreographyRef.current;
    frameTickRef.current++;

    const evalCtx = evalCtxRef.current;
    evalCtx.selectedAsset = selectedAsset;
    evalCtx.exchangeDirection = exchangeDirection;
    evalCtx.selectedCardId = selectedCardId;
    evalCtx.cardFlipped = cardFlipped;
    evalCtx.heroActionFocus = heroActionFocusRef.current;
    evalCtx.pointer = pointerRef.current;
    evalCtx.profile = profile;
    evalCtx.zones = protectedZonesRef.current;
    evalCtx.elapsed = elapsed;
    evalCtx.scrollProgress = scrollProgressRef.current;

    const isBlending =
      choreo.fromScene !== choreo.toScene && choreo.transitionProgress > 0.0005;

    for (let idx = 0; idx < cards.length; idx++) {
      const card = cards[idx];
      const rig = rigMapRef.current[card.id];
      const sg = rig?.sceneGroup;
      if (!rig || !sg) continue;

      evalCtx.scene = choreo.fromScene;
      const poseA = resolveCardScenePose(card.id, evalCtx, camera);
      const interaction = getAssetInteractionState('card', card.id);
      const isSelected = card.id === selectedCardId;

      // Fast cull offstage cards completely on crypto-only pages & sections
      if (
        !isSelected &&
        !isBlending &&
        !poseA.visible &&
        !sg.visible &&
        interaction.hoverAmount < 0.002 &&
        rigInitializedRef.current[card.id]
      ) {
        continue;
      }

      const visualDef =
        GIFT_CARD_VISUAL_ASSETS[card.id] ?? GIFT_CARD_VISUAL_ASSETS.apple;
      const phase = getAssetPhase(card.id);

      let rawTargetPose = poseA;
      if (isBlending) {
        evalCtx.scene = choreo.toScene;
        const poseB = resolveCardScenePose(card.id, evalCtx, camera);
        rawTargetPose = blendTransformPoses(poseA, poseB, choreo.transitionProgress);
      }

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
        hoveredAssetRef.current?.kind === 'card' &&
        hoveredAssetRef.current.id === card.id;
      const isDragged =
        draggedAssetRef.current?.kind === 'card' &&
        draggedAssetRef.current.id === card.id;

      const hoverTarget = isHovered && !isDragged ? 1 : 0;
      if (hoverTarget > 0 || interaction.hoverAmount > 0.001) {
        interaction.hoverAmount = THREE.MathUtils.damp(
          interaction.hoverAmount,
          hoverTarget,
          10.5,
          delta
        );
      } else {
        interaction.hoverAmount = 0;
      }

      const prevPulse = tapPulseMapRef.current[card.id] ?? 0;
      const tapPulse =
        prevPulse > 0.002 ? THREE.MathUtils.damp(prevPulse, 0, 7.5, delta) : 0;
      tapPulseMapRef.current[card.id] = tapPulse > 0.002 ? tapPulse : 0;

      if (sg.visible && rig.frontMat?.userData?.shaderUniforms) {
        const activeShaderLevel = Math.min(
          1,
          interaction.hoverAmount + (isDragged ? 0.7 : 0) + tapPulse * 0.55
        );
        updateShaderUniforms(rig.frontMat, elapsed + phase, activeShaderLevel, isSelected);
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
            -0.65,
            0.65
          );
          interaction.velRotX *= decay;
          interaction.velRotY *= decay;
        }
        if (
          targetPose.inspectionWeight < 0.15 &&
          (Math.abs(interaction.dragRotX) > 0.001 || Math.abs(interaction.dragRotY) > 0.001)
        ) {
          interaction.dragRotX = THREE.MathUtils.damp(interaction.dragRotX, 0, 4.2, delta);
          interaction.dragRotY = THREE.MathUtils.damp(interaction.dragRotY, 0, 4.2, delta);
        }
      }

      // Layer 1: Scene-controlled base transformation
      if (!rigInitializedRef.current[card.id]) {
        rigInitializedRef.current[card.id] = true;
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

      if (!sg.visible) {
        continue;
      }

      const isPrimaryFocus =
        isSelected || isHovered || isDragged || targetPose.inspectionWeight >= 0.25;
      const shouldUpdateSecondary =
        isPrimaryFocus ||
        secondaryUpdateStride === 1 ||
        (frameTickRef.current + idx) % secondaryUpdateStride === 0;

      // Layer 2: Ambient organic float/sway
      if (rig.ambientGroup && shouldUpdateSecondary) {
        const ag = rig.ambientGroup;
        const dragAtten = isDragged ? 0.12 : 1 - interaction.hoverAmount * 0.65;
        const ambW = targetPose.ambientWeight * dragAtten;
        if (ambW > 0.001) {
          const speedMul = 0.8 + (phase % 1.0) * 0.35;
          ag.position.y = Math.sin(elapsed * (0.58 * speedMul) + phase) * 0.07 * ambW;
          ag.position.x = Math.cos(elapsed * (0.42 * speedMul) + phase) * 0.04 * ambW;
          ag.rotation.y =
            Math.sin(elapsed * (0.46 * speedMul) + phase) *
            visualDef.interaction.idleSwayAmplitude *
            ambW;
        } else {
          ag.position.set(0, 0, 0);
          ag.rotation.set(0, 0, 0);
        }
      }

      // Layer 3: Selection focus emphasis
      if (rig.selectionGroup) {
        const selG = rig.selectionGroup;
        const selW = isSelected ? targetPose.inspectionWeight : 0;
        const targetS = 1 + 0.03 * selW;
        if (Math.abs(selG.scale.x - targetS) > 0.0005) {
          const s = THREE.MathUtils.damp(selG.scale.x, targetS, 8, delta);
          selG.scale.setScalar(s);
        }
      }

      // Layer 4: Perspective-based Hover tilt, subtle elevation & depth pull + mobile tap pulse
      if (rig.hoverGroup) {
        const hg = rig.hoverGroup;
        const h = interaction.hoverAmount;
        if (
          h > 0.001 ||
          tapPulse > 0.001 ||
          Math.abs(hg.scale.x - 1) > 0.001 ||
          Math.abs(hg.position.z) > 0.001
        ) {
          const hScale = THREE.MathUtils.damp(
            hg.scale.x,
            1 + 0.075 * h + 0.045 * tapPulse,
            10.5,
            delta
          );
          hg.scale.setScalar(hScale);
          hg.position.y = THREE.MathUtils.damp(hg.position.y, 0.07 * h, 10.5, delta);
          hg.position.z = THREE.MathUtils.damp(
            hg.position.z,
            0.22 * h + 0.16 * tapPulse,
            10.5,
            delta
          );
          hg.rotation.y = THREE.MathUtils.damp(
            hg.rotation.y,
            pointerRef.current.x * 0.28 * h,
            10.5,
            delta
          );
          hg.rotation.x = THREE.MathUtils.damp(
            hg.rotation.x,
            -pointerRef.current.y * 0.18 * h,
            10.5,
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
                (Math.abs(interaction.dragRotY) > 0.01 ? 0.12 : 0),
              0,
              1
            );
        const targetY = interaction.dragRotY * dragApplyWeight + tapPulse * 0.12;
        const targetX = interaction.dragRotX * dragApplyWeight;
        if (
          Math.abs(dg.rotation.y - targetY) > 0.0005 ||
          Math.abs(dg.rotation.x - targetX) > 0.0005
        ) {
          dg.rotation.y = THREE.MathUtils.damp(dg.rotation.y, targetY, 12, delta);
          dg.rotation.x = THREE.MathUtils.damp(dg.rotation.x, targetX, 12, delta);
        }

        if (rig.backMesh) {
          const totalYaw =
            Math.abs(sg.rotation.y) +
            Math.abs(rig.ambientGroup?.rotation.y ?? 0) +
            Math.abs(rig.hoverGroup?.rotation.y ?? 0) +
            Math.abs(dg.rotation.y);
          const totalPitch =
            Math.abs(sg.rotation.x) +
            Math.abs(rig.hoverGroup?.rotation.x ?? 0) +
            Math.abs(dg.rotation.x);
          rig.backMesh.visible = cardFlipped || totalYaw > 1.18 || totalPitch > 1.18;
        }
      }
    }
  });

  const handleCardPointerDown = (e: ThreeEvent<PointerEvent>, id: GiftCardAssetId) => {
    e.stopPropagation();
    onSelectCard(id);
    if (e.nativeEvent.pointerType === 'touch') {
      tapPulseMapRef.current[id] = 1;
    } else {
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
                      tierConfig={tierConfig}
                      maxAnisotropy={maxAnisotropy}
                      registerFrontMat={(mat) => {
                        rig.frontMat = mat;
                      }}
                      backMeshRef={(el) => {
                        rig.backMesh = el;
                      }}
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
