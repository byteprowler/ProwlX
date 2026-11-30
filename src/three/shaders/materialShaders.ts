import * as THREE from 'three';

export interface InteractiveShaderUniforms {
  uTime: { value: number };
  uHover: { value: number };
  uSelected: { value: number };
  uAccentColor: { value: THREE.Color };
  uSheenStrength: { value: number };
  uBrushStrength: { value: number };
}

export interface MedallionShaderOptions {
  cacheKey: string;
  accentColor: string;
  sheenStrength: number;
  brushStrength: number;
}

/**
 * Safely attaches interactive radial-brushed micro-anisotropy and Fresnel rim sheen
 * onto a MeshPhysicalMaterial via Three.js `onBeforeCompile`, preserving full PBR lighting,
 * PMREM reflections, bump/normal maps, and roughness maps.
 */
export function applyMedallionShader(
  material: THREE.MeshPhysicalMaterial,
  options: MedallionShaderOptions
): InteractiveShaderUniforms {
  const uniforms: InteractiveShaderUniforms = {
    uTime: { value: 0 },
    uHover: { value: 0 },
    uSelected: { value: 0 },
    uAccentColor: { value: new THREE.Color(options.accentColor) },
    uSheenStrength: { value: options.sheenStrength },
    uBrushStrength: { value: options.brushStrength },
  };

  material.userData.shaderUniforms = uniforms;
  material.customProgramCacheKey = () => `prowlx-medallion-v1-${options.cacheKey}`;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uHover = uniforms.uHover;
    shader.uniforms.uSelected = uniforms.uSelected;
    shader.uniforms.uAccentColor = uniforms.uAccentColor;
    shader.uniforms.uSheenStrength = uniforms.uSheenStrength;
    shader.uniforms.uBrushStrength = uniforms.uBrushStrength;

    shader.vertexShader =
      `varying vec3 vProwlObjPos;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvProwlObjPos = position;`
      );

    shader.fragmentShader =
      `uniform float uTime;\nuniform float uHover;\nuniform float uSelected;\nuniform vec3 uAccentColor;\nuniform float uSheenStrength;\nuniform float uBrushStrength;\nvarying vec3 vProwlObjPos;\n` +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          float radialDist = length(vProwlObjPos.xy);
          float radialGrain = sin(radialDist * 95.0) * 0.5 + 0.5;
          float angleStreak = sin(atan(vProwlObjPos.y, vProwlObjPos.x) * 48.0) * 0.5 + 0.5;
          float microBrush = mix(radialGrain, angleStreak, 0.28) - 0.5;
          roughnessFactor = clamp(roughnessFactor + microBrush * uBrushStrength, 0.04, 0.96);`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          vec3 pViewDir = normalize(vViewPosition);
          float pNdotV = clamp(abs(dot(normalize(normal), pViewDir)), 0.0, 1.0);
          float pFresnel = pow(1.0 - pNdotV, 3.1);
          float pSweep = smoothstep(0.35, 1.0, sin(vProwlObjPos.x * 3.8 + vProwlObjPos.y * 2.4 - uTime * 1.65) * 0.5 + 0.5);
          float sheenBoost = uSheenStrength * (1.0 + uHover * 1.15 + uSelected * 0.35);
          totalEmissiveRadiance += uAccentColor * (pFresnel * sheenBoost + pSweep * uHover * 0.045);`
        );
  };

  material.needsUpdate = true;
  return uniforms;
}

/**
 * Controlled cyan-teal-violet spectral rim shimmer for Solana's sculpted bars,
 * layered gracefully on top of MeshPhysicalMaterial iridescence.
 */
