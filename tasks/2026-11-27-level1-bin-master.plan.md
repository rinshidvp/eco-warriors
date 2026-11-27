# Implementation Plan: Eco Warriors MVP — Home, Level Select & Level 1 (Bin Master Challenge)

- **Date:** 2026-11-27
- **Requirements:** [2026-11-27-level1-bin-master.requirements.md](./2026-11-27-level1-bin-master.requirements.md)
- **Design:** [2026-11-27-level1-bin-master.design.md](./2026-11-27-level1-bin-master.design.md)
- **Domain Glossary:** [GLOSSARY.md](../GLOSSARY.md)
- **Waste & Child-Safety Rules:** [docs/WASTE_RULES.md](../docs/WASTE_RULES.md)
- **ADRs:** [ADR-0001](../docs/adr/0001-react-overlays-over-shared-phaser-canvas.md), [ADR-0002](../docs/adr/0002-programmatic-svg-assets-and-webaudio-sfx.md), [ADR-0003](../docs/adr/0003-lightweight-typed-i18n-and-versioned-localstorage.md)

---

## 1. Goal & Architecture Backbone

Deliver the playable **Eco Warriors MVP** (Home Screen, 5-level Level Select with Level 1 unlocked, and **Level 1: Bin Master Challenge**) as **5 vertical tracer-bullet slices** so the game remains runnable and playable after every step.

### Hard Layer Boundaries (from Design & ADR-0001)
1. **Pure Game Systems (`src/game/systems/`):** Zero Phaser, React, or DOM imports. Owns waste catalog/classification, scoring/stars, Level 1 state machine (timer, lives, 4-slot staggered wave queue), versioned `ProgressStore`, and typed `i18n`.
2. **Typed Bridge (`src/game/EventBus.ts`):** Strictly typed `GameEventMap` pub/sub (`TypedEventBus`). All cross-boundary communication between React and Phaser goes exclusively through this bridge.
3. **Phaser 3 Presentation (`src/game/scenes/`, `audio/`, `assets/`):** Owns the shared `1280×720` (`Phaser.Scale.FIT`) Kerala **Animated Park**, **Unni Kuttan** tween reactions, 4 waste bins, drag-and-drop + **Tap-to-Select Fallback**, star particles, and procedural WebAudio SFX.
4. **React UI Overlays (`src/App.tsx`, `src/components/`):** Owns Home Screen, Level Select, Level 1 HUD, Unni Kuttan educational hint toast, Pause Modal, Completion/Try Again Modal, and `RotateOverlay`.

---

## 2. Data Models & Public API Contracts

All schemas and contracts mirror [2026-11-27-level1-bin-master.design.md](./2026-11-27-level1-bin-master.design.md):

