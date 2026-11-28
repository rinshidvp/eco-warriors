# Implementation Plan: Mobile Visual Polish, Full-Bleed Background & Child-Friendly Feedback

- **Date:** 2026-11-28
- **Requirements:** [2026-11-28-mobile-visual-polish.requirements.md](./2026-11-28-mobile-visual-polish.requirements.md)
- **Predecessor Plan:** [2026-11-27-level1-bin-master.plan.md](./2026-11-27-level1-bin-master.plan.md)
- **Waste & Child-Safety Rules:** [docs/WASTE_RULES.md](../docs/WASTE_RULES.md)
- **Baseline Architecture:** [ADR-0001](../docs/adr/0001-react-overlays-over-shared-phaser-canvas.md) (extended with `Phaser.Scale.RESIZE` + centered `1280×720` safe playfield addendum)

---

## 1. Goal & Architecture Backbone

Eliminate mobile pillarbox bars on wide landscape phones (`19.5:9` / `20:9`), make canvas basket and waste-item labels crisp and kid-readable on 6-inch screens, and elevate ages **6–12** game feel with playful bin/character animations and warmer, streak-aware educational feedback — delivered as **3 independent, verifiable vertical tracer-bullet slices**.

### Hard Layer Boundaries (`.agents/skills/phaser-2d-game/SKILL.md` & ADR-0001)
1. **Pure Game Systems (`src/game/systems/`):** Zero Phaser, React, or DOM imports. Owns deterministic viewport/camera layout math (`viewportLayout.ts`), Level 1 streak & category-praise state transitions (`level1Engine.ts`), and typed English copy with mandatory child-safety rules (`i18n/en.ts`).
2. **Typed Bridge (`src/game/EventBus.ts`):** Unchanged `GameEventMap`. `level1-feedback` already carries `{ kind, itemId, binId, messageKey, pointsDelta }`.
3. **Phaser 3 Presentation (`src/game/config.ts`, `src/game/scenes/Level1Scene.ts`):** Owns `Phaser.Scale.RESIZE` + DPR-capped (`≤ 2×`) backing resolution, centered `1280×720` safe playfield camera, full-bleed `TileSprite` park layers, HiDPI rounded pill labels, bin/Unni tweens, and floating bin popups.
4. **React UI Overlays (`src/components/UnniDialogueOverlay.tsx`, `src/styles/global.css`):** Owns the `💡` / `+10` / `-5` feedback badge, speech-bubble tail, and reduced-motion-safe pop-in animation.

---

## 2. Data Models & Public API Contracts

