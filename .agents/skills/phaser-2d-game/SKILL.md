---
name: phaser-2d-game
description: Build and test mobile-first 2D browser games with Phaser 3, React, TypeScript, and Vite. Use when creating or modifying Phaser scenes, React-Phaser EventBus bridges, mobile touch drag-and-drop, tween-based character animations, WebAudio sound effects, or pure-TypeScript game systems.
---

# Phaser 3 + React Mobile 2D Game Skill

Use this skill whenever building or modifying gameplay scenes, React HUD overlays, touch interactions, animations, or game systems in **Eco Warriors**.

## 1. Strict Architecture Boundary

Keep responsibilities cleanly separated so game logic stays fast to test and React never fights the 60fps canvas:

- **`src/game/systems/` (Pure TypeScript):** Scoring, lives, timers, waste classification, progression, and i18n copy keys. **Zero Phaser or DOM imports.** Inject clock/RNG when needed so Vitest can test every rule deterministically.
- **`src/game/scenes/` (Phaser 3):** Rendering, parallax backgrounds, drag-and-drop input, tweens, particles, and WebAudio playback. Scenes read/mutate state through `systems/` and notify React via `EventBus`.
- **`src/components/` (React):** Menus, crisp HUD counters, dialogue overlays, completion screens, and the portrait rotate overlay. Never run `requestAnimationFrame` loops in React for gameplay.

## 2. React ↔ Phaser EventBus (StrictMode-Safe)

React 19 StrictMode mounts, unmounts, and remounts `useEffect` in development. Prevent duplicate canvases, boot races, and zombie listeners:

1. Define every cross-boundary event in `GameEventMap` inside `src/game/EventBus.ts`.
2. In `PhaserGame.tsx`, instantiate `new Phaser.Game(config)` inside `useEffect` and always return `() => { game.destroy(true); }`.
3. In React components, always return the unsubscribe function from `EventBus.on(...)` inside `useEffect`.
4. Guard async asset preload races: track the active React screen in a `useRef` so when Phaser emits `scene-ready`, React replays the intended level start instead of unconditionally resetting to `'menu'`.
5. In every Phaser `Scene`, store unsubscribe callbacks, clear `Map` registries and scene object refs, and cancel timers inside `this.events.once(Phaser.Scenes.Events.SHUTDOWN, ...)` so `scene.restart()` is idempotent.

## 3. Mobile Landscape Scaling & Viewport Hygiene

Target mobile phones in landscape (`1280×720` logical coordinates, `16:9`):

- Configure `scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }`.
- Keep `touch-action: none`, `overscroll-behavior: none`, and `user-select: none` on `html, body, #root` so dragging never scrolls or bounces the browser.
- Give full-screen React overlays and modals `overflow-y: auto; touch-action: pan-y;` so ultra-short landscape viewports (`< 340px` height with mobile browser chrome) never clip buttons.
- Respect `env(safe-area-inset-*)` on React HUD buttons and ensure interactive HUD controls are at least `44×44px`.
- Show `RotateOverlay` via CSS `@media (orientation: portrait) and (max-width: 900px)` rather than forcing orientation locks that iOS Safari ignores.

## 4. Generous Touch Drag-and-Drop Hitboxes

Children on 6-inch screens miss tiny sprites. Make dragging feel effortless:

- Pad interactive hit areas beyond the visual sprite (`setInteractive({ hitArea, hitAreaCallback, draggable: true })`) to at least `~96×96` logical px (`1280×720` space). For `Phaser.GameObjects.Container`, hit-testing adds `displayOrigin` (`width/2, height/2`), so pass `new Phaser.Geom.Rectangle(0, 0, size, size)` to center the hitbox.
- For drop zones that also need pointer clicks (e.g., tap-to-select fallback), pass `hitArea`, `hitAreaCallback`, `dropZone: true`, and `useHandCursor: true` in a **single** `setInteractive(...)` call — chaining `.setRectangleDropZone(...).setInteractive({ useHandCursor: true })` silently drops `useHandCursor`.
- On `dragstart`, lift the sprite slightly above the pointer (`y - 24` offset) and scale to `1.12` so a finger never hides the item. In `dragend` when `!dropped`, add a visual-position fallback checking whether the lifted sprite's `(x, y)` sits inside a drop zone so the lift offset never causes false bounce-backs.
- Track `activeDragPointerId` across `dragstart`/`drag`/`drop`/`dragend` so a second touch never hijacks or resets an active drag, and call `cancelActiveDrag()` on pause, `gameout`, and terminal states (timeout/win/loss) so sprites never freeze mid-air.
- Highlight the hovered bin on `dragenter` (scale `1.06` + subtle glow) and reset on `dragleave`.
- On invalid drop (outside any bin), tween smoothly back to the item's spawn slot (`Back.easeOut`, ~220ms) instead of snapping.
- Pair with the `touch-gestures` skill when auditing real mobile touch behavior.

## 5. Tween-Based Character Animation (No Sprite-Sheet Bloat)

Prefer **3–4 clean transparent character poses** (`idle`, `happy`, `thinking`, `oops`) animated with Phaser tweens over 20+ frame-by-frame sprite sheets:

- **Idle breathing:** Subtle `scaleY: 1.03` / `scaleX: 0.98`, `yoyo: true`, `repeat: -1`, `Sine.easeInOut` (~1400ms).
- **Positive reaction:** Swap texture to `happy`, trigger squash-and-stretch (`scaleX: 1.15, scaleY: 0.88` → `1.0`), emit a small burst of 8–12 star particles (avoid heavy particle counts on budget Android phones; guard delayed `emitter.destroy()` with `if (emitter.scene)`).
- **Gentle warning:** Swap to `oops`, soft horizontal shake (`±8px`, 2 repeats), show concise educational hint, then return to `idle`.
- Always stop or kill conflicting tweens (`this.tweens.killTweensOf(sprite)`) **and** store/cancel any `this.time.delayedCall(...)` pose-reset timer handle on every pose transition, level start/restart, mode switch, and `SHUTDOWN` so rapid actions never get clobbered back to `idle`.

## 6. Mobile WebAudio Unlock

iOS Safari and Android Chrome suspend `AudioContext` until a user gesture:

- Never assume audio plays on scene load; unlock `AudioContext` on the first `pointerdown` via both Phaser input **and** a `{ once: true, passive: true }` `window` `pointerdown` listener (removed on `SHUTDOWN`) so tapping React Home/Level Select buttons warms up audio before gameplay's first SFX.
- Provide a persistent React HUD mute button synced via `EventBus` and saved to `localStorage`.
- Keep SFX short (OGG/MP3/WebAudio synth) and lightweight for mobile data.

## 7. Testing Seams (Vitest + Playwright)

- **Unit tests (Vitest):** Test all `src/game/systems/*` and `EventBus` directly in Node. Fast, zero flakiness.
- **Browser tests (Playwright):** Verify canvas visibility, landscape/portrait `RotateOverlay`, React HUD ↔ Phaser `EventBus` transitions, and zero console errors at `844×390` (landscape) and `390×844` (portrait).
- Never assert on brittle raw pixel screenshots for game logic; assert on HUD state, `EventBus` transitions, and accessibility roles.
