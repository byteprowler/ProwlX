# ProwlX Spatial Design System

## 1. Architecture: Persistent WebGL Digital Asset Universe
ProwlX uses a single persistent full-viewport WebGL `<Canvas>` (`src/three/UniverseCanvas.tsx`) coordinated by `ExperienceContext`. Rather than isolating 3D scenes inside rectangular boxes, camera position, GLSL atmospheric shaders, bespoke 3D cryptocurrency sculptures (`CryptoTokens3D.tsx`), and physical beveled 3D gift cards (`GiftCards3D.tsx`) transform continuously across scroll acts and routes.

## 2. Core Palette
- **Foundation**: Abyss Black (`#05040A`), Obsidian (`#0B0A10`), Moonlight (`#E8E8F0`), Shadow Grey (`#8D899E`)
- **Primary Accents**: Violet (`#7C3AED` / `#A855F7` / `#C084FC`), Metallic Gold (`#D4AF37`)
- **Product Lighting**: Dynamically shifts atmospheric shader tint and rim illumination based on the focused cryptocurrency (`BTC`, `ETH`, `USDT`, `SOL`, `BNB`, `USDC`) or active showroom exhibition.

## 3. Typography
- **Display (`Sora`)**: Depth-layered oversized statements (`clamp(3.2rem, 9.5vw, 8.4rem)`)
- **Headings (`Space Grotesk`)**: Navigation, token titles, section anchors
- **Body (`Inter`)**: Clear transactional & policy prose
- **Financial (`JetBrains Mono`, `tabular-nums`)**: Exchange inputs, market feeds, timestamps, rail labels

## 4. Accessibility & Fallback Discipline
- Full `pointer-events` pass-through allows dragging and clicking 3D objects in open space while preserving vertical scrolling (`touch-action: pan-y`) and full keyboard access to every HTML control.
- Automatic `UniverseFallback` when WebGL is unavailable, context is lost, or `prefers-reduced-motion` is enabled.
- Software-WebGL renderer detection caps DPR and disables expensive antialiasing without altering product visibility or commercial workflows.

## 5. Bespoke UI Component System (`src/components/ui/`)
- **Zero Browser-Default Control Chrome**: Native `<select>`, OS-rendered `<option>` popups, browser `<textarea>` resize handles, native `type="number"` spinners, unstyled inputs, browser `title` hover tooltips, and `window.alert`/`confirm` dialogs are prohibited outside encapsulated accessibility patterns.
- **Portal-Rendered Floating Layers**: All `Select`, `Combobox`, `Tooltip`, `Popover`, `Dialog`, `BottomSheet`, `Drawer`, and `Toast` panels mount via `createPortal(..., document.body)` with collision-aware viewport geometry (`useFloatingPosition`) above the persistent WebGL canvas (`z-55` to `z-85`), preventing parent clipping and 3D raycast interference.
- **Auto-Expanding & Bounded Textareas**: `Textarea` disables native browser resize grips (`resize: none`), grows fluidly between configured min/max heights via `scrollHeight` synchronization, uses `.prowlx-scrollbar` past max height, and offers an optional deliberate ProwlX drag bar + keyboard step control when manual sizing is desired.
- **Static Guardrail**: Run `npm run guardrail:native-controls` to verify zero unapproved native `<select>`, `<option>`, `title=`, `<textarea>`, or raw dialog calls exist across `src/`.

## 6. Kinetic Typography System (`src/components/typography/`)
- **Shared Motion Grammar (`TYPOGRAPHY_TOKENS`)**: Differentiates expressive editorial headings (`editorial-mask`, `orbital-sweep`, `slab-shift`, `horizon-expand`, `focus-depth`) from functional interface and financial telemetry.
- **Hero Spatial Architecture**: `HeroKineticHeadline` coordinates masked character/line reveals, desktop fine-pointer 3D perspective (`SpatialText`), native `Sora` variable-weight optical modulation, and deterministic scroll exit/restore depth (`ScrollText`) while preserving the approved `VALUE / NEVER / SLEEPS.` stack verbatim.
- **Synchronized Asset & Financial Transitions**: `AssetNameTransition` updates selected cryptocurrency and gift card titles at `0ms` latency without blocking controls on rapid switching; `FinancialNumber` transitions tabular values strictly between confirmed figures with zero fabricated intermediate counting.