| Module | Key Exported Types & Signatures | Core Invariants |
|---|---|---|
| `src/game/systems/viewportLayout.ts` *(New)* | `MAX_RENDER_DPR = 2`, `BLEED_MARGIN_PX = 64`, `PlayfieldCameraLayout` (`zoom`, `viewWidth`, `viewHeight`, `centerX`, `centerY`), `clampDpr(rawDpr?: number): number`, `computePlayfieldCamera(viewportWidth, viewportHeight, logicalWidth?, logicalHeight?): PlayfieldCameraLayout`, `projectLogicalToViewport(lx, ly, viewportWidth, viewportHeight, logicalWidth?, logicalHeight?): { x: number; y: number }` | Pure math (zero Phaser/DOM imports); `clampDpr` clamps invalid/NaN/≤0 values to `1` and caps at `2`; `zoom = Math.min(viewportWidth / logicalWidth, viewportHeight / logicalHeight)`; `viewWidth >= logicalWidth + BLEED_MARGIN_PX` and `viewHeight >= logicalHeight + BLEED_MARGIN_PX` to prevent sub-pixel edge seams; `projectLogicalToViewport` maps `16:9` coordinates 1:1 with zero offset. |
| `src/game/config.ts` | `GAME_WIDTH = 1280`, `GAME_HEIGHT = 720`, `getRenderDpr(): number`, `createGameConfig(parent: HTMLElement): Phaser.Types.Core.GameConfig` | Switches `scale.mode` from `Phaser.Scale.FIT` to `Phaser.Scale.RESIZE` filling `100% × 100%` of `.game-container` with DPR capped at `≤ 2×` so zero pillarbox/letterbox bars appear. |
| `src/game/systems/level1Engine.ts` | Extends `Level1State` with `readonly streak: number`; preserves `createLevel1State`, `evaluateDrop`, `tickTimer`, `pauseLevel1`, `resumeLevel1`, `isTimerUrgent` | `streak` starts at `0`, increments by `+1` on every correct drop, resets to `0` on any wrong drop. Correct-drop `feedbackKey` returns `praise.streak3` / `praise.streak5` / `praise.streak10` when `streak` hits `3`, `5`, or `10`; otherwise returns category-aware praise (`praise.biodegradable`, `praise.plastic`, `praise.ewaste_hazardous`, `praise.glass_metal`). |
| `src/game/systems/i18n/en.ts` | Adds `praise.biodegradable`, `praise.plastic`, `praise.ewaste_hazardous`, `praise.glass_metal`, `praise.streak3`, `praise.streak5`, `praise.streak10`; refines all 10 `item.*.hint` strings | All 10 hints are concise (1–2 kid-friendly sentences, ~10–18 words). Child-safety invariants strictly preserved: `aa_battery` (adult help + never touch leaking cells), `medicine_strip` (adult help + never open/swallow/flush), `glass_jar` (adult help + never touch broken glass with bare hands). |
| `src/game/scenes/Level1Scene.ts` | Internal presentation methods: `applyViewportLayout(width, height)`, `createRoundedLabelPill(...)`, `playBinGulp(bin)`, `playBinWiggle(bin)`, `spawnBinPopup(x, y, kind)`, enhanced `playUnniHappy()` & `setUnniThinking()` | Centered `1280×720` camera updated on `create()` and `scale.on('resize', ...)`, cleaned up on `SHUTDOWN`. All `Phaser.Text` created with `resolution: getRenderDpr()`. Every reaction tween calls `killTweensOf` and restores exact anchor (`x`, `y`, `angle`, `scale`). Drag clamping remains inside safe playfield (`44..1236`, `64..684`). |
| `src/components/UnniDialogueOverlay.tsx` | Unchanged props `{ locale: Locale; feedback: GameEventMap['level1-feedback'] }` | Badge displays `+{pointsDelta}` when `> 0`, `{pointsDelta}` when `< 0`, and `💡` when `pointsDelta === 0` (never literal `"0"`). |

---

## 3. Orchestration Flow

### A. Full-Bleed Resize & Safe Playfield Flow (Slice 1)
1. `PhaserGame.tsx` creates `Phaser.Game(createGameConfig(container))` in `Phaser.Scale.RESIZE` mode with DPR capped at `≤ 2×`.
2. `Level1Scene.create()` builds park layers (`bg_sky` stretched cover; `bg_clouds`, `bg_trees_mid`, `bg_grass_ground` as `TileSprite`s) and registers `this.scale.on('resize', this.handleResize, this)`.
3. On initial `create()` and every `resize` event, `Level1Scene` calls `computePlayfieldCamera(width, height, GAME_WIDTH, GAME_HEIGHT)` → applies `camera.setZoom(zoom)` and `camera.centerOn(640, 360)` → resizes park layers to `viewWidth × viewHeight` (aligning tile origins so center `1280px` framing matches `16:9` while bleed wings extend cleanly on `19.5:9` / `20:9`).
4. Gameplay coordinates (`UNNI_X`, `SLOT_COORDS`, `BIN_X_POSITIONS`, drop zones, drag clamping) remain unchanged in `1280×720` logical space; `SHUTDOWN` removes the `resize` listener.

### B. Crisp Rounded Pill Badges Flow (Slice 2)
1. In `createBins()` and `spawnWasteItem()`, `Level1Scene` creates HiDPI `Phaser.Text` (`resolution: getRenderDpr()`, `22px` bold for bins, `18px` bold for items).
2. Immediately after measuring `label.width` and `label.height`, `Level1Scene` draws a `Phaser.GameObjects.Graphics` rounded pill (`fillRoundedRect` + `strokeRoundedRect`) behind the text inside the bin/item container, sized dynamically with comfortable horizontal/vertical padding and bin-colored (`accentHex`) or high-contrast white borders.

