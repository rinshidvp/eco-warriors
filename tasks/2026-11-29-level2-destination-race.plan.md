# Implementation Plan: Eco Warriors — Level 2 (Destination Race)

- **Date:** 2026-11-29
- **Requirements:** [2026-11-29-level2-destination-race.requirements.md](./2026-11-29-level2-destination-race.requirements.md)
- **Design:** [2026-11-29-level2-destination-race.design.md](./2026-11-29-level2-destination-race.design.md)
- **Domain Glossary:** [GLOSSARY.md](../GLOSSARY.md)
- **Waste & Child-Safety Rules:** [docs/WASTE_RULES.md](../docs/WASTE_RULES.md)
- **ADRs:** [ADR-0001](../docs/adr/0001-react-overlays-over-shared-phaser-canvas.md), [ADR-0002](../docs/adr/0002-programmatic-svg-assets-and-webaudio-sfx.md), [ADR-0003](../docs/adr/0003-lightweight-typed-i18n-and-versioned-localstorage.md)

---

## 1. Goal & Architecture Backbone

Deliver **Level 2: Destination Race** (a 7-stop Kerala daily eco-habit road race where **Unni Kuttan** races the **Litter-Bug Scooter** from Home → School Bus → School → Home → Swap Shop Finish Line) plus the updated 5-level catalog and unlock flow across **5 vertical tracer-bullet slices**, keeping Level 1 and the build runnable and green after every slice.

### Hard Layer Boundaries (from Design & ADR-0001)
1. **Pure Domain Systems (`src/game/systems/`):** Zero Phaser, React, or DOM imports. Owns `rng.ts`, `level2Data.ts`, `level2Engine.ts`, `progress.ts` (`LEVELS_CATALOG` + `isLevelUnlocked`), and `i18n/en.ts`.
2. **Typed Event Bridge (`src/game/EventBus.ts`):** Single cross-framework pub/sub (`GameEventMap`) carrying navigation (`'menu' | 'level1' | 'level2'`), Level 1 events, Level 2 events, and audio mute sync.
3. **Phaser 3 Presentation (`src/game/scenes/`, `audio/`, `assets/`):** Single shared `Phaser.Game` canvas alternating between `Level1Scene` (`menu` / `level1`) and `Level2Scene` (`level2`). Reuses shared `viewportSync.ts` and `sharedSoundManager`, and loads 18 swap-ready programmatic SVG frames/layers (`level2SvgTextures.ts`) in `BootScene.ts`.
4. **React UI Shell (`src/App.tsx`, `src/components/`):** Owns `?unlockAll=1` URL parsing (read-only), `ProgressStore` persistence, `Level2Hud`, `Level2DecisionCard`, generalized `LevelSelectScreen`, `UnniDialogueOverlay`, `CompletionModal`, and reused-as-is `PauseModal` & `RotateOverlay`.

---

## 2. Data Models & Public API Contracts

All schemas and invariants mirror [2026-11-29-level2-destination-race.design.md](./2026-11-29-level2-destination-race.design.md):

