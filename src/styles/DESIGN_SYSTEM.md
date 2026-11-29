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