### C. Sort Attempt Feedback & Animation Flow (Slice 3)
1. Player drags (with existing `y - 24` lift, `1.12` scale, bin hover anticipation glow, and `setUnniThinking()` curious bob/tilt) or tap-selects an item into a bin.
2. `Level1Scene.handleSortAttempt()` calls `evaluateDrop(state, itemId, binId)` in pure `level1Engine.ts`.
3. **On `'correct'`:** `level1Engine` increments `streak` and selects either a streak cheer (`3`/`5`/`10`) or category-aware praise key → `Level1Scene` runs item absorb tween, `playBinGulp(bin)` squash-and-stretch, 10-star burst, `spawnBinPopup(bin.x, bin.y - 95, 'correct')` (`+10!`), and `playUnniHappy()` (squash-and-stretch + joyful hop) → emits `level1-feedback` + `level1-state`.
4. **On `'wrong'`:** `level1Engine` resets `streak` to `0` and returns the item's shortened kid-friendly `hintKey` → `Level1Scene` runs `returnItemToSlot(entry)` (`Back.easeOut`), `playBinWiggle(bin)` (`±6px` reset cleanly to exact `x`), `spawnBinPopup(bin.x, bin.y - 95, 'wrong')` (`Oops!`), and `playUnniOops()` → emits `level1-feedback` + `level1-state`.
5. `UnniDialogueOverlay.tsx` renders the feedback toast with `+10` / `-5` / `💡` badge, downward-left speech-bubble tail, and reduced-motion-safe `180ms` CSS pop-in.

---

## 4. Boundaries

### IN SCOPE
- `src/game/systems/viewportLayout.ts` + `src/game/systems/__tests__/viewportLayout.test.ts`.
- `src/game/config.ts` (`Phaser.Scale.RESIZE` + DPR cap `≤ 2×`).
- `src/game/scenes/Level1Scene.ts` (centered `1280×720` safe camera + resize lifecycle, full-bleed `TileSprite` park layers, HiDPI rounded pill badges, bin gulp/wiggle, floating `+10!`/`Oops!` popups, Unni hop & thinking bob/tilt).
- `src/game/systems/level1Engine.ts` (`streak`, category praise, streak cheers) + `src/game/systems/__tests__/level1Engine.test.ts`.
- `src/game/systems/i18n/en.ts` (new praise/streak keys + warmer 1–2 line hints) + `src/game/systems/__tests__/i18n.test.ts`.
- `src/components/UnniDialogueOverlay.tsx` + `src/styles/global.css` (`💡` badge, speech-bubble tail, pop-in keyframe with `prefers-reduced-motion`).
- `docs/adr/0001-react-overlays-over-shared-phaser-canvas.md` (short addendum for `Phaser.Scale.RESIZE` + safe playfield).
- `tests/mobile-touch-polish.spec.ts` (centered-playfield `toScreen()` helper, full-bleed viewport checks on `1280×720` / `844×390` / `915×412`, `💡` badge assertion).

### OUT OF SCOPE
- DOM/React overlay labels for canvas bins or waste items (staying with HiDPI Phaser Canvas pills).
- Correct-bin glow teaching pulse on wrong drop, idle bobbing/drag tilt on waste items, toast duration change (keep `3500ms`), and wrong-drop SFX waveform change (keep existing `SoundManager`).
- Native `3×` DPR canvas backing buffers (capped at `2×` for budget Android 60fps).
- Playable Levels 2–5 or Malayalam (`ml`) UI strings.

### MUST NOT CHANGE
- `src/game/EventBus.ts` (`GameEventMap` contract remains unchanged).
- `src/game/PhaserGame.tsx` StrictMode-safe mount/destroy lifecycle.
- `src/components/RotateOverlay.tsx` portrait media-query behavior.
- Zero-Phaser / zero-DOM purity of `src/game/systems/*`.
- Mandatory child-safety rules in `docs/WASTE_RULES.md` §4 (`aa_battery`, `medicine_strip`, `glass_jar`).
- Generous touch drag-and-drop hitboxes (`ITEM_HIT_SIZE = 148`, `BIN_DROP_ZONE_WIDTH = 224`, `BIN_DROP_ZONE_HEIGHT = 250`, visual-position fallback, multi-touch pointer guard).