| Module | Key Exported Types & Signatures | Core Invariants |
|---|---|---|
| `src/game/systems/rng.ts` | `RngFn = () => number`, `createSeededRng(seed: number): RngFn` | Deterministic PRNG shared by `level1Engine`, `level2Engine`, `Level1Scene`, and `Level2Scene`. |
| `src/game/systems/level2Data.ts` | `Level2StopId`, `Level2LandmarkId`, `Level2Choice`, `Level2StopDefinition`, `LEVEL2_STOPS`, `getLevel2Stop(stopId)` | Exactly 7 stops in daily-journey order (`brushing_tap` → `swap_shop_donate`), 1 eco (`isCorrect: true`) + 1 wasteful (`isCorrect: false`) choice each; every copy field is a compile-time `TranslationKey`. |
| `src/game/systems/level2Engine.ts` | `Level2Status`, `Level2PauseableStatus`, `Level2PaceMode`, `Level2ActiveStop`, `Level2State`, `Level2AdvanceResult`, `Level2ChoiceResult`, `createLevel2State(rng?)`, `advanceRaceSegment(state, deltaMs)`, `arriveAtNextStop(state)`, `submitLevel2Choice(state, stopId, choiceIndex)`, `resumeAfterFeedback(state)`, `completeRaceFinish(state)`, `pauseLevel2(state)`, `resumeLevel2(state)`, `calculateLevel2Stars(correctCount)`, `computeRacerVisualPositions(leadDelta, playfieldWidth?)` | Immutable pure transitions. Starts at `energy = 50`, `leadDelta = 0`, `score = 0`, `status = 'racing'`. Correct: `+15` pts, `+10` energy (clamped `≤ 100`), `leadDelta += 1.0`, `status = 'feedback_correct'`. Wrong: `+0` pts, `-15` energy (clamped `≥ 10`), `leadDelta -= 1.5`, `status = 'feedback_wrong'`. No early elimination on 3+ mistakes (all 7 stops always played). Finish: `won` iff `correctCount >= 5` (`leadDelta > 0`), `+5` win bonus (`max = 110`, `min win = 80`), stars `7→3★`, `6→2★`, `5→1★`, `≤4→0★`. Pause/resume preserves exact `pausedFrom`. |
| `src/game/systems/progress.ts` | `LevelId = 1 \| 2 \| 3 \| 4 \| 5`, `PlayableLevelId = 1 \| 2`, `LEVELS_CATALOG`, `isLevelUnlocked(levelId, progress, unlockAll?)` | L1 always unlocked; L2 unlocked iff `unlockAll === true` or `progress.levels[1]?.completed === true`; L3–L5 always locked (`Coming Soon`). `unlockAll` is strictly read-only and never persisted. Existing `recordLevelWin(2, score, stars)` persists monotonically under `eco_warriors_progress_v1.levels[2]`. |
| `src/game/systems/i18n/en.ts` | Updated `level.1..5.title/subtitle`, `levelSelect.completePrev`, all `level2.*` HUD, stop, choice, praise, eco-tip, and completion keys | Zero hardcoded display strings; positive, child-safe (ages 10–17), aligned with `docs/WASTE_RULES.md`. |
| `src/game/EventBus.ts` | `Level2HudSnapshot`, expanded `GameEventMap` (`navigate-scene` `'menu' \| 'level1' \| 'level2'`, `level2-start`, `level2-pause`, `level2-choice`, `level2-continue`, `level2-state`, `level2-feedback`, `level2-complete`) | Single statically typed bridge; `on()` returns idempotent unsubscribe; emitting with zero listeners is a no-op. |
| `src/game/scenes/viewportSync.ts` | `attachViewportSync(scene, onLayout): () => void` | Shared HiDPI (`clampDpr`) + `ResizeObserver` + `orientationchange` + `visualViewport` sync used by both `Level1Scene` and `Level2Scene`; `detach()` cleans up all listeners/timers on `SHUTDOWN`. |
| `src/game/audio/SoundManager.ts` | Expanded `SfxName` (`+ 'boost' \| 'sputter'`), exported `sharedSoundManager` | Single WebAudio instance shared across `Level1Scene` ↔ `Level2Scene` so gesture unlock persists across scene switches; silent no-op when muted/unsupported. |
| `src/game/assets/level2SvgTextures.ts` | `Level2TextureKey`, `LEVEL2_SVG_TEXTURES` (18 entries) | 6 Unni run frames, 4 Litter-Bug Scooter frames, 3 road/parallax layers (`l2_bg_hills`, `l2_bg_roadside`, `l2_road_tile`), 4 stop landmarks (`l2_stop_home/bus/school/swap_shop`), 1 `l2_finish_arch`. Swap-ready keys for future raster PNGs. |
| `src/components/CompletionModal.tsx` | Discriminated union `CompletionSummary` (`{ levelId: 1; ... } \| { levelId: 2; ... }`) | Shares modal chrome, stars, final/best score, eco-fact box, and CTAs; switches stat boxes and copy by `levelId`. |
| `src/components/UnniDialogueOverlay.tsx` | Generalized `UnniToastFeedback { kind: 'correct' \| 'wrong'; messageKey: TranslationKey; badgeText: string }` | Reused by Level 1 feedback and Level 2's ~1.6s non-blocking correct-choice Speed Boost praise toast (`role="status"`, `aria-live="polite"`). |

---

## 3. Orchestration Flow

