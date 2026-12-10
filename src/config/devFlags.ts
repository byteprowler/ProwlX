/**
 * Development-Only Inspection Control Visibility
 * ---------------------------------------------------------------------------
 * Technical 3D inspection toolbars (manual step arrows, incremental rotation
 * nudge buttons, orientation reset icon buttons, and technical drag badges)
 * remain hidden by default in both development and production builds.
 *
 * Production safety guarantees:
 * - Evaluates statically to `false` when `import.meta.env.DEV` is `false`.
 * - Query strings, hashes, and localStorage cannot enable these controls in
 *   production or by default in development without an explicit build-time opt-in.
 */
const EXPLICIT_DEVELOPMENT_OPT_IN =
  import.meta.env.DEV &&
  import.meta.env.VITE_ENABLE_DEV_INSPECTION === 'true';

export const SHOW_DEVELOPMENT_INSPECTION_CONTROLS: boolean = Boolean(
  import.meta.env.DEV && EXPLICIT_DEVELOPMENT_OPT_IN
);
