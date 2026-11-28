# ADR-0001: React UI Overlays Over Shared Animated Phaser Canvas

- **Status:** Accepted
- **Date:** 2026-11-27
- **Context:** Eco Warriors MVP includes a Home Screen, a 5-level Level Select screen (Levels 2–5 locked), Level 1 (*Bin Master Challenge*) gameplay, a Pause modal, a Completion / Try Again screen, and a portrait `RotateOverlay`. We must maintain 60fps mobile landscape performance, crisp accessible typography (`44×44px` touch targets, `env(safe-area-inset-*)`), clean i18n rendering, and React 19 StrictMode safety.

## Decision

1. **Single Persistent Phaser Canvas:** Mount `PhaserGame` once at the root of `App.tsx` (`1280×720` logical landscape, `Phaser.Scale.FIT`).
2. **Animated Park Backdrop Across Screens:** A lightweight Phaser `ParkBackdropScene` (or idle mode of `Level1Scene`) runs gently animated Kerala park visuals (drifting clouds, swaying palms, idle Unni Kuttan) behind the React Home Screen and Level Select overlays, eliminating canvas reload flicker when entering Level 1.
3. **React Owns Menus, HUD, and Modals:**
   - Home Screen, Level Select, Level 1 HUD (timer, score, lives, item progress, pause, mute), Unni Kuttan educational hint banner/toast, Pause Modal, Completion / Try Again Screen, and `RotateOverlay` are rendered in React (`src/components/`).
   - Gameplay entities (waste items, drag-and-drop + tap-to-select hitboxes, 4 bins, Unni Kuttan sprite & tween reactions, star particles, animated park) are rendered in Phaser (`src/game/scenes/`).
4. **Strict Typed EventBus & Pure Systems:**
   - All game rules (scoring, lives, timer, wave queue, star rating, waste rules, i18n, persistence) live in `src/game/systems/` with zero Phaser or DOM imports.
   - React and Phaser communicate strictly through `GameEventMap` in `src/game/EventBus.ts`, with full cleanup on unmount / `Phaser.Scenes.Events.SHUTDOWN`.

## Consequences

- **Positive:** Zero flicker transitioning from Home → Level Select → Level 1; effortless DOM accessibility (ARIA labels, Playwright selectors, screen-reader friendliness) and future Malayalam Unicode font rendering (which is far cleaner in DOM/CSS than in Phaser bitmap/canvas text).
- **Trade-off:** Pointer events on React overlays must use `pointer-events: none` on passive HUD wrappers and `pointer-events: auto` only on interactive buttons/modals so they never block Phaser touch dragging on the canvas.

## Addendum (2026-11-28): Full-Bleed HiDPI (`DPR ≤ 2×`) Canvas + Centered `1280×720` Safe Playfield

- **Update:** Switched `createGameConfig` from `Phaser.Scale.FIT` to `Phaser.Scale.NONE` with `zoom: 1 / getRenderDpr()` and DPR-scaled backing dimensions (`Math.round(cssWidth * dpr) × Math.round(cssHeight * dpr)`), synced via `ResizeObserver` on `.game-container` (cleaned up on `SHUTDOWN`). Wide mobile landscape phones (`19.5:9` / `20:9`, e.g. `844×390` and `915×412`) render crisp full-bleed park layers at up to `2×` physical resolution with zero pillarbox bars.
- **Safe Playfield Camera:** `Level1Scene` computes `computePlayfieldCamera(scale.width, scale.height, 1280, 720)` on `create()` and parent resize, applying `camera.setZoom(zoom)` and `camera.centerOn(640, 360)`. All gameplay entities, hitboxes, drop zones, and drag clamping remain in canonical `1280×720` logical coordinates while `bg_sky`, `bg_clouds`, `bg_trees_mid`, and `bg_grass_ground` extend dynamically across the bleed wings.
- **HiDPI Text:** `Phaser.Text` instances render with `resolution: getRenderDpr()` (capped at `≤ 2×` via `clampDpr`) for sharp legibility on budget and flagship phones alike.