| Module | Key Exported Types & Signatures | Core Invariants |
|---|---|---|
| `src/game/systems/i18n/en.ts` & `index.ts` | `Locale = 'en' \| 'ml'`, `TranslationKey`, `t(key, params?, locale?): string` | Single source of truth for all UI/game copy; `{placeholder}` interpolation; child-safety rules enforced on `aa_battery`, `medicine_strip`, `glass_jar`. |
| `src/game/systems/wasteData.ts` | `BinId`, `WasteItemId`, `BinDefinition`, `WasteItemDefinition`, `BINS`, `WASTE_ITEMS`, `classifyWaste(itemId, targetBinId): boolean`, `getWasteItem(id)`, `getBin(id)` | Exactly 4 bins (`biodegradable`, `plastic`, `ewaste_hazardous`, `glass_metal`) and 10 items; `isChildSafetySensitive = true` on `aa_battery`, `medicine_strip`, `glass_jar`. |
| `src/game/systems/scoring.ts` | `StarRating = 0 \| 1 \| 2 \| 3`, `applyScoreDelta(currentScore, isCorrect): { nextScore, pointsDelta }`, `calculateStars({ won, lives, score }): StarRating` | `+10` correct, `-5` wrong clamped at `0`; `3★` (`won && lives === 3 && score >= 80`), `2★` (`won && (lives >= 2 \|\| score >= 60)`), `1★` (`won && lives >= 1`), `0★` (`!won`). |
| `src/game/systems/level1Engine.ts` | `Level1State`, `DropResult`, `ActiveSlotItem`, `RngFn`, `createLevel1State(rng?)`, `evaluateDrop(state, itemId, binId)`, `tickTimer(state, deltaSeconds?)`, `pauseLevel1(state)`, `resumeLevel1(state)`, `isTimerUrgent(state)` | Immutable transitions; deterministic Fisher-Yates shuffle via `rng`; 4 active slots refilled from 6-item queue on correct sort; **Bounce-Back** retains item in slot on wrong sort; pause freezes timer; terminal win/loss guards ignore late drops. |
| `src/game/systems/progress.ts` | `PROGRESS_STORAGE_KEY = 'eco_warriors_progress_v1'`, `StorageLike`, `PlayerProgressV1`, `LEVELS_CATALOG`, `ProgressStore` (`load`, `save`, `recordLevelWin`, `setSoundMuted`) | Monotonic `bestScore` & `bestStars`; recovers safely from null/throwing storage, invalid JSON, or mismatched version; 5-level catalog (L1 unlocked, L2–L5 locked). |
| `src/game/EventBus.ts` | `Level1HudSnapshot`, `GameEventMap`, `TypedEventBus`, `EventBus` | React → Phaser: `navigate-scene`, `level1-start`, `level1-pause`, `audio-mute-set`. Phaser → React: `scene-ready`, `level1-state`, `level1-feedback`, `level1-complete`. |
| `src/game/audio/SoundManager.ts` | `SfxName`, `SoundManager` (`unlock`, `setMuted`, `isMuted`, `play`) | Procedural WebAudio synthesis; zero external audio files; no-op when muted, locked, or `AudioContext` absent; unlocked on first `pointerdown`. |
| `src/game/assets/svgTextures.ts` | `TextureKey`, `SVG_TEXTURES` registry | Bundled SVG markup covering all 4 bins, 10 waste items, 4 Unni Kuttan poses (`idle`, `happy`, `thinking`, `oops`), park elements, and star particle. |

---

## 3. Orchestration Flow

1. **Boot & Menu Entry:** `App.tsx` mounts `<PhaserGame />` once → `BootScene` registers textures and launches `Level1Scene` in `mode: 'menu'` → `Level1Scene` emits `scene-ready` → `App.tsx` syncs `soundMuted` via `audio-mute-set` and renders `HomeScreen` over the live Kerala park.
2. **Start Level 1:** `HomeScreen` (Play) → `LevelSelectScreen` (Level 1) → `App.tsx` emits `navigate-scene { mode: 'level1' }` + `level1-start {}` → `Level1Scene` initializes `createLevel1State()`, spawns 4 items + 4 bins, starts 1s `TimeEvent`, emits `level1-state` → `App.tsx` shows `Level1Hud`.
3. **Sort Attempt (Drag or Tap-to-Select):** `Level1Scene` calls `evaluateDrop(state, itemId, binId)` → plays SFX + runs tween/particle/Unni Kuttan reaction → emits `level1-feedback` (drives `UnniDialogueOverlay`) and `level1-state` (updates `Level1Hud`).
4. **Pause / Resume:** `Level1Hud` Pause button → `App.tsx` emits `level1-pause { paused: true }` → `Level1Scene` calls `pauseLevel1`, freezes 1s timer, disables gameplay input, emits `level1-state` → `App.tsx` renders `PauseModal`.
5. **Completion (Win / Loss):** `level1Engine` transitions to `'won'` or `'lost'` → `Level1Scene` stops timer, disables input, plays `win`/`lose` SFX, emits `level1-complete` → `App.tsx` persists win via `ProgressStore.recordLevelWin(1, score, stars)` and renders `CompletionModal`.

---

## 4. Boundaries

