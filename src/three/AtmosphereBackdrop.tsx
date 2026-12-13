import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { HeroActionFocus } from '@/src/context/ExperienceContext';
import { SceneViewportProfile } from '@/src/three/responsiveScene';
import { resolveSceneLighting } from '@/src/three/director/sceneDefinitions';
import { ScrollChoreographyState } from '@/src/three/director/types';
import { CryptoSymbol } from '@/src/types';
import { getQualityTierConfig, RenderingQualityTier } from '@/src/three/qualityTiers';

/**
 * Custom nocturnal obsidian studio PMREM scene that provides crisp key/rim highlights
 * against a true near-black shell — eliminating the blinding all-white walls of RoomEnvironment.
 */
function createNocturnalStudioScene(): THREE.Scene {
  const studio = new THREE.Scene();
  studio.background = new THREE.Color('#020206');

  const shellGeo = new THREE.BoxGeometry(24, 16, 24);
  const shellMat = new THREE.MeshBasicMaterial({
    color: '#04030A',
    side: THREE.BackSide,
  });
  studio.add(new THREE.Mesh(shellGeo, shellMat));

  const addSoftbox = (
    pos: [number, number, number],
    rot: [number, number, number],
    scale: [number, number, number],
    colorHex: string,
    intensity: number
  ) => {
    const geo = new THREE.PlaneGeometry(1, 1);
    const col = new THREE.Color(colorHex).multiplyScalar(intensity);
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    mesh.scale.set(...scale);
    studio.add(mesh);
  };

  // Warm champagne upper-right key softbox for clean specular definition
  addSoftbox([7.5, 6.2, 6.5], [-0.45, -0.7, 0], [5.2, 2.8, 1], '#FFEBD6', 3.4);
  // Cool violet rear-left rim strip for silhouette separation
  addSoftbox([-8.0, 2.4, -5.5], [0.2, 0.85, 0], [5.8, 2.4, 1], '#8B5CF6', 2.4);
  // Restrained cool cyan lower bounce strip
  addSoftbox([0.5, -6.5, 4.0], [-1.15, 0, 0], [6.5, 1.8, 1], '#38BDF8', 0.9);
  // Subtle overhead kicker strip
  addSoftbox([0, 8.2, -1.5], [Math.PI / 2, 0, 0], [6.0, 2.0, 1], '#DDD6FE', 1.3);

  return studio;
}

function disposeStudioScene(studio: THREE.Scene) {
  studio.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry.dispose();
      if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
      else m.material.dispose();
    }
  });
}

export const StudioEnvironment: React.FC<{ qualityTier: RenderingQualityTier }> = ({
  qualityTier,
}) => {
  const { gl, scene } = useThree();
  const sigma = getQualityTierConfig(qualityTier).pmremBlurSigma;

  useEffect(() => {
    const pmremGenerator = new THREE.PMREMGenerator(gl);
    const studioScene = createNocturnalStudioScene();
    const envTarget = pmremGenerator.fromScene(studioScene, sigma);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.44;

    return () => {
      scene.environment = null;
      envTarget.dispose();
      disposeStudioScene(studioScene);
      pmremGenerator.dispose();
    };
  }, [gl, scene, sigma]);

  return null;
};

const _colorA = new THREE.Color();
const _colorB = new THREE.Color();
const _targetColor = new THREE.Color();

const BACKDROP_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy * 2.0, 0.9999, 1.0);
  }
`;

const BACKDROP_FRAGMENT_FULL = `
  uniform float uTime;
  uniform float uScroll;
  uniform float uAspect;
  uniform vec2 uPointer;
  uniform vec2 uCamOffset;
  uniform vec3 uTint;
  uniform float uDim;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 uv = vUv;
    vec2 uvAspect = vec2((uv.x - 0.5) * clamp(uAspect, 0.85, 2.2), uv.y - 0.5);
    vec2 center = vec2(uPointer.x * 0.08 + uCamOffset.x, 0.02 - uPointer.y * 0.05 + uCamOffset.y);

    float n1 = noise(uv * 3.0 + uCamOffset + vec2(uTime * 0.035, uScroll * 1.2));
    float n2 = noise(uv * 6.2 - uCamOffset + vec2(-uTime * 0.025, uScroll * 0.7));
    float wave = n1 * 0.65 + n2 * 0.35;

    float radial = 1.0 - smoothstep(0.05, 0.92, length(uvAspect - center));
    float horizonGlow = exp(-abs(uv.y - (0.46 - uScroll * 0.1)) * 5.2);

    vec3 baseAbyss = vec3(0.016, 0.013, 0.032);
    vec3 deepViolet = vec3(0.085, 0.028, 0.19);
    vec3 coolTealBlue = vec3(0.014, 0.078, 0.13);
    vec3 subtleGold = vec3(0.83, 0.68, 0.22);

    vec3 col = baseAbyss;
    col += deepViolet * wave * 0.54 * uDim;
    col += coolTealBlue * (1.0 - wave) * 0.36 * uDim;
    col += uTint * (radial * 0.16 + horizonGlow * 0.085 * wave) * uDim;
    col += subtleGold * pow(horizonGlow * n2, 3.0) * 0.04 * uDim;

    float grain = (hash(uv * 800.0 + fract(uTime)) - 0.5) * 0.012;
    col += grain;

    gl_FragColor = vec4(col, 1.0);
  }