1. **Catalog & Unlock Entry:** `App.tsx` reads `?unlockAll=1` once on mount (read-only) and passes `unlockAll` + `progress` to `LevelSelectScreen`, which calls `isLevelUnlocked(level.id, progress, unlockAll)`. Locked Level 2 shows `"Complete Level 1 to unlock"`; Levels 3–5 show `"Coming Soon"`.
2. **Scene Handoff (`Level1Scene` → `Level2Scene`):** Player selects Level 2 → `App.tsx` sets `screenRef = 'level2'`, clears overlays, and emits `navigate-scene { mode: 'level2' }` → `Level1Scene` calls `this.scene.start('Level2Scene')` (running full `SHUTDOWN` cleanup) → `Level2Scene.create()` attaches `viewportSync`, registers animations, binds `EventBus`, and emits `scene-ready { sceneKey: 'Level2Scene' }` → `App.tsx` emits `audio-mute-set` + `level2-start {}`.
3. **7-Stop Race Loop:** `Level2Scene.update()` steps `advanceRaceSegment(state, deltaMs)` while `status === 'racing'` and emits throttled `level2-state` (~10 Hz) for the HUD mini race bar.
   - **Stop Arrival:** Engine enters `'decision'` → road smoothly brakes to halt at stop landmark → `Level2Scene` emits `level2-state` with `activeStop` → React renders untimed `Level2DecisionCard`.
   - **Player Choice (Touch or Keyboard `1`/`2`/Arrows+`Enter`):** `Level2DecisionCard` → `App.tsx` emits `level2-choice { stopId, choiceIndex }` → `Level2Scene` calls `submitLevel2Choice`:
     - *Correct:* plays `'boost'` SFX + Unni `happy` + star/leaf trail + emits `level2-feedback` (`UnniDialogueOverlay` toast) → auto-resumes after ~1.6s via `resumeAfterFeedback`.
     - *Wrong:* plays `'sputter'` SFX + Unni `oops` + comic puff + emits `level2-feedback` → `Level2DecisionCard` switches in-place to blocking Eco-Tip until player taps **"Keep Racing →"** (`Enter`/`Space`) → `App.tsx` emits `level2-continue {}` → `Level2Scene` calls `resumeAfterFeedback`.
4. **Pause / Resume (`Level2Hud` button or `Escape` key):** `App.tsx` emits `level2-pause { paused }` → `Level2Scene` calls `pauseLevel2`/`resumeLevel2`, freezes/resumes road scrolling, Phaser anims/tweens, and the ~1.6s feedback timer → `App.tsx` shows/hides reused `PauseModal`.
5. **Finish & Persistence:** After Stop 7 resumes, segment 8 crosses `l2_finish_arch` → `completeRaceFinish` resolves `'won' | 'lost'` → `Level2Scene` plays `'win' | 'lose'` SFX + confetti burst (on win) and emits `level2-complete` (once per run) → `App.tsx` persists win via `ProgressStore.recordLevelWin(2, score, stars)` and renders generalized `CompletionModal`.
6. **Return to Menu / Restart:** **Restart / Play Again** emits `level2-start {}` directly in-place (zero scene teardown). **Level Select** emits `navigate-scene { mode: 'menu' }` → `Level2Scene` calls `this.scene.start('Level1Scene')` (full `SHUTDOWN` cleanup).

---

## 4. Boundaries

### IN SCOPE
- Pure systems: `rng.ts`, `level2Data.ts`, `level2Engine.ts`, updated `progress.ts` (`LEVELS_CATALOG` + `isLevelUnlocked`), updated `i18n/en.ts`, and Vitest suites (`level2Data.test.ts`, `level2Engine.test.ts`, updated `progress.test.ts`).
- Bridge & shared Phaser infra: expanded `EventBus.ts`, extracted `viewportSync.ts`, `sharedSoundManager` + `'boost'`/`'sputter'` SFX in `SoundManager.ts`, `Level1Scene.ts` adoption + `mode: 'level2'` handoff.
- Level 2 Phaser presentation: `level2SvgTextures.ts` (18 SVG frames/layers), `BootScene.ts` registration, `Level2Scene.ts` (5-layer parallax, 6-frame Unni run, 4-frame Scooter, landmarks, finish arch), `config.ts` registration.
- React UI: `Level2Hud.tsx`, `Level2DecisionCard.tsx`, generalized `LevelSelectScreen.tsx`, `UnniDialogueOverlay.tsx`, `CompletionModal.tsx`, `App.tsx` routing/persistence/`?unlockAll=1`/`Escape` pause, and mobile landscape CSS hygiene.
- Playwright mobile smoke test extensions in `tests/smoke.spec.ts` (landscape `844×390` + portrait `390×844`).

