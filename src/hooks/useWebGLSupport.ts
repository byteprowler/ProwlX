import { useEffect, useState } from 'react';

export interface WebGLCapabilities {
  supported: boolean;
  isSoftwareRenderer: boolean;
  checked: boolean;
}

export function useWebGLSupport(): WebGLCapabilities {
  const [caps, setCaps] = useState<WebGLCapabilities>({
    supported: true,
    isSoftwareRenderer: false,
    checked: false,
  });

  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl =
        canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
        canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false });

      if (!gl) {
        setCaps({ supported: false, isSoftwareRenderer: false, checked: true });
        return;
      }

      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      const rendererParam = debugInfo
        ? debugInfo.UNMASKED_RENDERER_WEBGL
        : gl.RENDERER;
      const rendererString = String(gl.getParameter(rendererParam) || '');
      const isSoftware =
        /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererString);

      gl.getExtension('WEBGL_lose_context')?.loseContext();

      setCaps({
        supported: true,
        isSoftwareRenderer: isSoftware,
        checked: true,
      });
    } catch {
      setCaps({ supported: false, isSoftwareRenderer: false, checked: true });
    }
  }, []);

  return caps;
}