export function applySolanaIridescentShader(
  material: THREE.MeshPhysicalMaterial,
  cacheKey: string
): InteractiveShaderUniforms {
  const uniforms: InteractiveShaderUniforms = {
    uTime: { value: 0 },
    uHover: { value: 0 },
    uSelected: { value: 0 },
    uAccentColor: { value: new THREE.Color('#03E1FF') },
    uSheenStrength: { value: 0.12 },
    uBrushStrength: { value: 0.04 },
  };

  material.userData.shaderUniforms = uniforms;
  material.customProgramCacheKey = () => `prowlx-sol-irid-v1-${cacheKey}`;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uHover = uniforms.uHover;
    shader.uniforms.uSelected = uniforms.uSelected;

    shader.vertexShader =
      `varying vec3 vSolObjPos;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvSolObjPos = position;`
      );

    shader.fragmentShader =
      `uniform float uTime;\nuniform float uHover;\nuniform float uSelected;\nvarying vec3 vSolObjPos;\n` +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 sViewDir = normalize(vViewPosition);
        float sNdotV = clamp(abs(dot(normalize(normal), sViewDir)), 0.0, 1.0);
        float sFresnel = pow(1.0 - sNdotV, 2.4);
        float phase = vSolObjPos.x * 1.9 + (1.0 - sNdotV) * 2.2 + uTime * 0.35;
        vec3 solCyan = vec3(0.012, 0.882, 1.0);
        vec3 solMint = vec3(0.0, 1.0, 0.639);
        vec3 solViolet = vec3(0.60, 0.27, 1.0);
        vec3 spectral = mix(solMint, mix(solCyan, solViolet, sin(phase) * 0.5 + 0.5), sFresnel);
        float glint = smoothstep(0.68, 1.0, sin(vSolObjPos.x * 4.5 - uTime * 2.1) * 0.5 + 0.5);
        totalEmissiveRadiance += spectral * (sFresnel * (0.10 + uHover * 0.16 + uSelected * 0.05) + glint * uHover * 0.06);`
      );
  };

  material.needsUpdate = true;
  return uniforms;
}

/**
 * Subtle pearlescent / laminated satin sheen for physical gift card faces
 * that catches highlights cleanly during tilt, hover, and inspection flip.
 */
export function applyCardLaminateShader(
  material: THREE.MeshPhysicalMaterial,
  options: { cacheKey: string; accentColor: string; pearlFactor: number }
): InteractiveShaderUniforms {
  const uniforms: InteractiveShaderUniforms = {
    uTime: { value: 0 },
    uHover: { value: 0 },
    uSelected: { value: 0 },
    uAccentColor: { value: new THREE.Color(options.accentColor) },
    uSheenStrength: { value: options.pearlFactor },
    uBrushStrength: { value: 0.02 },
  };

  material.userData.shaderUniforms = uniforms;
  material.customProgramCacheKey = () => `prowlx-card-laminate-v1-${options.cacheKey}`;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uHover = uniforms.uHover;
    shader.uniforms.uSelected = uniforms.uSelected;
    shader.uniforms.uAccentColor = uniforms.uAccentColor;
    shader.uniforms.uSheenStrength = uniforms.uSheenStrength;

    shader.vertexShader =
      `varying vec2 vCardUv;\n` +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>\nvCardUv = uv;`
      );

    shader.fragmentShader =
      `uniform float uTime;\nuniform float uHover;\nuniform float uSelected;\nuniform vec3 uAccentColor;\nuniform float uSheenStrength;\nvarying vec2 vCardUv;\n` +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 cViewDir = normalize(vViewPosition);
        float cNdotV = clamp(abs(dot(normalize(normal), cViewDir)), 0.0, 1.0);
        float cEdge = pow(1.0 - cNdotV, 3.6);
        float sweepPos = sin(uTime * 0.85) * 0.95 + 0.65;
        float diagSweep = exp(-pow((vCardUv.x * 0.72 + vCardUv.y * 0.58 - sweepPos), 2.0) * 26.0);
        float hoverBand = diagSweep * uHover * (0.04 + uSheenStrength * 0.045);
        totalEmissiveRadiance += mix(vec3(1.0), uAccentColor, 0.45) * (cEdge * (0.025 + uHover * 0.065) * uSheenStrength + hoverBand);`
      );
  };

  material.needsUpdate = true;
  return uniforms;
}

export function updateShaderUniforms(
  material: THREE.Material | null | undefined,
  elapsed: number,
  hoverAmount: number,
  selected: boolean
): void {
  const uniforms = material?.userData?.shaderUniforms as InteractiveShaderUniforms | undefined;
  if (!uniforms) return;
  uniforms.uTime.value = elapsed;
  uniforms.uHover.value = hoverAmount;
  uniforms.uSelected.value = selected ? 1 : 0;
}