### OUT OF SCOPE
- Playable Levels 3–5 (`Fox & Grapes`, `Home Clean Challenge`, `Plastic Monster` remain locked `Coming Soon`).
- Illustrated raster PNG art pass for Level 2 (SVG keys are swap-ready for a future pass).
- Malayalam (`ml`) translations or language switcher UI.
- Per-stop countdown timers or manual steering/pedaling between stops.
- `Escape` key pause in Level 1 (scoped to Level 2 to leave Level 1 input untouched).
- Backend leaderboards, accounts, cloud sync, or React Testing Library / jsdom unit tests.

### MUST NOT CHANGE
- `src/game/PhaserGame.tsx` single-canvas StrictMode-safe mount/destroy lifecycle.
- `src/components/PauseModal.tsx` (reused as-is) and `src/components/RotateOverlay.tsx` (reused as-is).
- Level 1 gameplay mechanics, scoring, star thresholds, and `eco_warriors_progress_v1` schema compatibility.
- Zero-Phaser / zero-React / zero-DOM purity inside `src/game/systems/*`.

### MUST FOLLOW
- All visible text authored strictly as `TranslationKey` entries in `src/game/systems/i18n/en.ts` and aligned with `docs/WASTE_RULES.md`.
- Every `EventBus.on()` listener unsubscribed in React `useEffect` cleanup or Phaser `SHUTDOWN`.
- Guard `EventBus` handlers in `Level1Scene` and `Level2Scene` with `if (!this.scene.isActive()) return;` as defense-in-depth during scene transitions.
- Respect `env(safe-area-inset-*)`, `≥ 44×44px` touch targets, `pointer-events: none` on the overlay root, and `overflow-y: auto; touch-action: pan-y` on overlays for short viewports (`< 340px`).
- Guard delayed particle emitter cleanup with `if (emitter.scene)` to prevent post-shutdown crashes.

### Boundary Sanity Check
- Extracting `viewportSync.ts` and `sharedSoundManager` eliminates ~90 lines of duplicated DPR/ResizeObserver logic and preserves WebAudio gesture unlock across scene switches (2 real callers = real seam).
- Merging `Level2EcoTipModal` into `Level2DecisionCard.tsx` and keeping `level2Engine.ts` cohesive avoids modal remount flicker and keeps tightly coupled race invariants together.

---

## 5. Pre-Decisions

1. **Decision:** Locked Level 2 card hint copy on `LevelSelectScreen`.
   - **Options:** (A) Reuse `"Coming Soon"`, (B) Show `"Complete Level 1 to unlock"` (`levelSelect.completePrev`) on locked Level 2 while keeping `"Coming Soon"` on Levels 3–5.
   - **Choice:** **B**.
   - **Rationale:** Clearly teaches players how to unlock Level 2 without mislabeling it as unbuilt.
2. **Decision:** `Escape` key pause scope.
   - **Options:** (A) Level 2 only, (B) Both Level 1 and Level 2.
   - **Choice:** **A (Level 2 only)**.
   - **Rationale:** Satisfies Level 2 keyboard requirements while keeping Level 1 untouched.
3. **Decision:** Display of the `+5` finish-line win bonus in `CompletionModal`.
   - **Options:** (A) Fold into `Final Score` (`80–110`) keeping the 3-stat layout, (B) Add a 4th stat box.
   - **Choice:** **A (Fold into `Final Score`)**.
   - **Rationale:** Preserves clean landscape fit on short mobile viewports (`390px` height) and matches Level 1's layout.
4. **Decision:** Handling `navigate-scene` → `level2-start` ordering across `this.scene.start('Level2Scene')`.
   - **Options:** (A) Emit `level2-start` immediately after `navigate-scene`, (B) Wait for `scene-ready { sceneKey: 'Level2Scene' }` before emitting `audio-mute-set` + `level2-start` (and emit `level2-start` directly on in-place restart).
   - **Choice:** **B (`scene-ready` handshake)**.
   - **Rationale:** Prevents dropped start events on Phaser's async scene-manager tick while keeping restarts instant.