### IN SCOPE
- All 5 pure modules under `src/game/systems/` (`i18n`, `wasteData`, `scoring`, `level1Engine`, `progress`) and their Vitest suites.
- Full MVP `GameEventMap` in `src/game/EventBus.ts`.
- `BootScene.ts` texture loading, `Level1Scene.ts` (dual `'menu'` / `'level1'` mode, drag-and-drop + tap-to-select, staggered waves, park parallax, Unni Kuttan tweens, star particles), `svgTextures.ts`, and `SoundManager.ts`.
- React UI overlays: `HomeScreen`, `LevelSelectScreen`, `Level1Hud`, `UnniDialogueOverlay`, `PauseModal`, `CompletionModal`, and `App.tsx` screen router.
- Mobile landscape CSS hygiene (`env(safe-area-inset-*)`, `≥44×44px` controls, urgent timer pulse) and updated Playwright mobile smoke suite (`tests/smoke.spec.ts`).

### OUT OF SCOPE
- Playable Levels 2–5 (locked `Coming Soon` cards only).
- Malayalam (`ml`) translation strings or language switcher UI.
- Sanitary Waste stream (deferred to Level 4: *Home Clean*).
- Backend accounts, leaderboards, cloud sync, or external raster/audio assets.
- React Testing Library / jsdom unit tests for React components.

### MUST NOT CHANGE
- `src/game/PhaserGame.tsx` StrictMode-safe mount/destroy lifecycle contract.
- `src/components/RotateOverlay.tsx` CSS media-query orientation behavior (`@media (orientation: portrait) and (max-width: 900px)`).
- `1280×720` logical coordinate space with `Phaser.Scale.FIT` + `CENTER_BOTH` in `src/game/config.ts`.
- Zero-Phaser / zero-DOM purity of `src/game/systems/*`.

### MUST FOLLOW
- Every user-facing string resolved through `t(key, params)` in `src/game/systems/i18n/en.ts`; child-safety rules in `docs/WASTE_RULES.md` Section 4 strictly enforced.
- Every `EventBus.on()` call returns its cleanup inside React `useEffect` or Phaser `Phaser.Scenes.Events.SHUTDOWN`.
- Always call `this.tweens.killTweensOf(target)` before starting a conflicting character/item reaction tween.
- Root React overlay layer uses `pointer-events: none` over the playable canvas; only interactive HUD controls and active modals use `pointer-events: auto`.

### Boundary Sanity Check
- Merging `lives` and `timer` into `level1Engine.ts` and merging `ParkBackdropScene` into `Level1Scene.ts` (dual `'menu'`/`'level1'` mode) cuts cleanly around domain concepts instead of fragmenting tightly coupled invariants.
- Expand–contract on `EventBus.ts` avoids breaking the existing Phase 0 shell during Slice 1 while cleanly removing `SandboxScene.ts` in Slice 2.

---

## 5. Pre-Decisions

1. **Decision:** How to migrate `EventBus.ts` from Phase 0 (`ui-ping`/`game-pong`) to MVP events without breaking Slice 1.
   - **Options:** (A) Delete `ui-ping`/`game-pong` in Slice 1 and temporarily stub `SandboxScene`/`App`, (B) Expand–contract: keep `ui-ping`/`game-pong` in Slice 1, remove them alongside `SandboxScene.ts` in Slice 2.
   - **Choice:** **B (Expand–Contract)**.
   - **Rationale:** Keeps `npm test` and `npm run test:e2e` 100% green at the end of Slice 1 with zero throwaway stub edits.

2. **Decision:** Where to place `HomeScreen`, `LevelSelectScreen`, `PauseModal`, and `UnniDialogueOverlay` across the 5 slices.
   - **Options:** (A) Put all screens in Slice 5, (B) Put Home/Level Select/Pause/Dialogue in Slice 3 alongside HUD + LocalStorage.
   - **Choice:** **B (Slice 3)**.
   - **Rationale:** Keeps Slice 2 focused strictly on playable Phaser drag/tap sorting mechanics while making Slice 3 a complete playable menu → HUD → pause → persistence loop.

3. **Decision:** How to render Slice 2 placeholder visuals before Slice 4 real SVG sprites arrive.
   - **Options:** (A) Phaser `Graphics`-generated runtime textures (`generateTexture`) keyed by the final `textureKey` names, (B) Separate placeholder classes replaced later.
   - **Choice:** **A (Runtime placeholder textures using final `textureKey`s)**.
   - **Rationale:** `Level1Scene.ts` uses the exact same `textureKey`s from `wasteData.ts` in Slice 2 and Slice 4, so upgrading to `svgTextures.ts` in `BootScene.ts` requires minimal scene churn.