`;

// Balanced & Battery-Saver analytic harmonic shader: preserves exact nocturnal colour palette
// and radial/horizon depth while eliminating expensive per-pixel sin() hash calls.
const BACKDROP_FRAGMENT_LITE = `
  uniform float uTime;
  uniform float uScroll;
  uniform float uAspect;
  uniform vec2 uPointer;
  uniform vec2 uCamOffset;
  uniform vec3 uTint;
  uniform float uDim;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    vec2 uvAspect = vec2((uv.x - 0.5) * clamp(uAspect, 0.85, 2.2), uv.y - 0.5);
    vec2 center = vec2(uPointer.x * 0.08 + uCamOffset.x, 0.02 - uPointer.y * 0.05 + uCamOffset.y);

    vec2 p1 = uv * 3.1 + uCamOffset + vec2(uTime * 0.035, uScroll * 1.1);
    float w1 = 0.5 + 0.25 * (cos(p1.x * 1.7 + sin(p1.y * 1.3)) + sin(p1.y * 1.9 - p1.x * 0.8));
    float w2 = 0.5 + 0.5 * cos((uv.x * 4.2 - uv.y * 3.4) - uTime * 0.025 + uScroll * 0.7);
    float wave = w1 * 0.68 + w2 * 0.32;

    float d = length(uvAspect - center);
    float radial = 1.0 - smoothstep(0.05, 0.92, d);
    float horizon = clamp(1.0 - abs(uv.y - (0.46 - uScroll * 0.1)) * 2.6, 0.0, 1.0);
    float horizonGlow = horizon * horizon;

    vec3 baseAbyss = vec3(0.016, 0.013, 0.032);
    vec3 deepViolet = vec3(0.085, 0.028, 0.19);
    vec3 coolTealBlue = vec3(0.014, 0.078, 0.13);

    vec3 col = baseAbyss;
    col += deepViolet * wave * 0.54 * uDim;
    col += coolTealBlue * (1.0 - wave) * 0.36 * uDim;
    col += uTint * (radial * 0.16 + horizonGlow * 0.085 * wave) * uDim;

    gl_FragColor = vec4(col, 1.0);
  }