### MUST FOLLOW
- Every `Phaser.Scene` listener (`this.scale.on('resize', ...)`) and timer (`unniPoseTimer`, floating popup `delayedCall`/tween) must be cleaned up on `SHUTDOWN` and guarded with `if (obj.scene)` before `destroy()`.
- Always call `this.tweens.killTweensOf(target)` before conflicting bin/Unni tweens and restore exact anchor coordinates/angle so rapid drops never drift bin `x` or leave Unni tilted/elevated.
- Respect `env(safe-area-inset-*)` and `@media (prefers-reduced-motion: reduce)` in `src/styles/global.css`.

### Boundary Sanity Check
- Adding `viewportLayout.ts` in `src/game/systems/` solves the root need for deterministic camera/bleed math without coupling unit tests to Phaser's `ScaleManager`.
- Keeping `EventBus.ts` untouched avoids unnecessary cross-boundary churn while still allowing `UnniDialogueOverlay` to replace `"0"` with `💡` from `pointsDelta === 0`.

---

## 5. Pre-Decisions

1. **Decision:** Where to house safe-playfield camera zoom, bleed bounds, and DPR clamping math.
   - **Options:** (A) Inline inside `Level1Scene.ts`, (B) Extract to pure `src/game/systems/viewportLayout.ts`.
   - **Choice:** **B (`src/game/systems/viewportLayout.ts`)**.
   - **Rationale:** Keeps `Level1Scene.ts` focused on Phaser rendering while letting Vitest exhaustively test `16:9`, `19.5:9`, `20:9`, and DPR edge cases (`NaN`, `0`, `1`, `2`, `3`) in milliseconds.

2. **Decision:** How to handle `bg_trees_mid` and `bg_grass_ground` horizontal extension on `19.5:9` / `20:9` phones.
   - **Options:** (A) Stretch fixed `Image`s (distorts coconut palms), (B) Convert to `TileSprite`s spanning `viewWidth` with tile alignment anchored to center `1280px`.
   - **Choice:** **B (`TileSprite`s)**.
   - **Rationale:** Zero horizontal distortion on palms/bushes and seamless edge-to-edge park extension across all wide aspect ratios.

3. **Decision:** How to render `💡` vs `-5` vs `+10` in `UnniDialogueOverlay` without modifying `EventBus.ts`.
   - **Options:** (A) Add a new `badgeText` field to `level1-feedback` in `EventBus.ts`, (B) Derive badge display in `UnniDialogueOverlay.tsx` directly from `feedback.pointsDelta` (`> 0` → `+10`, `< 0` → `-5`, `=== 0` → `💡`).
   - **Choice:** **B (Derive from `pointsDelta`)**.
   - **Rationale:** Zero `EventBus.ts` churn; `pointsDelta === 0` only occurs on a wrong drop when score is clamped at `0`.

4. **Decision:** How to handle rapid consecutive drops on bin wiggle / Unni hop tweens.
   - **Options:** (A) Let overlapping tweens accumulate relative offsets, (B) Store canonical `homeX` on each `BinVisual`, call `killTweensOf`, and reset exact `x`/`y`/`angle`/`scale` before starting each reaction tween and in `onComplete`.
   - **Choice:** **B (Canonical anchor + `killTweensOf`)**.
   - **Rationale:** Prevents bin horizontal drift or stuck Unni tilt/hop under fast child tapping/dragging.

5. **Decision:** Error handling for missing `window.devicePixelRatio` or zero-sized viewport resize events.
   - **Options:** (A) Throw on invalid dimensions, (B) Graceful fallback (`clampDpr` defaults to `1`; `computePlayfieldCamera` guards `<= 0` dimensions with `GAME_WIDTH`/`GAME_HEIGHT` fallback).
   - **Choice:** **B (Graceful fallback)**.
   - **Rationale:** Headless test environments and transient mobile orientation rotations can momentarily report `0` dimensions or undefined DPR.

---

## 6. Testing Strategy & Public Test Seams

Two minimal, high-leverage seams (confirmed with user):