4. **Decision:** How Playwright E2E verifies gameplay without brittle pixel assertions or test backdoors.
   - **Options:** (A) Expose `window.__debug` cheat to force wins in Playwright, (B) Keep Playwright strictly on real user-visible UI flows (`Home → Level Select → Level 1 → HUD → Pause/Resume → Mute` + `RotateOverlay`) and verify all 10-item win/loss/star edge cases in Vitest.
   - **Choice:** **B (No production debug backdoors)**.
   - **Rationale:** Keeps production code clean and places exhaustive state-machine coverage on the fastest, zero-flake Vitest seam.

5. **Decision:** Error handling for `localStorage` and `AudioContext` failures.
   - **Options:** (A) Throw on storage/audio errors, (B) Graceful degradation (in-memory fallback defaults in `ProgressStore`; silent no-op in `SoundManager`).
   - **Choice:** **B (Graceful degradation)**.
   - **Rationale:** Mobile WebViews, private browsing modes, and headless Playwright browsers frequently restrict storage or suspend `AudioContext`; the game must remain playable without console errors.

---

## 6. Testing Strategy & Public Test Seams

Two minimal, high-leverage seams (confirmed with user):

1. **Pure Systems & Bridge Seam — Vitest (`npm test`, Node, zero Phaser/DOM):**
   - `src/game/systems/__tests__/wasteData.test.ts` — 4 bins, 10 items, `classifyWaste` truth table, child-safety flags, all `TranslationKey`s exist in `en.ts`.
   - `src/game/systems/__tests__/scoring.test.ts` — `+10`, `-5` clamped at `0`, `pointsDelta`, `3★/2★/1★/0★` boundary cases.
   - `src/game/systems/__tests__/level1Engine.test.ts` — deterministic seeded shuffle, 4 active slots + 6 queued, correct sort refills exact vacated slot, wrong sort bounces back (item stays active, `-1` life, `-5` clamped score, child-safety hint key), pause freezes timer, timeout loss, 0-lives loss, win after 10 items, ignored drops after terminal state.
   - `src/game/systems/__tests__/progress.test.ts` — `eco_warriors_progress_v1` round-trip via mock `StorageLike`, monotonic `bestScore`/`bestStars`, corrupted JSON & throwing storage recovery, 5-level catalog check.
   - `src/game/systems/__tests__/i18n.test.ts` — placeholder interpolation, child-safety copy audit (`aa_battery`, `medicine_strip`, `glass_jar`).
   - `src/game/__tests__/EventBus.test.ts` — typed event delivery, unsubscribe safety, `clear()`.
   - *(Slice 4)* `src/game/audio/__tests__/SoundManager.test.ts` (mock/absent `AudioContext`, mute gating) and `src/game/assets/__tests__/svgTextures.test.ts` (every `wasteData` `textureKey` + 4 Unni poses registered).
   - **Mocking rule:** Mock only external boundaries (`RngFn`, `StorageLike`, `AudioContext`). Never mock internal pure systems.

2. **Integrated Mobile App Seam — Playwright (`npm run test:e2e`, `tests/smoke.spec.ts`):**
   - Viewport `844×390` (landscape): Home Screen over visible canvas → Play → Level Select (5 cards, L2–L5 locked) → Level 1 → HUD (`01:00`/`60`, `3` lives, `0` score, `0 / 10`) → Pause freezes timer → Resume continues → Mute toggle → zero console errors.
   - Viewport `390×844` (portrait): `RotateOverlay` dialog visible.

---

## 7. Verification Checkpoints

| After Slice | Verify By | Fail Action |
|---|---|---|
| **Slice 1** | `npm test && npm run typecheck && npm run test:e2e` | Fix pure system invariants or type errors before building `Level1Scene`. |
| **Slice 2** | `npm test && npm run build && npm run test:e2e` + manual drag & tap-to-select check in `npm run dev` | Fix hitbox sizing, drag lift, or wave replenishment before adding HUD/timer. |
| **Slice 3** | `npm test && npm run build && npm run test:e2e` | Fix timer freeze, EventBus subscription leaks, or LocalStorage persistence before art/audio pass. |
| **Slice 4** | `npm test && npm run build && npm run test:e2e` | Fix SVG texture loading, tween conflicts, or WebAudio unlock before completion/polish. |
| **Slice 5** | `npm test && npm run typecheck && npm run build && npm run test:e2e` | Resolve any failing check or console error before marking MVP complete. |

