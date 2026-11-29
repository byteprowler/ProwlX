import * as THREE from 'three';
import { NdcZoneRect } from '@/src/context/ExperienceContext';

const _proj = new THREE.Vector3();
const _out = { x: 0, y: 0, z: 0 };

/**
 * Dynamically projects a target 3D asset position into camera NDC space and applies
 * soft, continuous screen-space repulsion around essential readable UI controls
 * (headings, descriptions, independent CTAs, market ticker, navigation) without
 * caging assets to a single screen side.
 *
 * On compact viewports (mobile/tablet), protected text zones receive stricter
 * exclusion and foreground objects step cleanly into background depth so headings
 * and copy remain legible at every screen width.
 */
export function applyScreenSpaceProtection(
  tx: number,
  ty: number,
  tz: number,
  radiusNdc: number,
  camera: THREE.Camera,
  zones: Record<string, NdcZoneRect>,
  allowHeadlineOverlap = true,
  isCompactViewport = false
): { x: number; y: number; z: number } {
  _out.x = tx;
  _out.y = ty;
  _out.z = tz;

  const zoneEntries = Object.entries(zones);
  if (zoneEntries.length === 0) return _out;

  const persp = camera as THREE.PerspectiveCamera;
  const dist = Math.max(2.0, camera.position.z - tz);
  const vFovRad = ((persp.fov || 42) * Math.PI) / 180;
  const halfHeightWorld = Math.tan(vFovRad / 2) * dist;
  const halfWidthWorld = halfHeightWorld * (persp.aspect || 1.6);

  let curX = tx;
  let curY = ty;
  let curZ = tz;

  // Two light passes prevent pushing out of one protected zone straight into another
  const passes = isCompactViewport ? 2 : 1;

  for (let pass = 0; pass < passes; pass++) {
    _proj.set(curX, curY, curZ).project(camera);

    let pushNdcX = 0;
    let pushNdcY = 0;
    let pushZ = 0;

    for (let i = 0; i < zoneEntries.length; i++) {
      const [key, rect] = zoneEntries[i];
      // On desktop, allow deep background decorative assets behind large hero display title
      if (
        allowHeadlineOverlap &&
        !isCompactViewport &&
        key === 'hero-headline' &&
        curZ < -1.8
      ) {
        continue;
      }

      const padScale = isCompactViewport ? 1.15 : 1.0;
      const padX = radiusNdc * 0.68 * padScale;
      const padY = radiusNdc * 0.92 * padScale;
      const exMinX = rect.minX - padX;
      const exMaxX = rect.maxX + padX;
      const exMinY = rect.minY - padY;
      const exMaxY = rect.maxY + padY;

      if (
        _proj.x > exMinX &&
        _proj.x < exMaxX &&
        _proj.y > exMinY &&
        _proj.y < exMaxY
      ) {
        const cx = (exMinX + exMaxX) * 0.5;
        const cy = (exMinY + exMaxY) * 0.5;
        const hw = Math.max(0.05, (exMaxX - exMinX) * 0.5);
        const hh = Math.max(0.05, (exMaxY - exMinY) * 0.5);

        const dx = (_proj.x - cx) / hw;
        const dy = (_proj.y - cy) / hh;

        if (Math.abs(dy) >= Math.abs(dx) * (isCompactViewport ? 0.55 : 0.72)) {
          const signY = dy >= 0 ? 1 : -1;
          const penY = (1 - Math.abs(dy)) * hh;
          pushNdcY += signY * penY * 1.15;
        } else {
          const signX = dx >= 0 ? 1 : -1;
          const penX = (1 - Math.abs(dx)) * hw;
          pushNdcX += signX * penX * 1.15;
        }

        // Step deeper into background layer when near UI text/controls
        if (curZ > (isCompactViewport ? -2.4 : -1.35)) {
          pushZ -= isCompactViewport ? 1.05 : 0.75;
        }
      }
    }

    curX += THREE.MathUtils.clamp(
      pushNdcX * halfWidthWorld,
      isCompactViewport ? -1.4 : -2.6,
      isCompactViewport ? 1.4 : 2.6
    );
    curY += THREE.MathUtils.clamp(
      pushNdcY * halfHeightWorld,
      isCompactViewport ? -1.8 : -2.2,
      isCompactViewport ? 1.8 : 2.2
    );
    curZ += pushZ;
  }

  _out.x = curX;
  _out.y = curY;
  _out.z = curZ;

  return _out;
}