5. **Decision:** Playwright E2E test depth for Level 2.
   - **Options:** (A) Verify unlock (`?unlockAll=1`), HUD, Stop 1 decision + feedback + Pause/Resume + `RotateOverlay` (~5s), (B) Drive all 7 stops to `CompletionModal` (~25s).
   - **Choice:** **A (Stop 1 + feedback + Pause/Resume + `RotateOverlay`)**.
   - **Rationale:** Matches Level 1's fast, zero-flake mobile smoke style while placing exhaustive 7-stop win/loss/star/persistence coverage on the pure Vitest seam.
6. **Decision:** Error handling for blocked `localStorage`, blocked WebAudio, or invalid/duplicate inputs.
   - **Options:** (A) Throw errors, (B) Graceful degradation (in-memory `ProgressStore`, silent no-op `SoundManager`, engine returns `outcome: 'ignored'`, `completeEmitted` guard).
   - **Choice:** **B (Graceful degradation)**.
   - **Rationale:** Essential for mobile WebViews, private browsing, rapid child taps, and headless Playwright.

---

## 6. Testing Strategy & Public Test Seams (Confirmed)

Two minimal, high-leverage seams (no jsdom/RTL unit tests, no Phaser mocks, no `window.__debug` backdoors):

1. **Pure Systems Seam — Vitest (`npm test`, Node, zero Phaser/DOM):**
   - `src/game/systems/__tests__/level2Data.test.ts` — 7 stops, canonical order, 1 eco + 1 wasteful choice per stop, every `TranslationKey` resolves in `en.ts`.
   - `src/game/systems/__tests__/level2Engine.test.ts` — initial state, deterministic `RngFn` choice shuffle, `advanceRaceSegment` progression & transitions, correct (`+15`, `+10` clamp `100`, `+1.0` lead, `feedback_correct`) & wrong (`+0`, `-15` clamp `10`, `-1.5` lead, `feedback_wrong`, waits for `resumeAfterFeedback`), no early elimination on 3+ mistakes, win/loss & star boundaries (`7/7→3★/110`, `6/7→2★/95`, `5/7→1★/80`, `4/7→0★/60/lost`), `computeRacerVisualPositions` parity, pause/resume across all 4 pauseable states, duplicate/invalid input returns `'ignored'`.
   - `src/game/systems/__tests__/progress.test.ts` — updated 5-level catalog titles, `isLevelUnlocked` before L1 win (`false`), after L1 win (`true`), with `unlockAll: true` (`true` for L1/L2, `false` for L3–L5, never persisted), monotonic `recordLevelWin(2, score, stars)`.
2. **Mobile E2E Seam — Playwright (`npm run test:e2e`):**
   - `tests/smoke.spec.ts` — existing Level 1 smoke test remains green + new Level 2 mobile smoke test (`844×390` landscape: updated 5-level names, L2 locked initially, `/?unlockAll=1` unlocks L2 → enters Level 2 → `Level2Hud` visible → Stop 1 `Level2DecisionCard` appears → choice + feedback works → Pause/Resume works → zero console errors; `390×844` portrait: `RotateOverlay` visible on Level 2).

---

## 7. Verification Checkpoints

| After Slice | Verify By | Fail Action |
|---|---|---|
| **Slice 1** | `npm test && npm run typecheck` | Fix pure engine/data/catalog/i18n bugs before touching Phaser or React. |
| **Slice 2** | `npm run typecheck && npm test && npm run test:e2e` (L1 smoke still green) | Fix `EventBus`, `viewportSync`, `SoundManager`, or `scene-ready` routing before building full `Level2Scene` or HUD. |
| **Slice 3** | `npm run typecheck && npm run build` + launch `/?unlockAll=1` → Level 2 | Fix SVG texture keys, parallax/animation errors, or `SHUTDOWN` leaks before integrating completion. |
| **Slice 4** | `npm run typecheck && npm run build` + interactive touch & keyboard check | Fix HUD layout, focus/keyboard shortcuts, or overlay scroll/safe-area issues before Slice 5. |
| **Slice 5** | `npm run typecheck && npm test && npm run build && npm run test:e2e` | Root-cause any regression, persistence bug, or console error before declaring done. |

---

## 8. Migration & Compatibility Notes

