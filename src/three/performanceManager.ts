import { SceneViewportMode } from '@/src/three/responsiveScene';
import { RenderingQualityTier } from '@/src/three/qualityTiers';

export type AdaptivePerformanceProfile = 'high' | 'balanced' | 'battery-saver';

export interface BatteryStatusSnapshot {
  supported: boolean;
  charging: boolean;
  level: number;
}

export interface AdaptivePerformanceConfig {
  profile: AdaptivePerformanceProfile;
  qualityTier: RenderingQualityTier;
  targetDpr: number;
  minDpr: number;
  maxDpr: number;
  particleMultiplier: number;
  secondaryUpdateStride: 1 | 2;
  backdropQuality: 'full' | 'balanced' | 'lite';
}

export interface AdaptivePerformanceSnapshot {
  profile: AdaptivePerformanceProfile;
  qualityTier: RenderingQualityTier;
  activeDpr: number;
  targetDpr: number;
  emaFrameMs: number;
  slowFrameRatio: number;
  adaptationsCount: number;
  batterySaverActive: boolean;
}

const FRAME_WINDOW_SIZE = 48;
const DOWNGRADE_SUSTAIN_MS = 2200;
const UPGRADE_COOLDOWN_MS = 7500;
const UPGRADE_SUSTAIN_MS = 3800;

export function mapProfileToQualityTier(
  profile: AdaptivePerformanceProfile
): RenderingQualityTier {
  if (profile === 'high') return 'high';
  if (profile === 'balanced') return 'standard';
  return 'performance';
}

export function getDprBoundsForViewport(
  viewportMode: SceneViewportMode,
  isSoftwareGl: boolean,
  profile: AdaptivePerformanceProfile
): { minDpr: number; maxDpr: number; idealDpr: number } {
  const nativeDpr =
    typeof window !== 'undefined' ? Math.max(1, window.devicePixelRatio || 1) : 1;

  if (isSoftwareGl) {
    // Software rasterizer scales pixel-fill linearly with canvas pixel area
    const cap =
      profile === 'battery-saver'
        ? viewportMode === 'desktop'
          ? 0.85
          : 0.82
        : 1.0;
    return {
      minDpr: 0.75,
      maxDpr: 1.0,
      idealDpr: Math.min(nativeDpr, cap),
    };
  }

  if (viewportMode === 'mobile-portrait' || viewportMode === 'mobile-landscape') {
    if (profile === 'battery-saver') {
      return { minDpr: 0.75, maxDpr: 0.9, idealDpr: Math.min(nativeDpr, 0.85) };
    }
    if (profile === 'balanced') {
      return { minDpr: 0.85, maxDpr: 1.15, idealDpr: Math.min(nativeDpr, 1.0) };
    }
    return { minDpr: 1.0, maxDpr: 1.45, idealDpr: Math.min(nativeDpr, 1.35) };
  }

  if (viewportMode === 'tablet') {
    if (profile === 'battery-saver') {
      return { minDpr: 0.8, maxDpr: 1.0, idealDpr: Math.min(nativeDpr, 0.92) };
    }
    if (profile === 'balanced') {
      return { minDpr: 0.9, maxDpr: 1.3, idealDpr: Math.min(nativeDpr, 1.2) };
    }
    return { minDpr: 1.0, maxDpr: 1.6, idealDpr: Math.min(nativeDpr, 1.5) };
  }

  // Desktop
  if (profile === 'battery-saver') {
    return { minDpr: 0.75, maxDpr: 1.15, idealDpr: Math.min(nativeDpr, 0.92) };
  }
  if (profile === 'balanced') {
    return { minDpr: 1.0, maxDpr: 1.45, idealDpr: Math.min(nativeDpr, 1.35) };
  }
  return { minDpr: 1.15, maxDpr: 1.75, idealDpr: Math.min(nativeDpr, 1.7) };
}

/**
 * Resolves initial automatic performance profile using multi-signal capability cues
 * (renderer type, viewport density, thermal/battery state, motion preference, and device class)
 * rather than relying solely on navigator.hardwareConcurrency or deviceMemory.
 */
export function resolveInitialPerformanceProfile(params: {
  isSoftwareGl: boolean;
  viewportMode: SceneViewportMode;
  reducedMotion: boolean;
  battery?: BatteryStatusSnapshot;
}): AdaptivePerformanceProfile {
  const { isSoftwareGl, viewportMode, reducedMotion, battery } = params;

  if (isSoftwareGl || reducedMotion) {
    return 'battery-saver';
  }

  if (battery?.supported && !battery.charging && battery.level <= 0.25) {
    return 'battery-saver';
  }

  const isCoarsePointer =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;

  const isCompact =
    viewportMode === 'mobile-portrait' ||
    viewportMode === 'mobile-landscape' ||
    viewportMode === 'tablet';

  const cores =
    typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number'
      ? navigator.hardwareConcurrency
      : 8;
  const mem =
    typeof navigator !== 'undefined' &&
    'deviceMemory' in navigator &&
    typeof (navigator as { deviceMemory?: number }).deviceMemory === 'number'
      ? (navigator as { deviceMemory: number }).deviceMemory
      : 8;

  if (isCompact || isCoarsePointer) {
    if (cores <= 4 || mem <= 3 || (battery?.supported && !battery.charging && battery.level <= 0.45)) {
      return 'battery-saver';
    }
    return 'balanced';
  }

  if (cores <= 2 || mem <= 2) {
    return 'balanced';
  }

  return 'high';
}