1. **Pure Systems Seam — Vitest (`npm test`, Node, zero Phaser/DOM):**
   - `src/game/systems/__tests__/viewportLayout.test.ts` *(New)* — verifies `clampDpr()` (`undefined`/`0`/`1`/`2`/`3`), `computePlayfieldCamera()` for `1280×720` (`16:9`), `844×390` (`19.5:9`), `915×412` (`20:9`), and `projectLogicalToViewport()` symmetry.
   - `src/game/systems/__tests__/level1Engine.test.ts` *(Updated)* — verifies `streak` starts at `0`, increments on correct drops, resets to `0` on wrong drops, returns category-aware praise keys on normal correct drops, and returns `praise.streak3`, `praise.streak5`, and `praise.streak10` at exact milestones.
   - `src/game/systems/__tests__/i18n.test.ts` *(Updated)* — verifies all new praise/streak keys resolve to non-empty strings in `en.ts` and that all 3 child-safety hints (`aa_battery`, `medicine_strip`, `glass_jar`) still enforce adult-help / no-leaking-touch / no-open-swallow-flush / no-bare-hands rules.
   - **Mocking rule:** Mock only `RngFn` in `level1Engine` tests; zero mocking of internal pure systems.

2. **Integrated Mobile App Seam — Playwright (`npm run test:e2e`):**
   - `tests/mobile-touch-polish.spec.ts` *(Updated)* & `tests/smoke.spec.ts` — verifies across `1280×720`, `844×390`, and `915×412`:
     - Canvas fills `100%` of viewport width and height (`canvasLeft === 0`, zero right/bottom gaps, zero pillarbox bars).
     - Centered-playfield `toScreen(lx, ly)` projection succeeds for center drag-and-drop, fat-finger (`+32, +32`) drag-and-drop, and tap-to-select → tap-bin with zero page scroll and zero HUD/toast-to-bin overlap.
     - Wrong drop at `0` points displays `💡` (never `"0"`) inside `[data-testid="unni-dialogue"]`.
     - Zero console errors and zero page errors.

---

## 7. Verification Checkpoints

| After Slice | Verify By | Fail Action |
|---|---|---|
| **Slice 1** | `npm test && npm run build && npm run test:e2e` | Fix camera zoom/bleed alignment, resize cleanup, or `toScreen()` projection before changing labels. |
| **Slice 2** | `npm test && npm run build && npm run test:e2e` + live viewport screenshot spot-check at `844×390` | Fix pill padding, DPR resolution, or adjacent label spacing before adding animations. |
| **Slice 3** | `npm test && npm run typecheck && npm run build && npm run test:e2e` + visual spot-check | Resolve any tween drift, child-safety copy regression, `💡` badge failure, or console error before completion. |

---

## 8. Migration & Rollback Notes

- **`Phaser.Scale.FIT` → `Phaser.Scale.RESIZE` (Two-Way Door):** Contained to `src/game/config.ts`, `Level1Scene.applyViewportLayout()`, and `tests/mobile-touch-polish.spec.ts`. Reverting to `FIT` restores prior behavior with zero data/state migration.
- **i18n Keys:** Existing `praise.great` / `praise.awesome` / `praise.spotOn` keys can be retained or cleanly replaced only if unused anywhere else (check all references before removing). `LocalStorage` schema (`eco_warriors_progress_v1`) is unaffected.

---

## 9. Acceptance Criteria

### Feature Verification (New Tests Proving Feature Works)
- [ ] `viewportLayout.test.ts` proves DPR cap `≤ 2×` and centered `1280×720` safe-playfield camera zoom + bleed dimensions on `16:9`, `19.5:9`, and `20:9`.
- [ ] `mobile-touch-polish.spec.ts` proves full-bleed canvas (`canvasLeft === 0`, zero right/bottom gaps) across `1280×720`, `844×390`, and `915×412` while drag-and-drop (center + fat-finger) and tap-to-select continue passing.
- [ ] Visual spot-check on `844×390` confirms crisp HiDPI rounded pill badges (`22px` bin labels, `18px` item labels) with zero clipping on `"Expired Medicine Strip"` and `"Plastic Water Bottle"`, and seamless full-bleed sky/clouds/trees/grass.
- [ ] `level1Engine.test.ts` proves `streak` increment/reset, category-aware praise keys, and streak cheers at `3`, `5`, and `10`.
- [ ] `i18n.test.ts` proves all new praise/streak keys exist and all 3 child-safety hints (`aa_battery`, `medicine_strip`, `glass_jar`) preserve mandatory adult-help / safety rules.
- [ ] `mobile-touch-polish.spec.ts` proves a wrong drop at `0` points displays `💡` (never `"0"`) in `[data-testid="unni-dialogue"]`.
- [ ] Bin gulp, bin wiggle, floating `+10!`/`Oops!` popup, Unni hop/thinking bob, and speech-bubble tail/pop-in render smoothly with zero tween drift and respect `prefers-reduced-motion`.