- **Progress Storage (`eco_warriors_progress_v1`):** Zero schema migration needed. Existing `PlayerProgressV1.levels` (`Record<number, LevelProgress>`) already supports `levels[2]` monotonically. Existing saved Level 1 progress automatically unlocks Level 2 on load.
- **Shared Component Generalization (`LevelSelectScreen`, `UnniDialogueOverlay`, `CompletionModal`):** Update callers in `App.tsx` atomically within each slice so Level 1 compiles and renders identically at every checkpoint.
- **Scene Prefactor (`Level1Scene.ts`):** Adopt `viewportSync.ts` and `sharedSoundManager` in Slice 2 while preserving 100% of Level 1 drag/tap/menu behavior, verified immediately by the existing Level 1 Playwright smoke test.

---

## 9. Acceptance Criteria

1. `npm test` passes with new feature tests in `level2Data.test.ts`, `level2Engine.test.ts`, and updated `progress.test.ts`, plus all existing Level 1 tests.
2. `npm run typecheck && npm run build` completes with zero TypeScript or bundler errors.
3. Level Select displays all 5 updated level names; Level 2 is locked until Level 1 is won (showing `"Complete Level 1 to unlock"`), unlocks automatically after a Level 1 win, and unlocks temporarily via `/?unlockAll=1` without writing to `localStorage`; Levels 3–5 remain locked (`Coming Soon`).
4. Level 2 plays all 7 Kerala stops with 60fps 5-layer road parallax, 6-frame Unni run cycle, 4-frame Litter-Bug Scooter, untimed decision cards, ~1.6s auto-resuming praise toast on correct choices, blocking `"Keep Racing →"` eco-tip on wrong choices, Pause/Resume (`Escape` + HUD button), and Boost/Sputter WebAudio SFX.
5. Crossing the Swap Shop finish arch resolves win (`≥ 5/7`, `1★–3★`, `80–110` pts) or loss (`≤ 4/7`, `0★`), displays the generalized `CompletionModal`, and persists Level 2 wins monotonically in `eco_warriors_progress_v1`.
6. `npm run test:e2e` passes both Level 1 and Level 2 mobile smoke tests (`844×390` landscape and `390×844` portrait) with zero console errors.

---

## 10. Vertical Task Breakdown

### Dependency Graph

```text
Slice 1 (Pure L2 Core, RNG, Catalog, i18n + Vitest)
   │
   ▼
Slice 2 (EventBus, viewportSync/SoundManager Prefactor, Multi-Level Routing + Bootable L2 Stub)
   │
   ├──────────────────────────┐
   ▼                          ▼
Slice 3 (Level2Scene:        Slice 4 (Level2Hud, 7-Stop
 18 SVG Frames, 5-Layer       Decision Card, Generalized
 Road, Unni vs Scooter)       Toast & Escape Pause)
   │                          │
   └────────────┬─────────────┘
                ▼
Slice 5 (Generalized CompletionModal, L2 Persistence & Playwright Mobile Smoke)
```

---

### Slice 1: Pure Level 2 Core, Shared RNG, Catalog & i18n
- **Delivers:** Complete, deterministic pure-TypeScript Level 2 data catalog (7 Kerala stops), state machine (`level2Engine.ts`), shared `rng.ts`, updated 5-level catalog + `isLevelUnlocked` helper, and all typed `en.ts` copy—fully verified in Vitest with zero Phaser/DOM dependencies.
- **Files:**
  - Create: `src/game/systems/rng.ts`, `src/game/systems/level2Data.ts`, `src/game/systems/level2Engine.ts`, `src/game/systems/__tests__/level2Data.test.ts`, `src/game/systems/__tests__/level2Engine.test.ts`
  - Modify: `src/game/systems/level1Engine.ts` (import `RngFn` from `./rng`), `src/game/systems/progress.ts`, `src/game/systems/i18n/en.ts`, `src/game/systems/__tests__/progress.test.ts`
- **Blocked by:** none
- **Agent:** `builder`
- **Verify:** `npm test && npm run typecheck` passes (all new L2 tests + all existing L1 tests green).

