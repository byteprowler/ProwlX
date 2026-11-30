import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { VignetteShader } from 'three/addons/shaders/VignetteShader.js';

interface PostProcessingRigProps {
  enabled: boolean;
}

/**
 * Lightweight, high-tier-only post-processing pipeline built with native Three.js passes:
 * - MSAA render target on WebGL2 for crisp edges
 * - High-threshold restrained UnrealBloomPass (0.90 threshold) for specular accents only
 * - Subtle edge vignette preserving central typography & asset contrast
 * - OutputPass preserving ACESFilmic tone mapping and sRGB transfer
 */
export const PostProcessingRig: React.FC<PostProcessingRigProps> = ({ enabled }) => {
  const { gl, scene, camera, size } = useThree();

  const pipeline = useMemo(() => {
    if (!enabled) return null;

    const pixelRatio = gl.getPixelRatio();
    const width = Math.max(1, size.width);
    const height = Math.max(1, size.height);
    const isWebGL2 = gl.capabilities.isWebGL2;

    const renderTarget = new THREE.WebGLRenderTarget(
      Math.round(width * pixelRatio),
      Math.round(height * pixelRatio),
      {
        type: THREE.HalfFloatType,
        samples: isWebGL2 ? Math.min(4, gl.capabilities.maxSamples || 0) : 0,
      }
    );

    const composer = new EffectComposer(gl, renderTarget);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);

    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(width * 0.5)), Math.max(1, Math.floor(height * 0.5))),
      0.2,
      0.3,
      0.9
    );
    composer.addPass(bloomPass);

    const vignettePass = new ShaderPass(VignetteShader);
    vignettePass.uniforms['offset'].value = 1.05;
    vignettePass.uniforms['darkness'].value = 0.52;
    composer.addPass(vignettePass);

    const outputPass = new OutputPass();
    composer.addPass(outputPass);

    return {
      composer,
      renderTarget,
      renderPass,
      bloomPass,
      vignettePass,
      outputPass,
    };
  }, [enabled, gl, scene, camera]);

  useEffect(() => {
    if (!pipeline) return;
    const pixelRatio = gl.getPixelRatio();
    const width = Math.max(1, size.width);
    const height = Math.max(1, size.height);
    pipeline.composer.setPixelRatio(pixelRatio);
    pipeline.composer.setSize(width, height);
    pipeline.bloomPass.resolution.set(
      Math.max(1, Math.floor(width * 0.5)),
      Math.max(1, Math.floor(height * 0.5))
    );
  }, [pipeline, gl, size.width, size.height]);

  useEffect(() => {
    if (!pipeline) return;
    return () => {
      pipeline.bloomPass.dispose();
      pipeline.vignettePass.dispose();
      pipeline.outputPass.dispose();
      pipeline.renderPass.dispose();
      pipeline.renderTarget.dispose();
      pipeline.composer.dispose();
    };
  }, [pipeline]);

  // Priority 1 hands final draw over to EffectComposer exclusively when enabled
  useFrame(() => {
    if (pipeline && enabled) {
      pipeline.composer.render();
    }
  }, 1);

  return null;
};