export function getAdaptiveProfileSettings(
  profile: AdaptivePerformanceProfile,
  viewportMode: SceneViewportMode,
  isSoftwareGl: boolean
): AdaptivePerformanceConfig {
  const bounds = getDprBoundsForViewport(viewportMode, isSoftwareGl, profile);
  return {
    profile,
    qualityTier: mapProfileToQualityTier(profile),
    targetDpr: bounds.idealDpr,
    minDpr: bounds.minDpr,
    maxDpr: bounds.maxDpr,
    particleMultiplier:
      profile === 'high' ? 1 : profile === 'balanced' ? 0.68 : 0.42,
    secondaryUpdateStride: profile === 'battery-saver' ? 2 : 1,
    backdropQuality:
      profile === 'high' ? 'full' : profile === 'balanced' ? 'balanced' : 'lite',
  };
}

/**
 * Zero-allocation runtime frame-time & thermal-pressure controller with hysteresis
 * and cooldowns so DPR and update cadence adapt smoothly without oscillation.
 */
export class AdaptivePerformanceController {
  private profile: AdaptivePerformanceProfile;
  private viewportMode: SceneViewportMode;
  private isSoftwareGl: boolean;
  private activeDpr: number;
  private targetDpr: number;
  private minDpr: number;
  private maxDpr: number;
  private emaFrameMs = 16.67;
  private frameWindow = new Float32Array(FRAME_WINDOW_SIZE);
  private frameCursor = 0;
  private frameSamples = 0;
  private overBudgetSinceMs: number | null = null;
  private underBudgetSinceMs: number | null = null;
  private lastAdaptationAtMs = 0;
  private adaptationsCount = 0;
  private batterySaverActive = false;

  constructor(params: {
    initialProfile: AdaptivePerformanceProfile;
    viewportMode: SceneViewportMode;
    isSoftwareGl: boolean;
  }) {
    this.profile = params.initialProfile;
    this.viewportMode = params.viewportMode;
    this.isSoftwareGl = params.isSoftwareGl;
    this.batterySaverActive = params.initialProfile === 'battery-saver';

    const bounds = getDprBoundsForViewport(
      params.viewportMode,
      params.isSoftwareGl,
      params.initialProfile
    );
    this.minDpr = bounds.minDpr;
    this.maxDpr = bounds.maxDpr;
    this.targetDpr = bounds.idealDpr;
    this.activeDpr = bounds.idealDpr;
  }

  updateEnvironment(params: {
    viewportMode: SceneViewportMode;
    isSoftwareGl: boolean;
    battery?: BatteryStatusSnapshot;
  }): boolean {
    let changed = false;
    if (
      params.viewportMode !== this.viewportMode ||
      params.isSoftwareGl !== this.isSoftwareGl
    ) {
      this.viewportMode = params.viewportMode;
      this.isSoftwareGl = params.isSoftwareGl;
      changed = true;
    }

    if (params.battery?.supported) {
      const lowBatt = !params.battery.charging && params.battery.level <= 0.25;
      if (lowBatt && this.profile !== 'battery-saver') {
        this.profile = 'battery-saver';
        this.batterySaverActive = true;
        changed = true;
      }
    }

    if (changed) {
      const bounds = getDprBoundsForViewport(
        this.viewportMode,
        this.isSoftwareGl,
        this.profile
      );
      this.minDpr = bounds.minDpr;
      this.maxDpr = bounds.maxDpr;
      this.targetDpr = Math.min(bounds.maxDpr, Math.max(bounds.minDpr, bounds.idealDpr));
      this.activeDpr = this.targetDpr;
    }
    return changed;
  }