### Slice 2: EventBus, Shared Viewport/Audio Prefactor & Multi-Level Routing
- **Delivers:** Typed Level 2 `EventBus` contract, extracted `viewportSync.ts` & `sharedSoundManager` (with `'boost'` and `'sputter'` SFX) adopted by `Level1Scene`, clean `Level1Scene` ↔ bootable `Level2Scene` stub handoff via `scene-ready`, generalized `LevelSelectScreen` (5 updated names + `isLevelUnlocked` + locked L2 hint), and `App.tsx` `?unlockAll=1` + `'level2'` screen routing.
- **Files:**
  - Create: `src/game/scenes/viewportSync.ts`, `src/game/scenes/Level2Scene.ts` (minimal bootable stub emitting `scene-ready` and handling `navigate-scene` back to menu)
  - Modify: `src/game/EventBus.ts`, `src/game/audio/SoundManager.ts`, `src/game/config.ts`, `src/game/scenes/Level1Scene.ts`, `src/components/LevelSelectScreen.tsx`, `src/App.tsx`
- **Blocked by:** Slice 1
- **Agent:** `builder`
- **Verify:** `npm run typecheck && npm test && npm run test:e2e` (existing L1 smoke stays green; `/?unlockAll=1` unlocks Level 2 and routes cleanly into/out of `Level2Scene`).

### Slice 3: Full `Level2Scene` (5-Layer Kerala Road, Multi-Frame SVG Anims, Landmarks & Finish Arch)
- **Delivers:** 18 swap-ready programmatic SVG frames/layers registered in `BootScene`, full 60fps `Level2Scene` with 5-layer road parallax, 6-frame Unni Kuttan run cycle, 4-frame Litter-Bug Scooter cycle, ease-in/out stop braking, landmark & Swap Shop finish arch slides, boost/sputter SFX + particle trails, `level2Engine` integration, throttled `level2-state` (~10 Hz), `level2-feedback`, `level2-complete`, and full `SHUTDOWN` cleanup.
- **Files:**
  - Create: `src/game/assets/level2SvgTextures.ts`
  - Modify: `src/game/scenes/BootScene.ts`, `src/game/scenes/Level2Scene.ts`
- **Blocked by:** Slice 2 *(parallel-safe with Slice 4)*
- **Agent:** `builder`
- **Verify:** `npm run typecheck && npm run build` passes; launching Level 2 via `/?unlockAll=1` animates the 5-layer road and racers and halts cleanly at Stop 1.

### Slice 4: Level 2 React HUD, 7-Stop Decision Card & Generalized Praise Toast
- **Delivers:** Responsive landscape `Level2Hud` (Pause, Mute, Stop `X / 7`, mini race bar, color+label Energy bar, Score), accessible `Level2DecisionCard` (untimed 2-choice dialog + in-place blocking wrong-choice Eco-Tip + `1`/`2`, `ArrowLeft`/`ArrowRight`, `Enter`/`Space` keyboard controls), generalized `UnniDialogueOverlay` (reused by L1 and L2's ~1.6s Speed Boost praise toast), `PauseModal` + `Escape` key pause wiring in `App.tsx`, and mobile safe-area/short-viewport CSS.
- **Files:**
  - Create: `src/components/Level2Hud.tsx`, `src/components/Level2DecisionCard.tsx`
  - Modify: `src/components/UnniDialogueOverlay.tsx`, `src/App.tsx`, `src/styles.css`
- **Blocked by:** Slice 2 *(parallel-safe with Slice 3)*
- **Agent:** `builder`
- **Verify:** `npm run typecheck && npm run build` passes; combined with Slice 3, a full 7-stop run is playable end-to-end via mobile touch and keyboard.

### Slice 5: CompletionModal Generalization, Persistence & Playwright Mobile Smoke Suite
- **Delivers:** Generalized `CompletionModal` supporting both Level 1 and Level 2 via discriminated union `CompletionSummary`, Level 2 win persistence via `ProgressStore.recordLevelWin(2, score, stars)` in `App.tsx`, and extended Playwright mobile smoke tests covering Level 2 landscape (`844×390`: updated 5-level names, locked L2, `/?unlockAll=1`, HUD, Stop 1 decision + feedback, Pause/Resume, zero console errors) and portrait (`390×844`: `RotateOverlay`).
- **Files:**
  - Modify: `src/components/CompletionModal.tsx`, `src/App.tsx`, `tests/smoke.spec.ts`
- **Blocked by:** Slices 3 & 4
- **Agent:** `builder`
- **Verify:** `npm run typecheck && npm test && npm run build && npm run test:e2e` all pass with zero console errors.
