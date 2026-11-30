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
 * Restrained medallion sheen: eliminates artificial circular banding and idle glowing edges,
 * adding only subtle hover grazing warmth on physical bullion/enamel faces.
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
  material.customProgramCacheKey = () => `prowlx-medallion-v2-${options.cacheKey}`;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uHover = uniforms.uHover;
    shader.uniforms.uSelected = uniforms.uSelected;
    shader.uniforms.uAccentColor = uniforms.uAccentColor;
    shader.uniforms.uSheenStrength = uniforms.uSheenStrength;

    shader.vertexShader =
      `varying vec3 vProwlObjPos;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvProwlObjPos = position;`
      );

    shader.fragmentShader =
      `uniform float uTime;\nuniform float uHover;\nuniform float uSelected;\nuniform vec3 uAccentColor;\nuniform float uSheenStrength;\nvarying vec3 vProwlObjPos;\n` +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 pViewDir = normalize(vViewPosition);
        float pNdotV = clamp(abs(dot(normalize(normal), pViewDir)), 0.0, 1.0);
        float pFresnel = pow(1.0 - pNdotV, 3.8);
        float sheenFactor = pFresnel * uSheenStrength * (uHover * 0.45 + uSelected * 0.08);
        totalEmissiveRadiance += uAccentColor * sheenFactor;`
      );
  };

  material.needsUpdate = true;
  return uniforms;
}

/**
 * Restrained hover grazing sheen for Solana's sculpted gradient bars (zero resting neon aura).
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
    uSheenStrength: { value: 0.04 },
    uBrushStrength: { value: 0.0 },
  };

  material.userData.shaderUniforms = uniforms;
  material.customProgramCacheKey = () => `prowlx-sol-irid-v2-${cacheKey}`;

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
        float sFresnel = pow(1.0 - sNdotV, 3.4);
        float phase = vSolObjPos.x * 1.4 + uTime * 0.25;
        vec3 solCyan = vec3(0.012, 0.882, 1.0);
        vec3 solViolet = vec3(0.60, 0.27, 1.0);
        vec3 spectral = mix(solCyan, solViolet, sin(phase) * 0.5 + 0.5);
        totalEmissiveRadiance += spectral * sFresnel * (0.032 * uHover + 0.008 * uSelected);`
      );
  };

  material.needsUpdate = true;
  return uniforms;
}

/**
 * Gift card laminate shader intentionally omitted from modifying emissive radiance
 * so authentic retail product artwork preserves pure contrast and readability.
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
    uBrushStrength: { value: 0 },
  };
  material.userData.shaderUniforms = uniforms;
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
