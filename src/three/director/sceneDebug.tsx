import React, { useEffect, useState } from 'react';
import { SceneDirectorTelemetry } from '@/src/three/director/types';
import { SHOW_DEVELOPMENT_INSPECTION_CONTROLS } from '@/src/config/devFlags';

declare global {
  interface Window {
    __PROWLX_SCENE_DIRECTOR__?: SceneDirectorTelemetry;
  }
}

export function publishDevSceneTelemetry(telemetry: SceneDirectorTelemetry): void {
  if (!import.meta.env.DEV || typeof window === 'undefined') return;
  window.__PROWLX_SCENE_DIRECTOR__ = telemetry;
}

const DevSceneDiagnosticsInner: React.FC = () => {
  const [enabled, setEnabled] = useState(false);
  const [snap, setSnap] = useState<SceneDirectorTelemetry | null>(null);

  useEffect(() => {
    const check = () => {
      const params = new URLSearchParams(window.location.search);
      setEnabled(params.get('sceneDebug') === '1');
    };
    check();
    window.addEventListener('popstate', check);
    return () => window.removeEventListener('popstate', check);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const id = window.setInterval(() => {
      if (window.__PROWLX_SCENE_DIRECTOR__) {
        setSnap({ ...window.__PROWLX_SCENE_DIRECTOR__ });
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [enabled]);

  if (!enabled || !snap) return null;

  return (
    <aside
      aria-label="Development scene director telemetry"
      className="pointer-events-none fixed bottom-3 left-3 z-[60] rounded-xl bg-black/85 px-3 py-2 font-mono text-[10px] leading-relaxed text-[#E8E8F0] ring-1 ring-white/15"
    >
      <div>
        route: {snap.sourceRoute} → {snap.destinationRoute} ({snap.routeReady ? 'ready' : 'loading'}) | mode: {snap.viewportMode}
      </div>
      <div>
        scene: {snap.activeScene} (prev: {snap.previousScene}) | {snap.scrollDirection} (
        {(snap.normalizedScroll * 100).toFixed(0)}%) | fov: {snap.cameraFov}
      </div>
      <div>
        blend: {snap.fromScene} → {snap.toScene} ({snap.transitionProgress.toFixed(2)}) [{snap.activeTransitionCount}] | owner: {snap.transitionOwner} · {snap.transitionIntent} #{snap.transitionId}{snap.interrupted ? ' (interrupted)' : ''}
      </div>
      <div>
        sel: {snap.selectedAsset} / {snap.selectedCardId} | hover:{' '}
        {snap.hoveredAsset ? `${snap.hoveredAsset.kind}:${snap.hoveredAsset.id}` : 'none'} | drag:{' '}
        {snap.draggedAsset ? `${snap.draggedAsset.kind}:${snap.draggedAsset.id}` : 'none'}
      </div>
      <div>priority: {snap.interactionPriority}</div>
      {snap.renderingMetrics && (
        <div>
          gpu: {snap.renderingMetrics.qualityTier} | dc: {snap.renderingMetrics.drawCalls} | geo:{' '}
          {snap.renderingMetrics.geometries} | tex: {snap.renderingMetrics.textures} |{' '}
          {snap.renderingMetrics.estimatedFps}fps ({snap.renderingMetrics.avgFrameMs}ms)
        </div>
      )}
    </aside>
  );
};

/**
 * Strictly development-only diagnostic overlay.
 * Excluded completely in production builds (`import.meta.env.DEV === false`)
 * and hidden by default in development unless explicitly opted in.
 */
export const DevSceneDiagnostics: React.FC = () => {
  if (!import.meta.env.DEV || !SHOW_DEVELOPMENT_INSPECTION_CONTROLS) return null;
  return <DevSceneDiagnosticsInner />;
};