---

## 8. Migration & Rollback Notes

- **Phase 0 → MVP Transition:** `SandboxScene.ts` and `ui-ping`/`game-pong` are kept intact during Slice 1 (expand) and removed in Slice 2 (contract) when `Level1Scene.ts` takes over `BootScene → Level1Scene`.
- **Persistence Compatibility:** `eco_warriors_progress_v1` is schema-versioned (`version: 1`); unknown versions or malformed JSON safely reset to defaults without crashing.

---

## 9. Acceptance Criteria

### Feature Verification (New Tests Proving MVP Works)
- [ ] All 4 bins and 10 Kerala waste items match `docs/WASTE_RULES.md`, with child-safety tips verified on `aa_battery`, `medicine_strip`, and `glass_jar`.
- [ ] `level1Engine.test.ts` proves `+10` correct, `-5` wrong clamped at `0`, bounce-back retention, 4-slot staggered wave refill through all 10 items, 60s countdown + pause freeze, timeout/0-lives loss, and `3★/2★/1★` thresholds.
- [ ] `progress.test.ts` proves monotonic `bestScore`/`bestStars` persistence and graceful recovery from corrupted/throwing storage.
- [ ] Both Drag-and-Drop (`≥96×96` hitbox, `y - 24` lift, `1.12` scale, bin hover glow, `Back.easeOut` return) and Tap-to-Select → Tap-Bin fallback work in `Level1Scene`.
- [ ] Real SVG sprites, Kerala park parallax, Unni Kuttan (`idle`/`thinking`/`happy`/`oops`) tweens, 10 star particles, and gesture-unlocked WebAudio SFX work with zero console errors.
- [ ] `CompletionModal` displays Win (`1★–3★`, score, best score, time left, eco-fact, Play Again / Level Select) and Loss (encouraging retry) states.

### Regression & Quality Checks
- [ ] `npm run typecheck` passes with zero errors and strict layer boundary adherence.
- [ ] `npm test` passes (all new + existing Vitest suites).
- [ ] `npm run build` succeeds cleanly.
- [ ] `npm run test:e2e` passes on both `844×390` (landscape) and `390×844` (portrait) with zero browser console errors.

---

## 10. Task Breakdown (5 Vertical Tracer-Bullet Slices)

### Dependency Graph

```text
Slice 1 (Pure systems + EventBus expand + unit tests)
   │
   ▼
Slice 2 (Level1Scene placeholder drag/tap into 4 bins + SandboxScene removal)
   │
   ▼
Slice 3 (Timer, lives, score HUD + Pause + Home/LevelSelect + LocalStorage)
   │
   ▼
Slice 4 (SVG sprites + Park parallax + Unni Kuttan tweens/particles + WebAudio)
   │
   ▼
Slice 5 (CompletionModal Win/Loss + Mobile polish + Full E2E verification)
```

---

### Slice 1: Pure Systems + Typed EventBus Expand + Unit Tests
- **Delivers:** All pure TypeScript domain systems (`i18n`, `wasteData`, `scoring`, `level1Engine`, `progress`) and their full Vitest suites, plus the MVP `GameEventMap` expanded in `EventBus.ts` (retaining `ui-ping`/`game-pong` temporarily so the existing shell stays green).
- **Files:**
  - Create: `src/game/systems/i18n/en.ts`, `src/game/systems/i18n/index.ts`, `src/game/systems/wasteData.ts`, `src/game/systems/scoring.ts`, `src/game/systems/level1Engine.ts`, `src/game/systems/progress.ts`
  - Create: `src/game/systems/__tests__/i18n.test.ts`, `src/game/systems/__tests__/wasteData.test.ts`, `src/game/systems/__tests__/scoring.test.ts`, `src/game/systems/__tests__/level1Engine.test.ts`, `src/game/systems/__tests__/progress.test.ts`
  - Modify: `src/game/EventBus.ts`