  /**
   * Samples latest rendered frame delta (ms) and returns true if DPR or profile changed.
   * Skips huge resume spikes (> 2500ms) so tab/visibility recovery never causes false downgrades.
   */
  recordFrame(rawFrameMs: number, nowMs: number): boolean {
    if (!Number.isFinite(rawFrameMs) || rawFrameMs <= 0 || rawFrameMs > 2500) {
      return false;
    }

    const effectiveMs = Math.min(rawFrameMs, 450);
    this.emaFrameMs = this.emaFrameMs * 0.9 + effectiveMs * 0.1;
    this.frameWindow[this.frameCursor] = effectiveMs;
    this.frameCursor = (this.frameCursor + 1) % FRAME_WINDOW_SIZE;
    if (this.frameSamples < FRAME_WINDOW_SIZE) this.frameSamples++;

    if (this.frameSamples < 18) {
      return false;
    }

    const slowThresholdMs = this.isSoftwareGl ? 42 : 26;
    let slowCount = 0;
    for (let i = 0; i < this.frameSamples; i++) {
      if (this.frameWindow[i] > slowThresholdMs) slowCount++;
    }
    const slowRatio = slowCount / this.frameSamples;

    const isOverBudget =
      this.emaFrameMs > (this.isSoftwareGl ? 46 : 27) || slowRatio > 0.35;
    const isComfortablyUnderBudget =
      this.emaFrameMs < (this.isSoftwareGl ? 22 : 18.5) && slowRatio < 0.06;

    if (isOverBudget) {
      this.underBudgetSinceMs = null;
      if (this.overBudgetSinceMs === null) {
        this.overBudgetSinceMs = nowMs;
      }

      if (
        nowMs - this.overBudgetSinceMs >= DOWNGRADE_SUSTAIN_MS &&
        nowMs - this.lastAdaptationAtMs >= DOWNGRADE_SUSTAIN_MS
      ) {
        return this.stepDown(nowMs);
      }
      return false;
    }

    this.overBudgetSinceMs = null;

    if (isComfortablyUnderBudget) {
      if (this.underBudgetSinceMs === null) {
        this.underBudgetSinceMs = nowMs;
      }

      if (
        nowMs - this.underBudgetSinceMs >= UPGRADE_SUSTAIN_MS &&
        nowMs - this.lastAdaptationAtMs >= UPGRADE_COOLDOWN_MS
      ) {
        return this.stepUp(nowMs);
      }
      return false;
    }

    this.underBudgetSinceMs = null;
    return false;
  }

  private stepDown(nowMs: number): boolean {
    let changed = false;

    if (this.profile === 'high') {
      this.profile = 'balanced';
      changed = true;
    } else if (this.profile === 'balanced' && this.activeDpr <= this.minDpr + 0.05) {
      this.profile = 'battery-saver';
      this.batterySaverActive = true;
      changed = true;
    }

    const bounds = getDprBoundsForViewport(
      this.viewportMode,
      this.isSoftwareGl,
      this.profile
    );
    this.minDpr = bounds.minDpr;
    this.maxDpr = bounds.maxDpr;

    const nextDpr = Math.max(
      this.minDpr,
      Number((this.activeDpr - 0.16).toFixed(2))
    );
    if (Math.abs(nextDpr - this.activeDpr) > 0.02) {
      this.activeDpr = nextDpr;
      this.targetDpr = nextDpr;
      changed = true;
    }

    if (changed) {
      this.lastAdaptationAtMs = nowMs;
      this.overBudgetSinceMs = null;
      this.adaptationsCount++;
    }
    return changed;
  }

  private stepUp(nowMs: number): boolean {
    if (this.isSoftwareGl && this.profile === 'battery-saver' && this.emaFrameMs > 20) {
      return false;
    }

    let changed = false;
    const nativeCap =
      typeof window !== 'undefined' ? Math.max(1, window.devicePixelRatio || 1) : 1;

    if (this.activeDpr + 0.12 <= Math.min(this.maxDpr, nativeCap)) {
      this.activeDpr = Number((this.activeDpr + 0.12).toFixed(2));
      this.targetDpr = this.activeDpr;
      changed = true;
    } else if (this.profile === 'battery-saver' && !this.isSoftwareGl) {
      this.profile = 'balanced';
      this.batterySaverActive = false;
      const bounds = getDprBoundsForViewport(
        this.viewportMode,
        this.isSoftwareGl,
        this.profile
      );
      this.minDpr = bounds.minDpr;
      this.maxDpr = bounds.maxDpr;
      this.targetDpr = Math.min(this.maxDpr, nativeCap);
      changed = true;
    }

    if (changed) {
      this.lastAdaptationAtMs = nowMs;
      this.underBudgetSinceMs = null;
      this.adaptationsCount++;
    }
    return changed;
  }

  getSnapshot(): AdaptivePerformanceSnapshot {
    let slowCount = 0;
    const thresh = this.isSoftwareGl ? 42 : 26;
    for (let i = 0; i < this.frameSamples; i++) {
      if (this.frameWindow[i] > thresh) slowCount++;
    }
    return {
      profile: this.profile,
      qualityTier: mapProfileToQualityTier(this.profile),
      activeDpr: this.activeDpr,
      targetDpr: this.targetDpr,
      emaFrameMs: Number(this.emaFrameMs.toFixed(2)),
      slowFrameRatio:
        this.frameSamples > 0
          ? Number((slowCount / this.frameSamples).toFixed(2))
          : 0,
      adaptationsCount: this.adaptationsCount,
      batterySaverActive: this.batterySaverActive,
    };
  }

  getProfile(): AdaptivePerformanceProfile {
    return this.profile;
  }

  getActiveDpr(): number {
    return this.activeDpr;
  }
}
