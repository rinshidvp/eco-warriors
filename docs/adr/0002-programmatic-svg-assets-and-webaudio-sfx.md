# ADR-0002: Bundled SVG Vector Assets and Procedural WebAudio SFX for MVP

- **Status:** Accepted
- **Date:** 2026-11-27
- **Context:** Eco Warriors targets mobile phones (including budget Android devices on mobile data) in landscape `1280×720`. The MVP requires an animated Kerala park backdrop, 4 distinct waste bins, 10 recognizable waste items, 4 Unni Kuttan poses (`idle`, `happy`, `thinking`, `oops`), and responsive sound effects (pickup, correct sort, gentle wrong-bin buzz, win fanfare, button tap).

## Decision

1. **Crisp Bundled SVG/Vector Artwork:**
   - Author clean, high-contrast custom SVG assets (loaded into Phaser via `this.load.svg(...)` at crisp scale or rendered cleanly via vector textures) for:
     - 4 Unni Kuttan character poses (`idle`, `happy`, `thinking`, `oops`), animated using Phaser tweens (idle breathing, happy squash-and-stretch + 8–12 star particles, gentle horizontal shake on `oops`) rather than heavy frame-by-frame sprite sheets.
     - 4 color-coded + icon-labeled waste bins (Biodegradable, Plastic, E-Waste & Special Hazardous, Glass & Metal) so color-blind players can distinguish bins by both color and symbol/label.
     - 10 distinct, instantly recognizable waste items.
     - Layered Kerala park backdrop elements (sky, clouds, distant hills, coconut palms, grass, park bench/path).
2. **Procedural WebAudio SFX (`src/game/audio/SoundManager.ts`):**
   - Synthesize lightweight, child-friendly sound effects directly via WebAudio API (`AudioContext` oscillators & gain envelopes) for: item pickup pop, correct-bin chime, gentle wrong-bin boop, countdown tick (last 10s), level win fanfare, and UI click.
   - Unlock `AudioContext` on the first user gesture (`pointerdown`) to comply with iOS Safari and Android Chrome autoplay policies.
   - Sync mute state with React HUD via `EventBus` and persist in LocalStorage.

## Consequences

- **Positive:** Tiny bundle size, instant offline-ready load, razor-sharp visuals on high-DPR phone screens, zero third-party copyright/licensing risk, and clean texture-key abstraction so any SVG can be swapped for illustrated PNGs in a future art pass without touching gameplay logic.
- **Trade-off:** Visual style is clean flat-vector storybook rather than painterly raster illustration; mitigated by warm Kerala color palette, expressive Unni Kuttan poses, and lively tween animations.