`;

interface AtmosphereBackdropProps {
  choreographyRef: React.MutableRefObject<ScrollChoreographyState>;
  selectedAsset: CryptoSymbol;
  heroActionFocusRef: React.MutableRefObject<HeroActionFocus>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  viewportProfileRef: React.MutableRefObject<SceneViewportProfile>;
  elapsedRef: React.MutableRefObject<number>;
  backdropQuality: 'full' | 'balanced' | 'lite';
  particleMultiplier: number;
  pausedForDrawer?: boolean;
}

export const AtmosphereBackdrop: React.FC<AtmosphereBackdropProps> = ({
  choreographyRef,
  selectedAsset,
  heroActionFocusRef,
  pointerRef,
  viewportProfileRef,
  elapsedRef,
  backdropQuality,
  particleMultiplier,
  pausedForDrawer = false,
}) => {
  const { camera, size } = useThree();
  const shaderMatRef = useRef<THREE.ShaderMaterial>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const frameSkipRef = useRef(0);

  const profile = viewportProfileRef.current;
  const effectiveParticles = Math.max(
    24,
    Math.round(profile.particleCount * particleMultiplier)
  );

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uAspect: { value: 1.6 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uCamOffset: { value: new THREE.Vector2(0, 0) },
      uTint: { value: new THREE.Color('#6D28D9') },
      uDim: { value: 1.0 },
    }),
    []
  );

  const particleGeometry = useMemo(() => {
    const count = effectiveParticles;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const spreadX = (((i * 73) % 100) / 100 - 0.5) * 34;
      const spreadY = (((i * 41) % 100) / 100 - 0.5) * 20;
      const spreadZ = -2 - ((i * 29) % 100) * 0.14;
      positions[i * 3] = spreadX;
      positions[i * 3 + 1] = spreadY;
      positions[i * 3 + 2] = spreadZ;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [effectiveParticles]);

  const particleMaterial = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: '#C084FC',
        size: profile.isCompact ? 0.04 : 0.036,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      }),
    [profile.isCompact]
  );

  useEffect(() => {
    return () => {
      particleGeometry.dispose();
      particleMaterial.dispose();
    };
  }, [particleGeometry, particleMaterial]);

  useFrame((_, rawDelta) => {
    if (pausedForDrawer) return;
    const delta = Math.min(rawDelta, 0.05);
    const elapsed = elapsedRef.current;
    const choreo = choreographyRef.current;

    if (shaderMatRef.current) {
      const u = shaderMatRef.current.uniforms;
      const focus = heroActionFocusRef.current;
      const lightA = resolveSceneLighting(choreo.fromScene, selectedAsset, focus);
      const isBlending =
        choreo.fromScene !== choreo.toScene && choreo.transitionProgress > 0.0005;

      let targetDim = lightA.dim;
      _targetColor.set(lightA.atmosphereTint);

      if (isBlending) {
        const lightB = resolveSceneLighting(choreo.toScene, selectedAsset, focus);
        _colorA.set(lightA.atmosphereTint);
        _colorB.set(lightB.atmosphereTint);
        _targetColor.copy(_colorA).lerp(_colorB, choreo.transitionProgress);
        targetDim = THREE.MathUtils.lerp(lightA.dim, lightB.dim, choreo.transitionProgress);
      }

      const tintDiff =
        Math.abs(u.uTint.value.r - _targetColor.r) +
        Math.abs(u.uTint.value.g - _targetColor.g) +
        Math.abs(u.uTint.value.b - _targetColor.b);
      if (tintDiff > 0.0004) {
        u.uTint.value.lerp(_targetColor, 1 - Math.exp(-4.5 * delta));
      }

      u.uTime.value = elapsed;
      u.uAspect.value = size.width / Math.max(1, size.height);
      u.uCamOffset.value.set(camera.position.x * 0.03, camera.position.y * 0.03);

      if (Math.abs(u.uScroll.value - choreo.normalizedScroll) > 0.0002) {
        u.uScroll.value = THREE.MathUtils.damp(
          u.uScroll.value,
          choreo.normalizedScroll,
          6.0,
          delta
        );
      }
      if (
        Math.abs(u.uPointer.value.x - pointerRef.current.x) > 0.0004 ||
        Math.abs(u.uPointer.value.y - pointerRef.current.y) > 0.0004
      ) {
        u.uPointer.value.x = THREE.MathUtils.damp(
          u.uPointer.value.x,
          pointerRef.current.x,
          4.2,
          delta
        );
        u.uPointer.value.y = THREE.MathUtils.damp(
          u.uPointer.value.y,
          pointerRef.current.y,
          4.2,
          delta
        );
      }
      if (Math.abs(u.uDim.value - targetDim) > 0.0004) {
        u.uDim.value = THREE.MathUtils.damp(u.uDim.value, targetDim, 5.5, delta);
      }
    }

    if (particlesRef.current) {
      if (backdropQuality === 'lite') {
        frameSkipRef.current = (frameSkipRef.current + 1) & 1;
        if (frameSkipRef.current !== 0) return;
      }
      particlesRef.current.rotation.y = elapsed * 0.015 + pointerRef.current.x * 0.06;
      particlesRef.current.rotation.x = pointerRef.current.y * 0.03;
      const targetParticleOpacity =
        0.36 * Math.max(0.28, shaderMatRef.current?.uniforms.uDim.value ?? 1);
      if (Math.abs(particleMaterial.opacity - targetParticleOpacity) > 0.001) {
        particleMaterial.opacity = THREE.MathUtils.damp(
          particleMaterial.opacity,
          targetParticleOpacity,
          5.5,
          backdropQuality === 'lite' ? delta * 2 : delta
        );
      }
    }
  });

  const fragmentShader =
    backdropQuality === 'full' ? BACKDROP_FRAGMENT_FULL : BACKDROP_FRAGMENT_LITE;

  return (
    <group>
      {/* Fullscreen clip-space atmospheric nebula quad — zero scene edge clipping at any aspect */}
      <mesh frustumCulled={false} renderOrder={-1000}>
        <planeGeometry args={[1, 1, 1, 1]} />
        <shaderMaterial
          key={backdropQuality === 'full' ? 'full' : 'lite'}
          ref={shaderMatRef}
          uniforms={uniforms}
          toneMapped={false}
          depthWrite={false}
          depthTest={false}
          vertexShader={BACKDROP_VERTEX_SHADER}
          fragmentShader={fragmentShader}
        />
      </mesh>

      <points ref={particlesRef} geometry={particleGeometry} material={particleMaterial} />
    </group>
  );
};