- **Blocked by:** none
- **Agent:** builder
- **Verify:** `npm test && npm run typecheck && npm run test:e2e`

### Slice 2: Draggable Placeholder Waste into 4 Bins (Playable Tracer Bullet)
- **Delivers:** Playable `Level1Scene` replacing `SandboxScene` with 4 color-coded placeholder bins and 4 active placeholder waste items in the `1280×720` layout; supports both generous-hitbox Drag-and-Drop (`≥96×96`, `y - 24` lift, `1.12` scale, bin hover glow, `Back.easeOut` bounce-back) and Tap-to-Select → Tap-Bin fallback, staggered wave replenishment through all 10 items, and contracted `EventBus.ts` (`ui-ping`/`game-pong` removed).
- **Files:**
  - Create: `src/game/scenes/Level1Scene.ts`
  - Modify: `src/game/scenes/BootScene.ts`, `src/game/config.ts`, `src/game/EventBus.ts`, `src/App.tsx`, `src/game/__tests__/EventBus.test.ts`, `tests/smoke.spec.ts`
  - Delete: `src/game/scenes/SandboxScene.ts`
- **Blocked by:** Slice 1
- **Agent:** builder
- **Verify:** `npm test && npm run build && npm run test:e2e`

### Slice 3: Timer, Lives, Score HUD + Pause + Home/Level Select + LocalStorage
- **Delivers:** Complete menu-to-gameplay loop with live 60s countdown timer, 3 lives, score, `Sorted: X / 10`, Pause modal (freezing timer and input), Unni Kuttan educational/child-safety hint toast, `HomeScreen`, `LevelSelectScreen` (5 cards, L1 unlocked with `bestScore`/`bestStars`, L2–L5 locked), and `ProgressStore` persistence (`eco_warriors_progress_v1`).
- **Files:**
  - Create: `src/components/HomeScreen.tsx`, `src/components/LevelSelectScreen.tsx`, `src/components/Level1Hud.tsx`, `src/components/PauseModal.tsx`, `src/components/UnniDialogueOverlay.tsx`
  - Modify: `src/App.tsx`, `src/game/scenes/Level1Scene.ts` (1s timer, `'menu'`/`'level1'` modes, pause handling), `src/styles/global.css`, `tests/smoke.spec.ts`
- **Blocked by:** Slice 2
- **Agent:** builder
- **Verify:** `npm test && npm run build && npm run test:e2e`

### Slice 4: Real SVG Sprites, Unni Kuttan Tween Reactions, Particles & WebAudio
- **Delivers:** Programmatic SVG textures (`svgTextures.ts`) loaded in `BootScene.ts` replacing placeholders, animated Kerala park parallax (drifting clouds, hills, swaying coconut palms), Unni Kuttan (`idle` breathing, `thinking`, `happy` squash-and-stretch + 10 star particles, `oops` horizontal shake), and procedural `SoundManager` unlocked on first `pointerdown` and synced with HUD Mute.
- **Files:**
  - Create: `src/game/assets/svgTextures.ts`, `src/game/audio/SoundManager.ts`, `src/game/assets/__tests__/svgTextures.test.ts`, `src/game/audio/__tests__/SoundManager.test.ts`
  - Modify: `src/game/scenes/BootScene.ts`, `src/game/scenes/Level1Scene.ts`
- **Blocked by:** Slice 3
- **Agent:** builder
- **Verify:** `npm test && npm run build && npm run test:e2e`

### Slice 5: Completion Screen + Mobile Polish & Full E2E Verification
- **Delivers:** `CompletionModal` (Win summary with `1★–3★`, final/best score, time remaining, Kerala eco-fact, Play Again / Level Select; Loss encouraging retry screen), mobile landscape polish (`env(safe-area-inset-*)`, `≥44×44px` interactive targets, urgent timer pulse at `≤10s`, pointer-events hygiene), and final Playwright landscape/portrait verification with zero console errors.
- **Files:**
  - Create: `src/components/CompletionModal.tsx`
  - Modify: `src/App.tsx`, `src/styles/global.css`, `tests/smoke.spec.ts`
- **Blocked by:** Slice 4
- **Agent:** builder
- **Verify:** `npm test && npm run typecheck && npm run build && npm run test:e2e`