### Regression & Quality Checks
- [ ] `npm run typecheck` passes with zero errors and strict layer boundaries (`src/game/systems/` has zero Phaser/DOM imports).
- [ ] `npm test` passes (all new + existing Vitest suites).
- [ ] `npm run build` succeeds cleanly.
- [ ] `npm run test:e2e` passes across desktop and mobile viewports with zero console/page errors.

---

## 10. Task Breakdown (3 Vertical Tracer-Bullet Slices)

### Dependency Graph

```text
Slice 1 (Full-bleed RESIZE scaling + centered 1280×720 safe playfield + ADR addendum)
   │
   ▼
Slice 2 (HiDPI DPR≤2 text + auto-sized high-contrast rounded bin & item pill badges)
   │
   ▼
Slice 3 (Playful bin/Unni animations + floating popups + streak/category praise + UnniDialogueOverlay polish)
```

---

### Slice 1: Dynamic Full-Bleed Background Scaling (`16:9` → `20:9`)
- **Delivers:** Full-bleed `Phaser.Scale.RESIZE` canvas (zero pillarbox bars on `19.5:9`/`20:9` phones) with DPR cap `≤ 2×`, centered `1280×720` safe playfield camera, dynamic `TileSprite` park layers (`bg_clouds`, `bg_trees_mid`, `bg_grass_ground`) + stretched `bg_sky`, safe-playfield drag clamping, `SHUTDOWN` resize cleanup, ADR-0001 addendum, pure `viewportLayout.ts` unit tests, and updated full-bleed Playwright projection/assertions.
- **Files:**
  - Create: `src/game/systems/viewportLayout.ts`, `src/game/systems/__tests__/viewportLayout.test.ts`
  - Modify: `src/game/config.ts`, `src/game/scenes/Level1Scene.ts`, `docs/adr/0001-react-overlays-over-shared-phaser-canvas.md`, `tests/mobile-touch-polish.spec.ts`
- **Blocked by:** none
- **Agent:** builder
- **Verify:** `npm test && npm run build && npm run test:e2e`

### Slice 2: Crisp, High-Contrast Kid-Readable Basket & Item Labels
- **Delivers:** HiDPI `resolution: getRenderDpr()` on all `Phaser.Text` instances, upgraded logical typography (`22px` bold bin labels, `18px` bold waste item labels), and dynamically auto-sized rounded `Graphics` pill badges (`fillRoundedRect` + `strokeRoundedRect`, bin `accentHex` borders, high-contrast item white borders) replacing fixed `180×30` and `138×24` rectangles so long labels never clip.
- **Files:**
  - Modify: `src/game/scenes/Level1Scene.ts`
- **Blocked by:** Slice 1
- **Agent:** builder
- **Verify:** `npm test && npm run build && npm run test:e2e` + live viewport screenshot spot-check at `844×390`

### Slice 3: Playful Child-Friendly Animations & Warmer Encouraging Feedback
- **Delivers:** Pure `level1Engine.ts` `streak` tracking with category-aware praise and `3`/`5`/`10` streak cheers; warmer, shorter 1–2 line ages 6–12 hints in `en.ts` preserving all child-safety rules; Phaser bin happy "gulp" squash-and-stretch, gentle "nope" wiggle, floating HiDPI `+10!`/`Oops!` bin popups, and Unni Kuttan joyful hop + thinking bob/tilt (building on existing pickup lift, hover anticipation glow, 10-star burst, and `Back.easeOut` bounce); `UnniDialogueOverlay` `💡` badge fix (never `"0"`), downward-left speech-bubble tail, and reduced-motion-safe pop-in animation; full Vitest + Playwright verification.
- **Files:**
  - Modify: `src/game/systems/level1Engine.ts`, `src/game/systems/i18n/en.ts`, `src/game/systems/__tests__/level1Engine.test.ts`, `src/game/systems/__tests__/i18n.test.ts`, `src/game/scenes/Level1Scene.ts`, `src/components/UnniDialogueOverlay.tsx`, `src/styles/global.css`, `tests/mobile-touch-polish.spec.ts`
- **Blocked by:** Slice 2
- **Agent:** builder
- **Verify:** `npm test && npm run typecheck && npm run build && npm run test:e2e`
