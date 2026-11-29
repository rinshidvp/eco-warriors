# Software Design: Eco Warriors — Level 2 (Destination Race)

- **Date:** 2026-11-29
- **Requirements:** [2026-11-29-level2-destination-race.requirements.md](./2026-11-29-level2-destination-race.requirements.md)
- **Domain Glossary:** [GLOSSARY.md](../GLOSSARY.md)
- **Educational Rules:** [docs/WASTE_RULES.md](../docs/WASTE_RULES.md)
- **ADRs:** [ADR-0001](../docs/adr/0001-react-overlays-over-shared-phaser-canvas.md), [ADR-0002](../docs/adr/0002-programmatic-svg-assets-and-webaudio-sfx.md), [ADR-0003](../docs/adr/0003-lightweight-typed-i18n-and-versioned-localstorage.md)
- **Related Design:** [Level 1 Design](./2026-11-27-level1-bin-master.design.md)

---

## 1. Normalized Problem Model

Stripping away framework and tooling choices, Level 2 (**Destination Race**) is a deterministic, 7-decision educational race overlaid on a shared interactive canvas that already hosts a menu backdrop and Level 1.

### User-Visible Outcomes
- Players see an updated 5-level catalog (**Bin Master Challenge**, **Destination Race**, **Fox & Grapes**, **Home Clean Challenge**, **Plastic Monster**).
- Level 2 unlocks automatically after completing Level 1 (or temporarily via `?unlockAll=1` for QA/classroom demos without mutating saved progress).
- Inside Level 2, **Unni Kuttan** and the playful **Litter-Bug Scooter** race along a scrolling Kerala road across 7 sequential daily-habit stops (Home → School Bus → School → Home → Swap Shop Finish Line).
- At each stop, the race halts (untimed) for a binary eco-habit choice; correct choices boost speed, energy, score, and race lead with brief praise; wrong choices present a blocking eco-tip that must be acknowledged before racing resumes with a brief sputter as the Rival pulls ahead.
- Every child completes all 7 stops (no early elimination); crossing the Swap Shop finish arch resolves win/loss, 0★–3★ rating, score, and monotonic persistence in `eco_warriors_progress_v1`.

### Actors & Callers
- **Child Player (ages 10–17, Kerala):** Interacts via mobile touch (`≥ 44×44px` buttons) or desktop keyboard (`1`/`2`, `ArrowLeft`/`ArrowRight`, `Enter`/`Space`, `Escape`).
- **Teacher / QA Evaluator:** Uses `?unlockAll=1` read-only bypass and deterministic seeded runs for demos and automated tests.
- **Automated Test Harnesses:** Vitest (pure Node, no DOM/Phaser) and Playwright (`844×390` landscape, `390×844` portrait).

### Primary Entities & State
- **Level Catalog & Unlock Policy:** 5 levels; L1 always unlocked, L2 unlocked by L1 completion or `?unlockAll=1`, L3–L5 locked (`Coming Soon`).
- **Stop Definition (7 immutable entries):** Stop ID, landmark, scenario prompt, 1 eco-friendly choice, 1 wasteful choice, praise/eco-tip copy keys.
- **Race Run State:** Status (`racing | decision | feedback_correct | feedback_wrong | paused | won | lost`), `pausedFrom`, stop index (`0..7`), `completedStops`, `score` (`0..110`), `energy` (`10..100`), `leadDelta` (`-10.5..+7.0`), `correctCount`, `mistakes`, `paceMode` (`cruise | boost | slow`), normalized segment & route progress (`0..1`), deterministic per-run shuffled choices, and star rating (`0..3`).
- **Shared Canvas Host:** Single Phaser game instance alternating cleanly between `Level1Scene` (`menu` / `level1`) and `Level2Scene` (`level2`) without unmounting or losing audio/viewport state.

### Core Business Rules & Invariants
1. **No Early Elimination:** All 7 stops are always played regardless of mistakes.
2. **Deterministic Win/Loss Parity:** Starting at `leadDelta = 0`, `+1.0` per correct and `-1.5` per wrong yields `leadDelta = 2.5 * correctCount - 10.5`. Therefore `leadDelta > 0` iff `correctCount >= 5`, guaranteeing visual race standing always matches the win/loss outcome.
3. **Energy Bounds:** Starts at `50%`; `+10%` on correct (clamped `≤ 100%`), `-15%` on wrong (clamped `≥ 10%`).
4. **Scoring & Stars:** `+15` per correct, `+0` per wrong, `+5` finish-line win bonus (`max = 110`, `min win = 80`). Stars: `7/7 → 3★`, `6/7 → 2★`, `5/7 → 1★`, `≤ 4/7 → 0★`.
5. **Untimed Decisions & Gated Wrong-Choice Tips:** Decisions have no countdown timer; wrong choices require explicit **"Keep Racing"** confirmation (`Enter`/`Space` or tap) before racing resumes; correct choices auto-resume after ~1.6s.
6. **Left/Right Choice Randomization:** Choice display order is shuffled per run via injectable `RngFn` so children cannot memorize a side and tests remain deterministic.
7. **Pause Fidelity:** Pausing freezes road scrolling, tweens, animations, and feedback timers, and resumes to the exact pre-pause status (`racing`, `decision`, `feedback_correct`, or `feedback_wrong`).
8. **Zero Hardcoded Copy & Child-Safety Alignment:** Every visible string is a typed `TranslationKey` in `en.ts`, positive, age-appropriate, and aligned with `docs/WASTE_RULES.md`.

### Non-Functional Constraints
- Mobile-first landscape `1280×720` logical playfield with full-bleed HiDPI scaling (`DPR ≤ 2×`), `env(safe-area-inset-*)`, and `overflow-y: auto; touch-action: pan-y` on overlays for short viewports (`< 340px` height).
- 60fps canvas animations using lightweight programmatic SVG frame sequences (swap-ready texture keys for future raster PNGs).
- React 19 StrictMode safe (mount/unmount/remount idempotency) and zero Phaser/DOM imports inside `src/game/systems/`.

### Unknowns & Ambiguities
- Whether Level 2's Finish Line win bonus (`+5`) should be itemized separately in `CompletionModal` or folded into `Final Score` (assumed folded into `Final Score` with total `80–110`, matching Level 1's clean 3-stat layout).
- Whether `?unlockAll=1` should also unlock Levels 3–5 (requirements §1 explicitly scope L3–L5 as `Coming Soon` / out of scope, so `?unlockAll=1` unlocks playable levels only — L1 and L2).

---

## 2. Reusable Existing Pieces & Discovery Memo

### Reusable Existing Infrastructure
Before introducing any new abstraction, we reuse these proven seams:
- `src/game/EventBus.ts` — `TypedEventBus` and `GameEventMap` pattern.
- `src/game/systems/progress.ts` — `ProgressStore` (`eco_warriors_progress_v1`, monotonic `recordLevelWin(levelId, score, stars)` already accepts any numeric `levelId`).
- `src/game/systems/viewportLayout.ts` — `clampDpr` and `computePlayfieldCamera` (100% pure).
- `src/game/systems/scoring.ts` — `StarRating` type (`0 | 1 | 2 | 3`).
- `src/game/systems/i18n/` — `t(key, params, locale)` and `en.ts`.
- `src/game/audio/SoundManager.ts` — procedural WebAudio synth + mobile gesture unlock.
- `src/game/scenes/BootScene.ts` — texture loading and fallback generation.
- `src/components/PauseModal.tsx` — already 100% level-agnostic.
- `src/components/RotateOverlay.tsx` — CSS media-query driven, already level-agnostic.
- `src/game/PhaserGame.tsx` — StrictMode-safe single canvas mount.

### Discovery Memo

#### 1. Volatility Map (Where Change Hits Next)
| Likely Change (Next 6–12 Months) | Containing Boundary |
|---|---|
| Illustrated raster PNG spritesheets replace Level 2 SVG frames | `src/game/assets/level2SvgTextures.ts` + `BootScene.ts` (zero changes to `Level2Scene.ts` or `level2Engine.ts`) |
| Malayalam (`ml`) translations added | `src/game/systems/i18n/` (all copy referenced by `TranslationKey`) |
| Levels 3–5 added (`Level3Scene`, etc.) | Scene-per-level + `navigate-scene` router + `LEVELS_CATALOG` + `isLevelUnlocked` |
| Educational copy / stop tweaks or balancing (energy, points, segment speed) | `level2Data.ts` and `level2Engine.ts` only |
| Mobile viewport / safe-area quirks across new Android/iOS browsers | Shared `src/game/scenes/viewportSync.ts` + `viewportLayout.ts` |

#### 2. Core vs Shell
- **Pure Core (`src/game/systems/`):** `level2Data.ts`, `level2Engine.ts` (stop progression, segment physics, energy, `leadDelta`, visual racer x-mapping, scoring, stars, pause/resume), `progress.ts` (`isLevelUnlocked`), `rng.ts` (`RngFn`, `createSeededRng`), `i18n/`. Zero Phaser/React/DOM imports; tested with plain data in Vitest.
- **Imperative Shell:**
  - **Phaser (`src/game/scenes/`, `audio/`, `assets/`):** Frame loop (`update(time, delta)`), 5-layer parallax scrolling, Phaser `anims` frame cycles, tweens, particle trails, WebAudio synthesis, `ResizeObserver`.
  - **React (`src/App.tsx`, `src/components/`):** Screen routing, URL `?unlockAll=1` parsing, `ProgressStore` persistence, accessible DOM HUD/modals, keyboard shortcuts.

#### 3. Failure Domains
- **WebAudio blocked/unsupported:** `SoundManager` silently no-ops; gameplay and UI are unaffected.
- **LocalStorage unavailable/corrupted:** `ProgressStore` degrades to in-memory cache; `?unlockAll=1` remains read-only.
- **Missing/failed texture load:** `BootScene` ensures SVG or graphics fallback textures exist before starting any level scene.
- **Scene transition race (`navigate-scene` vs `level2-start`):** Solved via `scene-ready` handshake so React never emits `level2-start` into an unmounted scene.
- **Double-tap / key-repeat during decision or finish:** `level2Engine.submitLevel2Choice` returns `outcome: 'ignored'` when `status !== 'decision'` or `stopId` mismatches; `Level2Scene` guards `completeEmitted` so `level2-complete` fires at most once per run.

#### 4. Data Lifecycle (Level 2 Run)
1. **Unlocked** (`isLevelUnlocked(2, progress, unlockAll) === true`) → player selects Level 2.
2. **Scene Handoff** (`Level1Scene` → `SHUTDOWN` → `Level2Scene.create()` → emits `scene-ready`).
3. **Initialized** (`level2-start { seed? }` → `createLevel2State(rng)` → emits initial `level2-state`).
4. **7× Stop Loop:** `racing` (segment ticks `0→1`) → `decision` (untimed) → `submitLevel2Choice` → `feedback_correct` (~1.6s auto-resume) OR `feedback_wrong` (gated on `level2-continue`) → `racing`.
5. **Final Sprint & Finish:** After Stop 7 resumes, segment 8 ticks `0→1` → `completeRaceFinish` → `won | lost` → emits `level2-complete` → `App.tsx` persists win via `ProgressStore.recordLevelWin(2, score, stars)` → displays `CompletionModal`.

#### 5. State Ownership
| State | Single Owner | Persisted? |
|---|---|---|
| Active Level 2 gameplay state (`Level2State`) | `Level2Scene` (mutated strictly via `level2Engine.ts`) | No |
| React HUD snapshot, praise toast, completion summary | `App.tsx` (derived strictly from `EventBus` snapshots) | No |
| Unlocked/completed levels, `bestScore`, `bestStars`, `soundMuted` | `App.tsx` via `ProgressStore` | Yes (`eco_warriors_progress_v1`) |
| `unlockAll` QA flag (`?unlockAll=1`) | `App.tsx` (parsed once from `window.location.search`) | **No** (read-only) |
| WebAudio `AudioContext` & mute state | Shared `soundManager` singleton in `SoundManager.ts` | Mute synced from `ProgressStore` |

---

## 3. Proposed Layer Stack

```mermaid
flowchart TB
  subgraph ReactLayer["Layer 4: React UI & Overlay Shell (src/App.tsx, src/components/)"]
    App["App.tsx (Screen Router, ?unlockAll=1, ProgressStore, Keyboard Esc)"]
    Select["LevelSelectScreen (Generalized 5-Level Grid)"]
    L2Hud["Level2Hud (Stop X/7, Mini Race Bar, Energy, Score)"]
    L2Card["Level2DecisionCard (Choices + Blocking Eco-Tip)"]
    Toast["UnniDialogueOverlay (Generalized Praise/Hint Toast)"]
    Pause["PauseModal (Reused As-Is)"]
    Complete["CompletionModal (Generalized L1 + L2)"]
  end

  subgraph Bridge["Layer 3: Typed Event Bridge (src/game/EventBus.ts)"]
    Bus["EventBus (GameEventMap: L1 + L2 + Shared Navigation/Audio)"]
  end

  subgraph PhaserLayer["Layer 2: Phaser 3 Presentation & Media Shell (src/game/scenes/, audio/, assets/)"]
    Boot["BootScene (L1 PNGs + L2 SVG Sequences + Fallbacks)"]
    L1Scene["Level1Scene (Menu Park + Level 1 Gameplay)"]
    L2Scene["Level2Scene (5-Layer Kerala Road, Run/Scooter Anims, Landmarks)"]
    VSync["viewportSync.ts (Shared HiDPI ResizeObserver Helper)"]
    Sound["SoundManager (Shared Singleton + boost/sputter SFX)"]
    L2Assets["level2SvgTextures.ts (18 Swap-Ready SVG Frames/Layers)"]
  end

  subgraph PureSystems["Layer 1: Pure TypeScript Domain Core (src/game/systems/) — ZERO Phaser/React/DOM"]
    L2Engine["level2Engine.ts (State Machine, Segment Physics, Energy, Lead, Stars)"]
    L2Data["level2Data.ts (7 Kerala Stops, Choice Metadata, i18n Keys)"]
    Progress["progress.ts (ProgressStore v1, 5-Level Catalog, isLevelUnlocked)"]
    Rng["rng.ts (RngFn, createSeededRng)"]
    I18n["i18n/ (en.ts, t())"]
    VLayout["viewportLayout.ts (clampDpr, computePlayfieldCamera)"]
  end

  App --> Select & L2Hud & L2Card & Toast & Pause & Complete
  App <-->|"Typed Events Only"| Bus
  App -->|"Progress & Copy"| Progress & I18n
  Bus <-->|"Typed Events Only"| L1Scene & L2Scene
  Boot -->|"Loads"| L2Assets
  Boot -->|"Starts"| L1Scene
  L1Scene <-->|"scene.start() Handoff"| L2Scene
  L1Scene & L2Scene -->|"Resize Sync"| VSync
  VSync --> VLayout
  L1Scene & L2Scene -->|"Shared SFX"| Sound
  L2Scene -->|"Pure Transitions"| L2Engine
  L2Scene -->|"Stop Metadata"| L2Data
  L2Engine --> L2Data & Rng
```

| Layer | Complexity It Hides | Exports Upward | Depends On | Explicitly Refuses to Know |
|---|---|---|---|---|
| **Layer 1: Pure Systems** | Race math, stop ordering, energy/lead clamping, star thresholds, unlock rules, copy interpolation | Pure functions & immutable readonly types | Other `src/game/systems/*` only | Phaser, React, DOM, `window`, `localStorage`, timers |
| **Layer 2: Phaser Presentation** | 60fps loop, DPR/camera resize, texture loading, Phaser `anims`/tweens/particles, WebAudio synthesis | Emits typed snapshots/feedback/completion via `EventBus` | Phaser, `EventBus`, Layer 1 | React components, DOM overlays, `localStorage` |
| **Layer 3: Typed Bridge** | Cross-framework decoupling and StrictMode-safe listener snapshotting | `EventBus.on/off/emit` typed by `GameEventMap` | Pure types from Layer 1 | Phaser, React, state persistence |
| **Layer 4: React UI Shell** | Accessible dialogs, keyboard shortcuts, safe-area HUD layout, URL query parsing, persistence wiring | Rendered UI + emits user intent events | React, `EventBus`, `PhaserGame`, Layer 1 (`ProgressStore`, `i18n`, types) | Phaser internals, scene objects, race/scoring math |

---

## 4. Candidate Decompositions

### Candidate A (Layer-First + Scene-Per-Level with `scene-ready` Handshake)
- **Pattern:** Layered / Hexagonal pure domain core + Event-Driven Bridge + Scene-per-Level in Phaser.
- **Components:**
  - `level2Data.ts` + `level2Engine.ts` + `rng.ts` (pure systems)
  - `level2SvgTextures.ts` (18 SVG frames/layers) + `BootScene.ts` registration
  - `Level2Scene.ts` (dedicated Phaser scene) + `viewportSync.ts` (shared HiDPI resize helper) + shared `soundManager` singleton
  - `Level1Scene.ts` (unchanged gameplay; adds `navigate-scene { mode: 'level2' }` → `this.scene.start(Level2Scene.KEY)`)
  - React: `Level2Hud.tsx`, `Level2DecisionCard.tsx`, plus generalized `LevelSelectScreen.tsx`, `CompletionModal.tsx`, `UnniDialogueOverlay.tsx`, and reused-as-is `PauseModal.tsx`.
- **Ownership:** `Level1Scene` owns menu park + L1; `Level2Scene` owns L2 road race; only one gameplay scene runs at a time (`scene.start` guarantees `SHUTDOWN` cleanup of the outgoing scene).
- **Main Dependency Direction:** React & Phaser both depend inward on `EventBus` and `src/game/systems/`.
- **Key Trade-off:** Requires a clean `scene-ready` handshake on L1↔L2 transitions so `level2-start` is emitted only after `Level2Scene.create()` binds its listeners.

### Candidate B (Monolithic Multi-Mode `GameScene`)
- **Pattern:** Single Phaser Scene toggling visibility between `'menu' | 'level1' | 'level2'` modes.
- **Components:** Extends existing `Level1Scene.ts` (1,205 lines) to also host Level 2's 5-layer road parallax, Unni run cycle, Litter-Bug Scooter, landmarks, and finish arch.
- **Ownership:** One giant scene owns all visual assets, input handlers, timers, and both `level1Engine` and `level2Engine`.
- **Key Trade-off:** Avoids `scene.start()` handoff, but creates a 2,200+ line god-scene where L1 drag/drop input, L1 timers, and L2 road loops share mutable fields and fail together. Adding Levels 3–5 would become unmaintainable.

### Candidate C (Parallel `SceneRouterScene` + React Context Store)
- **Pattern:** Always-running invisible Phaser `RouterScene` launched in parallel with active level scenes + React Context (`GameStateContext`) managing multi-level HUD/modals.
- **Components:** `RouterScene.ts` owns `EventBus`, `ResizeObserver`, and `SoundManager`; `Level1Scene` and `Level2Scene` run as child scenes; `GameStateProvider` wraps `App.tsx`.
- **Key Trade-off:** Centralizes scene switching in Phaser, but introduces dual-active-scene lifecycle quirks (camera/input layering, `scene.launch`/`scene.stop` ordering) and React Context boilerplate for an app with a flat 2-level component tree.

---

## 5. Comparison & Deletion Test Audit

### Engineering Quality vs. Simplicity

| Criterion | Candidate A (Scene-Per-Level + Handshake) | Candidate B (Monolithic Scene) | Candidate C (RouterScene + Context) |
|---|---|---|---|
| **Blast Radius & Locality** | High — L1 and L2 scenes are isolated; editing L2 road anims cannot break L1 drag-and-drop | Poor — 2,200+ line shared file; high regression risk | High — isolated scenes |
| **Lifecycle Clarity** | High — exactly one scene active; Phaser `SHUTDOWN` guarantees full cleanup | Medium — manual hide/show cleanup prone to leaked tweens | Medium — two concurrent scenes to coordinate |
| **Simplicity (KISS / YAGNI)** | High — reuses existing `scene-ready` pattern already in `App.tsx`, zero new frameworks | High initially, collapses as L2–L5 grow | Low — extra scene + React Context boilerplate |
| **Extensibility to L3–L5** | Clean — each future level adds one scene + one pure engine | Breaks down completely | Clean, but over-built for 2 playable levels |

### Deletion Test Audit (Shared Components & New Candidates)

Every existing shared component and candidate new module was tested against *"If we delete or merge this, does clarity improve or does complexity leak across callers?"*:

| Candidate | Decision | Rationale |
|---|---|---|
| `PauseModal.tsx` | **REUSE AS-IS (Zero changes)** | Props (`locale`, `onResume`, `onRestart`, `onLevelSelect`) and i18n keys are already 100% level-agnostic. Creating `Level2PauseModal.tsx` would be pure duplication. |
| `CompletionModal.tsx` | **GENERALIZE CLEANLY** | Replace `result: GameEventMap['level1-complete']` with a discriminated union `CompletionSummary` (`levelId: 1 \| 2`). Shares 100% of dialog chrome, stars, final/best score, eco-fact box, and CTAs; switches only title/subtitle, 3rd stat box (`Time Left` / `Sorted` vs `Stops Mastered` & `Final Energy`), and eco-fact key. |
| `UnniDialogueOverlay.tsx` | **GENERALIZE CLEANLY** | Generalize props to a level-agnostic `UnniToastFeedback { kind: 'correct' \| 'wrong'; messageKey: TranslationKey; badgeText: string }`. Reused by both Level 1 feedback and Level 2's non-blocking correct-choice praise toast (`+15 pts · Speed Boost!`). |
| `LevelSelectScreen.tsx` | **GENERALIZE CLEANLY** | Replace `onSelectLevel1` with `onSelectLevel(levelId: PlayableLevelId)` and delegate unlock checks to pure `isLevelUnlocked(level.id, progress, unlockAll)`. Eliminates per-level callback proliferation across 5 cards. |
| `Level2DecisionCard.tsx` | **KEEP (Separate from `UnniDialogueOverlay`)** | Unlike a non-blocking `role="status"` toast, the decision card and wrong-choice eco-tip are blocking interactive `role="dialog"` modals with keyboard focus (`1`/`2`, `ArrowLeft`/`ArrowRight`, `Enter`/`Space`) and a **"Keep Racing →"** gate. Merging them into `UnniDialogueOverlay` would break SRP and ARIA semantics. |
| Separate `Level2EcoTipModal.tsx` | **MERGED into `Level2DecisionCard.tsx`** | Both occupy the exact same centered dialog slot for the same stop and transition directly from `'decision'` → `'feedback_wrong'` without modal unmount/remount flicker. |
| Separate `Level2RaceBar.tsx` | **MERGED into `Level2Hud.tsx`** | Single consumer inside the top HUD bar; no independent state or reuse. |
| Separate `level2Energy.ts` / `level2Pacing.ts` / `level2Scoring.ts` | **MERGED into `level2Engine.ts`** | Energy, `leadDelta`, segment progress, scoring, and stars are tightly coupled invariants of the 7-stop state machine. Keeping them as exported pure functions inside `level2Engine.ts` mirrors `level1Engine.ts`. |
| `src/game/systems/level2Data.ts` | **KEPT** | Mirrors `wasteData.ts`: isolates the 7-stop educational catalog and `TranslationKey` bindings from state machine logic. |
| `src/game/systems/rng.ts` | **KEPT** | Tiny pure module (`RngFn`, `createSeededRng`) shared by `level1Engine`, `level2Engine`, `Level1Scene`, and `Level2Scene` (4 real callers). |
| `src/game/scenes/viewportSync.ts` | **KEPT** | Eliminates ~90 lines of duplicated `ResizeObserver` + `orientationchange` + DPR scaling boilerplate across `Level1Scene` and `Level2Scene` (2 real callers = real seam). |
| `src/game/assets/level2SvgTextures.ts` | **KEPT** | Isolates 18 Level 2 multi-frame SVG definitions from `svgTextures.ts` so a future raster PNG pass replaces one file without touching Level 1 fallbacks or `Level2Scene.ts`. |

---

## 6. Recommendation: Chosen Design (Candidate A)

We adopt **Candidate A (Layer-First + Scene-Per-Level with `scene-ready` Handshake)**:
- **Why it wins:** Preserves strict `AGENTS.md` boundaries, keeps `Level1Scene.ts` untouched except for a 4-line scene handoff and `viewportSync.ts` reuse, eliminates duplicate modals via clean generalization, and scales naturally to Levels 3–5.
- **Why rejected lose:** Candidate B turns `Level1Scene.ts` into a 2,200+ line god-scene; Candidate C adds parallel Phaser scene complexity and React Context for no real benefit.
- **What would change our mind:** If Levels 3–5 later require persistent cross-level animated transitions (e.g., an unbroken camera pan from Park to Road) where `scene.start()` tear-down causes unacceptable visual breaks, a lightweight `RouterScene` (Candidate C) would be reconsidered.

### 6.1 Target Directory Structure (Delta Highlighted)

```text
src/
├── App.tsx                             # [UPDATE] Add 'level2' screen, ?unlockAll=1, L2 EventBus wiring, Escape pause
├── components/
│   ├── LevelSelectScreen.tsx           # [GENERALIZE] onSelectLevel(1 | 2), isLevelUnlocked()
│   ├── CompletionModal.tsx             # [GENERALIZE] Discriminated union CompletionSummary (L1 & L2)
│   ├── UnniDialogueOverlay.tsx         # [GENERALIZE] Level-agnostic UnniToastFeedback (L1 + L2 praise toast)
│   ├── PauseModal.tsx                  # [REUSE AS-IS]
│   ├── Level2Hud.tsx                   # [NEW] Top HUD: Pause, Mute, Stop X/7, Mini Race Bar, Energy, Score
│   └── Level2DecisionCard.tsx          # [NEW] Untimed 2-choice dialog + blocking Wrong-Choice Eco-Tip card
└── game/
    ├── config.ts                       # [UPDATE] Register [BootScene, Level1Scene, Level2Scene]
    ├── EventBus.ts                     # [UPDATE] Expand navigate-scene + Level 2 events & snapshot types
    ├── assets/
    │   ├── svgTextures.ts              # [UNCHANGED] Level 1 SVG fallbacks
    │   └── level2SvgTextures.ts        # [NEW] 18 swap-ready SVG frames/layers (6 Unni run, 4 Scooter, parallax, landmarks, arch)
    ├── audio/
    │   └── SoundManager.ts             # [UPDATE] Add 'boost' & 'sputter' SFX + exported sharedSoundManager singleton
    ├── scenes/
    │   ├── BootScene.ts                # [UPDATE] Load Level 2 SVG textures + ensure fallbacks
    │   ├── viewportSync.ts             # [NEW] Shared HiDPI DPR + ResizeObserver + orientationchange helper
    │   ├── Level1Scene.ts              # [UPDATE] Use viewportSync & sharedSoundManager; hand off mode:'level2' -> Level2Scene
    │   └── Level2Scene.ts              # [NEW] 5-layer Kerala road, multi-frame anims, stop landmarks, finish arch
    └── systems/                        # 100% pure TypeScript — ZERO Phaser/React/DOM imports
        ├── rng.ts                      # [NEW] Shared RngFn & createSeededRng
        ├── progress.ts                 # [UPDATE] Updated 5-level catalog + pure isLevelUnlocked()
        ├── level2Data.ts               # [NEW] 7 Kerala stops, choice definitions, typed TranslationKeys
        ├── level2Engine.ts             # [NEW] Pure Level 2 state machine, segment pacing, energy, lead, visuals, stars
        ├── i18n/en.ts                  # [UPDATE] Updated L1–L5 titles + all Level 2 UI/stop/feedback copy
        └── __tests__/
            ├── level2Data.test.ts      # [NEW]
            ├── level2Engine.test.ts    # [NEW]
            └── progress.test.ts        # [UPDATE] 5-level names & isLevelUnlocked tests
```

### 6.2 Shared Canvas Coexistence: `Level1Scene` ↔ `Level2Scene` Lifecycle

Only **one** gameplay scene is active on the single `Phaser.Game` canvas at any moment. `PhaserGame.tsx` is never unmounted.

```mermaid
sequenceDiagram
  actor Player
  participant App as App.tsx (React)
  participant Bus as EventBus
  participant L1 as Level1Scene (Phaser)
  participant L2 as Level2Scene (Phaser)

  Note over App,L1: App on 'level-select' — Level1Scene active in 'menu' mode
  Player->>App: Tap "Play Level 2"
  App->>App: screenRef = 'level2', clear L1/L2 overlays
  App->>Bus: emit('navigate-scene', { mode: 'level2' })
  Bus->>L1: on('navigate-scene') sees mode === 'level2'
  L1->>L1: this.scene.start('Level2Scene')
  L1->>L1: SHUTDOWN -> cleanup() (unsubscribes Bus, disconnects viewportSync, stops timers)
  L2->>L2: create() -> attachViewportSync(), bindBusEvents(), register anims
  L2->>Bus: emit('scene-ready', { sceneKey: 'Level2Scene' })
  Bus->>App: on('scene-ready') sees sceneKey === 'Level2Scene' && screenRef === 'level2'
  App->>Bus: emit('audio-mute-set', { muted })
  App->>Bus: emit('level2-start', {})
  Bus->>L2: startLevel2() -> createLevel2State() -> emit('level2-state')
```

**Why this handshake eliminates every known race condition:**
1. **No Dropped `level2-start`:** Because `this.scene.start('Level2Scene')` runs on Phaser's scene manager tick, `App.tsx` waits for `scene-ready { sceneKey: 'Level2Scene' }` before emitting `level2-start`.
2. **Instant In-Place Restart:** When already on `screen === 'level2'` and the player taps **Restart** or **Play Again**, `Level2Scene` is already active and listening, so `App.tsx` emits `level2-start {}` directly (zero scene teardown, zero flicker).
3. **Clean Return to Menu / Level 1:** Emitting `navigate-scene { mode: 'menu' | 'level1' }` while in `Level2Scene` calls `this.scene.start(Level1Scene.KEY)`. `Level2Scene` runs `SHUTDOWN` cleanup; `Level1Scene.create()` emits `scene-ready { sceneKey: 'Level1Scene' }`, and `App.tsx` replays `audio-mute-set` + `navigate-scene { mode: 'menu' }` (or `'level1'` + `'level1-start'`).
4. **Audio Continuity:** Both scenes import `sharedSoundManager` from `src/game/audio/SoundManager.ts`, so WebAudio unlocked during Home/Level Select stays unlocked inside `Level2Scene` without requiring a second gesture.
5. **Viewport Continuity:** Both scenes call `attachViewportSync(this, (layout) => this.applyViewportLayout(layout))` on `create()` and invoke the returned `detach()` in `SHUTDOWN`, ensuring DPR scaling (`≤ 2×`), `ResizeObserver`, and `orientationchange` work identically in both scenes.

### 6.3 Logical `1280×720` Spatial Layout (`Level2Scene`)

```text
+-------------------------------------------------------------------+ 0
|  [React Top HUD Safe Zone: y = 0..84, pointer-events: none]       |
|  [Pause][Mute]   [Stop X/7 + Mini Race Bar]   [Energy %][Score]   |
+-------------------------------------------------------------------+ 84
|  Depth 0: bg_sky (full-bleed)                                     |
|  Depth 1: bg_clouds (drifting TileSprite, slow)                   |
|  Depth 2: l2_bg_hills (Western Ghats parallax TileSprite, 0.18×)  |
|  Depth 3: l2_bg_roadside (Palms, houses, milestones, 0.48×)       |
|                                                                   |
|     [Stop Landmark / Finish Arch slides in from right: y = 395]   |
+-------------------------------------------------------------------+ 460
|  Depth 4: l2_road_tile (Paved Kerala road + lane dashes, 1.0×)    |
|                                                                   |
|    [Rival: Litter-Bug Scooter]      [Unni Kuttan Run Cycle]       |
|     y = 535 (back lane)              y = 580 (front lane)         |
|     x driven by computeRacerVisualPositions(leadDelta)            |
+-------------------------------------------------------------------+ 720
```

- **Multi-Frame Phaser `anims` (60fps canvas):**
  - `l2_unni_run`: 6 frames (`l2_unni_run_0`–`l2_unni_run_5`), played at `10 fps` (`cruise`), `16 fps` (`boost`), `6 fps` (`slow`). Switches to static `unni_idle` / `unni_happy` / `unni_oops` when halted at stops or reacting.
  - `l2_rival_scooter`: 4 frames (`l2_rival_scooter_0`–`l2_rival_scooter_3`), played at `12 fps` (`cruise`), `16 fps` when Rival surges ahead (`slow` / wrong choice).
  - Smooth ease-in/ease-out velocity curve (`roadSpeedFactor` ramping `0 ↔ 1`) when departing/braking at landmarks; star/leaf particle burst behind Unni on boost; comic exhaust puff + wobble on wrong choice; confetti/star burst at `l2_finish_arch` on win.

---

## 7. Component Contracts

### 7.1 `src/game/systems/level2Data.ts` (7-Stop Educational Catalog)

```ts
export type Level2StopId =
  | 'brushing_tap'
  | 'breakfast_waste'
  | 'bus_wrapper'
  | 'midday_meal'
  | 'paper_boats'
  | 'faded_dress'
  | 'swap_shop_donate';

export type Level2LandmarkId = 'home' | 'bus' | 'school' | 'swap_shop';

export interface Level2Choice {
  readonly id: 'eco' | 'wasteful';
  readonly isCorrect: boolean;
  readonly labelKey: TranslationKey;
  readonly icon: string; // concise accessible emoji/glyph paired with labelKey
}

export interface Level2StopDefinition {
  readonly id: Level2StopId;
  readonly order: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  readonly landmark: Level2LandmarkId;
  readonly settingKey: TranslationKey;
  readonly promptKey: TranslationKey;
  readonly ecoChoice: Level2Choice;
  readonly wastefulChoice: Level2Choice;
  readonly praiseKey: TranslationKey;
  readonly ecoTipKey: TranslationKey;
}

export const LEVEL2_STOPS: readonly Level2StopDefinition[];
export function getLevel2Stop(stopId: Level2StopId): Level2StopDefinition;
```

```text
CONTRACT: level2Data.ts
GUARANTEES:
  - Exports exactly 7 immutable Level2StopDefinitions in canonical daily-journey order
    (brushing_tap -> breakfast_waste -> bus_wrapper -> midday_meal -> paper_boats -> faded_dress -> swap_shop_donate).
  - Every stop has exactly 1 ecoChoice (isCorrect: true) and 1 wastefulChoice (isCorrect: false).
  - Every settingKey, promptKey, labelKey, praiseKey, and ecoTipKey is a compile-time TranslationKey
    whose English copy in en.ts is positive, age-appropriate (ages 10-17), and aligned with docs/WASTE_RULES.md.
EXPECTS:
  - Valid Level2StopId passed to getLevel2Stop().
FAILURE BEHAVIOR:
  - getLevel2Stop() throws Error for an unknown stopId (unreachable under strict TypeScript).
DOES NOT:
  - Import Phaser, React, or DOM APIs.
  - Contain raw display strings or store mutable runtime state.
KNOWN LIMITATIONS:
  - Fixed 7-stop sequence; dynamic stop pools are out of scope.
```

---

### 7.2 `src/game/systems/level2Engine.ts` (Pure Level 2 State Machine & Race Physics)

```ts
export const LEVEL2_TOTAL_STOPS = 7;
export const LEVEL2_TOTAL_SEGMENTS = 8; // 7 approach segments + 1 finish sprint
export const LEVEL2_INITIAL_ENERGY = 50;
export const LEVEL2_MIN_ENERGY = 10;
export const LEVEL2_MAX_ENERGY = 100;
export const LEVEL2_ENERGY_CORRECT_DELTA = 10;
export const LEVEL2_ENERGY_WRONG_DELTA = -15;
export const LEVEL2_LEAD_CORRECT_DELTA = 1.0;
export const LEVEL2_LEAD_WRONG_DELTA = -1.5;
export const LEVEL2_POINTS_CORRECT = 15;
export const LEVEL2_WIN_BONUS = 5;
export const LEVEL2_MAX_SCORE = 110;
export const LEVEL2_WIN_MIN_CORRECT = 5;
export const LEVEL2_SEGMENT_BASE_MS = 2500;
export const LEVEL2_SEGMENT_BOOST_MS = 2200;
export const LEVEL2_SEGMENT_SLOW_MS = 2800;

export type Level2Status =
  | 'racing'
  | 'decision'
  | 'feedback_correct'
  | 'feedback_wrong'
  | 'paused'
  | 'won'
  | 'lost';

export type Level2PauseableStatus =
  | 'racing'
  | 'decision'
  | 'feedback_correct'
  | 'feedback_wrong';

export type Level2PaceMode = 'cruise' | 'boost' | 'slow';

export interface Level2ActiveStop {
  readonly stopId: Level2StopId;
  readonly stopIndex: number; // 0..6
  readonly landmark: Level2LandmarkId;
  readonly choices: readonly [Level2Choice, Level2Choice];
}

export interface Level2State {
  readonly status: Level2Status;
  readonly pausedFrom: Level2PauseableStatus | null;
  readonly currentStopIndex: number; // 0..7 (7 = final sprint to Swap Shop Finish Line)
  readonly completedStops: number;   // 0..7
  readonly totalStops: number;       // 7
  readonly score: number;
  readonly energy: number;           // 10..100
  readonly leadDelta: number;        // starts 0; +1.0 correct, -1.5 wrong
  readonly correctCount: number;
  readonly mistakes: number;
  readonly paceMode: Level2PaceMode;
  readonly segmentProgress: number;  // 0..1 within current road segment
  readonly routeProgress: number;    // 0..1 across all 8 segments
  readonly shuffledStops: readonly Level2ActiveStop[];
  readonly activeStop: Level2ActiveStop | null;
  readonly stars: StarRating;
}

export interface Level2AdvanceResult {
  readonly state: Level2State;
  readonly arrivedAtStop: boolean;
  readonly crossedFinish: boolean;
}

export interface Level2ChoiceResult {
  readonly state: Level2State;
  readonly outcome: 'ignored' | 'correct' | 'wrong';
  readonly pointsDelta: number;
  readonly energyDelta: number;
  readonly tipKey: TranslationKey | null;
}

export function createLevel2State(rng?: RngFn): Level2State;
export function advanceRaceSegment(state: Level2State, deltaMs: number): Level2AdvanceResult;
export function arriveAtNextStop(state: Level2State): Level2State;
export function submitLevel2Choice(
  state: Level2State,
  stopId: Level2StopId,
  choiceIndex: 0 | 1,
): Level2ChoiceResult;
export function resumeAfterFeedback(state: Level2State): Level2State;
export function completeRaceFinish(state: Level2State): Level2State;
export function pauseLevel2(state: Level2State): Level2State;
export function resumeLevel2(state: Level2State): Level2State;
export function calculateLevel2Stars(correctCount: number): StarRating;
export function computeRacerVisualPositions(
  leadDelta: number,
  playfieldWidth?: number,
): { unniX: number; rivalX: number };
```

```text
CONTRACT: level2Engine.ts
GUARANTEES:
  - 100% pure and immutable: every transition returns a new Level2State and never mutates input.
  - createLevel2State(rng) initializes energy = 50, leadDelta = 0, score = 0, status = 'racing',
    and shuffles each stop's [ecoChoice, wastefulChoice] left/right order deterministically using rng.
  - advanceRaceSegment(state, deltaMs) advances segmentProgress and routeProgress only when
    status === 'racing' and deltaMs > 0; triggers arriveAtNextStop() when segmentProgress >= 1 and
    completedStops < 7, or completeRaceFinish() when segmentProgress >= 1 and completedStops === 7.
  - submitLevel2Choice():
      • Correct: +15 score, energy clamped to [10, 100] (+10), leadDelta += 1.0, correctCount += 1,
        completedStops += 1, currentStopIndex += 1, paceMode = 'boost', status = 'feedback_correct'.
      • Wrong: +0 score, energy clamped to [10, 100] (-15), leadDelta -= 1.5, mistakes += 1,
        completedStops += 1, currentStopIndex += 1, paceMode = 'slow', status = 'feedback_wrong'.
      • Never terminates early on 3+ mistakes; all 7 stops are always played.
  - completeRaceFinish():
      • Won iff correctCount >= 5 (mathematically equivalent to leadDelta > 0 across 7 stops).
      • Adds +5 finish bonus on win (max 110, min win 80); stars = calculateLevel2Stars(correctCount)
        (7 -> 3, 6 -> 2, 5 -> 1, <= 4 -> 0).
  - pauseLevel2() / resumeLevel2() preserve exact pre-pause status via pausedFrom.
  - computeRacerVisualPositions(leadDelta) guarantees unniX > rivalX iff leadDelta > 0,
    unniX < rivalX iff leadDelta < 0, and both coordinates stay within visible playfield bounds.
EXPECTS:
  - Caller supplies finite non-negative deltaMs to advanceRaceSegment().
  - Caller invokes submitLevel2Choice() with stopId matching activeStop.stopId and choiceIndex 0 | 1.
FAILURE BEHAVIOR:
  - submitLevel2Choice() when status !== 'decision' or stopId !== activeStop?.stopId returns
    { state, outcome: 'ignored', pointsDelta: 0, energyDelta: 0, tipKey: null }.
  - advanceRaceSegment() with deltaMs <= 0, NaN, or status !== 'racing' returns unchanged state
    with arrivedAtStop: false, crossedFinish: false.
  - pauseLevel2() on 'paused' | 'won' | 'lost' and resumeLevel2() when status !== 'paused' are no-ops.
DOES NOT:
  - Import Phaser, React, DOM, timers (setTimeout/setInterval), or Math.random when rng is provided.
  - Persist scores or emit EventBus events directly.
KNOWN LIMITATIONS:
  - Assumes fixed 2 choices per stop and 7 stops per race.
```

---

### 7.3 `src/game/systems/progress.ts` (Catalog & Unlock Helper Extension)

```ts
export type LevelId = 1 | 2 | 3 | 4 | 5;
export type PlayableLevelId = 1 | 2;

export function isLevelUnlocked(
  levelId: LevelId,
  progress: PlayerProgressV1,
  unlockAll?: boolean,
): boolean;
```

```text
CONTRACT: progress.ts (Level 2 Extensions)
GUARANTEES:
  - LEVELS_CATALOG titles/subtitles reflect the updated 5-level lineup (L1 Bin Master Challenge,
    L2 Destination Race, L3 Fox & Grapes, L4 Home Clean Challenge, L5 Plastic Monster).
  - isLevelUnlocked(1, ...) always returns true.
  - isLevelUnlocked(2, progress, unlockAll) returns true iff unlockAll === true OR
    progress.levels[1]?.completed === true.
  - isLevelUnlocked(3 | 4 | 5, ...) always returns false (even when unlockAll === true, as L3-L5 are Coming Soon).
  - unlockAll is strictly read-only and never written to localStorage.
  - Existing ProgressStore.recordLevelWin(2, score, stars) persists Level 2 monotonically under
    eco_warriors_progress_v1.levels[2].
EXPECTS:
  - Caller (App.tsx) parses '?unlockAll=1' from window.location.search and passes boolean unlockAll.
FAILURE BEHAVIOR:
  - Missing progress.levels[1] safely evaluates to false for Level 2 unless unlockAll === true.
DOES NOT:
  - Read window.location or window.localStorage directly at module top level.
```

---

### 7.4 `src/game/EventBus.ts` (Typed Bridge Extensions)

```ts
export interface Level2HudSnapshot {
  status: Level2Status;
  currentStopIndex: number; // 0..7
  completedStops: number;   // 0..7
  totalStops: number;       // 7
  score: number;
  energy: number;           // 10..100
  leadDelta: number;
  routeProgress: number;    // 0..1
  correctCount: number;
  mistakes: number;
  activeStop?: {
    stopId: Level2StopId;
    stopIndex: number;
    landmark: Level2LandmarkId;
    choices: [Level2Choice, Level2Choice];
  };
}

export interface GameEventMap {
  // React -> Phaser
  'navigate-scene': { mode: 'menu' | 'level1' | 'level2' };
  'level1-start': { seed?: number };
  'level1-pause': { paused: boolean };
  'level2-start': { seed?: number };
  'level2-pause': { paused: boolean };
  'level2-choice': { stopId: Level2StopId; choiceIndex: 0 | 1 };
  'level2-continue': Record<string, never>;
  'audio-mute-set': { muted: boolean };

  // Phaser -> React
  'scene-ready': { sceneKey: string };
  'level1-state': Level1HudSnapshot;
  'level1-feedback': {
    kind: 'correct' | 'wrong';
    itemId: WasteItemId;
    binId: BinId;
    messageKey: TranslationKey;
    pointsDelta: number;
  };
  'level1-complete': {
    won: boolean;
    reason: Level1EndReason;
    score: number;
    stars: StarRating;
    timeRemaining: number;
    sortedCount: number;
  };
  'level2-state': Level2HudSnapshot;
  'level2-feedback': {
    kind: 'correct' | 'wrong';
    stopId: Level2StopId;
    tipKey: TranslationKey;
    pointsDelta: number;
    energyDelta: number;
  };
  'level2-complete': {
    won: boolean;
    score: number;
    stars: StarRating;
    correctCount: number;
    totalStops: number;
    mistakes: number;
    finalEnergy: number;
  };
}
```

```text
CONTRACT: EventBus.ts (Level 2 Extensions)
GUARANTEES:
  - Every Level 1 and Level 2 cross-boundary event is statically checked via GameEventMap.
  - 'navigate-scene' is the single scene-routing event across 'menu' | 'level1' | 'level2'.
  - on() returns an idempotent unsubscribe closure; emit() iterates a snapshot of listeners.
EXPECTS:
  - React unsubscribes all listeners in useEffect cleanup (React 19 StrictMode safe).
  - Both Level1Scene and Level2Scene unsubscribe all listeners on Phaser.Scenes.Events.SHUTDOWN.
FAILURE BEHAVIOR:
  - Emitting an event with zero active listeners is a safe no-op (no throw).
DOES NOT:
  - Import Phaser or React, replay past events, or persist state.
```

---

### 7.5 `src/game/scenes/viewportSync.ts` & `src/game/audio/SoundManager.ts`

```ts
// viewportSync.ts
export function attachViewportSync(
  scene: Phaser.Scene,
  onLayout: (layout: PlayfieldCameraLayout, dpr: number) => void,
): () => void;

// SoundManager.ts (additions)
export type SfxName =
  | 'pickup' | 'correct' | 'wrong' | 'tick' | 'win' | 'lose' | 'click'
  | 'boost' | 'sputter';

export const sharedSoundManager: SoundManager;
```

```text
CONTRACT: viewportSync.ts
GUARANTEES:
  - Immediately syncs canvas buffer size (cssSize * clampDpr(devicePixelRatio)), scale.zoom (1/dpr),
    canvas CSS dimensions, camera zoom/centering, and invokes onLayout() once on attach.
  - Subscribes to Phaser scale 'resize', ResizeObserver (when supported), window 'resize',
    'orientationchange' (with 150ms settle re-sync), and visualViewport 'resize'.
  - Returned detach() removes every listener, disconnects ResizeObserver, and clears pending timers.
EXPECTS:
  - Invoked during Scene.create(); detach() invoked on Phaser.Scenes.Events.SHUTDOWN.
FAILURE BEHAVIOR:
  - Falls back safely to GAME_WIDTH x GAME_HEIGHT and DPR = 1 if parent/window dimensions are 0 or unavailable.
DOES NOT:
  - Mutate scene game objects directly (delegates layer positioning to onLayout callback).
```

```text
CONTRACT: SoundManager.ts (Level 2 Extensions)
GUARANTEES:
  - Adds lightweight procedural WebAudio tones for 'boost' (bright upward whoosh/chime) and
    'sputter' (gentle comic low double-puff).
  - Exports sharedSoundManager so audio unlocked on Home/Level Select/Level 1 remains unlocked
    across Level1Scene <-> Level2Scene transitions without requiring a second user gesture.
EXPECTS:
  - Both scenes bind 'audio-mute-set' -> sharedSoundManager.setMuted(muted) and call unlock() on pointerdown.
FAILURE BEHAVIOR:
  - Silently no-ops if muted, locked, or WebAudio is unsupported/throws.
DOES NOT:
  - Access localStorage directly or auto-play before user gesture.
```

---

### 7.6 `src/game/scenes/Level2Scene.ts` & `Level1Scene.ts` Coexistence

```text
CONTRACT: Level2Scene.ts
GUARANTEES:
  - Registers as Phaser scene key 'Level2Scene' in src/game/config.ts.
  - Delegates 100% of race progression, energy, leadDelta, scoring, pause/resume, and visual racer
    x-positions to src/game/systems/level2Engine.ts.
  - Renders 5-layer full-bleed Kerala road parallax (bg_sky, bg_clouds, l2_bg_hills, l2_bg_roadside,
    l2_road_tile), 6-frame Unni run animation, 4-frame Litter-Bug Scooter animation, stop landmarks,
    and Swap Shop finish arch.
  - Emits 'scene-ready' ({ sceneKey: 'Level2Scene' }) once create() finishes, 'level2-state' on every
    state transition (and throttled routeProgress updates while racing, e.g., every ~100ms),
    'level2-feedback' on every evaluated choice, and 'level2-complete' at most once per run.
  - On 'level2-pause' ({ paused: true }): freezes road scrolling, pauses Phaser tweens/anims and
    the ~1.6s correct-feedback auto-resume timer; resumes them cleanly on { paused: false }.
  - On 'navigate-scene' ({ mode: 'menu' | 'level1' }): transitions cleanly via this.scene.start(Level1Scene.KEY).
  - On Phaser.Scenes.Events.SHUTDOWN: detaches viewportSync, cancels all timers/tweens, unsubscribes
    all EventBus and window unlock listeners, and clears object refs (idempotent restart).
EXPECTS:
  - BootScene has registered all Level 2 SVG textures (and fallback graphics if needed) before launch.
  - React renders HUD, Decision Card, PauseModal, and CompletionModal above the canvas.
FAILURE BEHAVIOR:
  - Ignores 'level2-choice' / 'level2-continue' / 'level2-pause' if no run is active (state === null)
    or if the engine returns outcome === 'ignored'.
  - Guards particle emitter delayed destruction with `if (emitter.scene)` to prevent post-shutdown crashes.
DOES NOT:
  - Import React, read/write localStorage, render DOM/HUD text overlays, or duplicate engine math.
EMITS:
  - 'scene-ready', 'level2-state', 'level2-feedback', 'level2-complete'.
KNOWN LIMITATIONS:
  - Uses programmatic SVG frame textures until illustrated raster PNG spritesheets are provided.
```

```text
CONTRACT: Level1Scene.ts (Coexistence Delta)
GUARANTEES:
  - Preserves 100% of existing Level 1 gameplay, drag/tap sorting, and 'menu' park behavior.
  - On 'navigate-scene' ({ mode: 'level2' }): cancels active drag/timers and calls
    this.scene.start(Level2Scene.KEY), triggering full SHUTDOWN cleanup.
  - Uses shared viewportSync.ts and sharedSoundManager (zero behavior regression).
DOES NOT:
  - Import Level2Scene internals (uses string key 'Level2Scene') or any level2Engine modules.
```

---

### 7.7 React HUD, Decision Card & Generalized Shared Overlays

```text
CONTRACT: Level2Hud.tsx
GUARANTEES:
  - Renders a pointer-events-safe top bar respecting env(safe-area-inset-*) with >= 44x44px
    Pause and Mute buttons, Stop Progress ("Stop X / 7"), mini race bar showing Unni vs Rival
    along routeProgress + leadDelta, color+label Energy Bar (green >= 60%, amber 30-59%, coral < 30%),
    and Score ("X pts").
  - Purely presentational: derives all display state from Level2HudSnapshot prop and t().
EXPECTS:
  - Valid Level2HudSnapshot, locale, soundMuted, and onPause/onToggleMute callbacks from App.tsx.
FAILURE BEHAVIOR:
  - Clamps visual bar percentages to [0, 100] even if given out-of-range values.
DOES NOT:
  - Subscribe to EventBus directly, run requestAnimationFrame, or mutate game state.
```

```text
CONTRACT: Level2DecisionCard.tsx
GUARANTEES:
  - Renders an accessible modal (role="dialog", aria-modal="true", overflow-y: auto, touch-action: pan-y)
    covering both 'decision' (landmark badge, prompt, two >= 44x44px high-contrast choice buttons with
    icons + copy) and 'feedback_wrong' (Unni Kuttan oops eco-tip + "Keep Racing ->" button).
  - Supports full keyboard interaction:
      • In 'decision': '1'/'2' selects choice 0/1; ArrowLeft/ArrowRight moves focus; Enter/Space confirms.
      • In 'feedback_wrong': Enter/Space (ignoring e.repeat) or tap invokes onContinue().
  - Untimed: never displays or runs a countdown timer.
EXPECTS:
  - Rendered only when status === 'decision' or status === 'feedback_wrong' (hidden while paused or complete).
  - Receives activeStop (for 'decision') or wrongFeedback (for 'feedback_wrong'), locale, onChoose, onContinue.
FAILURE BEHAVIOR:
  - Ignores keyboard shortcuts if event.repeat is true or a modifier key (Ctrl/Alt/Meta) is held.
DOES NOT:
  - Evaluate correctness locally (delegates to Level2Scene -> level2Engine via onChoose -> EventBus).
  - Import Phaser or touch localStorage.
```

```text
CONTRACT: Generalized Shared Overlays (App.tsx, LevelSelectScreen, CompletionModal, UnniDialogueOverlay, PauseModal)
GUARANTEES:
  - App.tsx mounts PhaserGame exactly once; parses '?unlockAll=1' once on mount (read-only);
    orchestrates 'scene-ready' handshake for L1 <-> L2 switching; binds Escape key to toggle Pause
    in Level 2; persists Level 2 wins via ProgressStore.recordLevelWin(2, score, stars).
  - LevelSelectScreen renders all 5 updated catalog levels, computes unlock via isLevelUnlocked(),
    and invokes onSelectLevel(1 | 2).
  - CompletionModal renders both Level 1 and Level 2 win/loss summaries via discriminated union
    CompletionSummary without duplicating modal markup.
  - UnniDialogueOverlay renders level-agnostic praise/hint toasts (Level 1 feedback & Level 2
    1.6s correct-choice Speed Boost toast) with role="status" aria-live="polite".
  - PauseModal is reused unchanged across Level 1 and Level 2.
DOES NOT:
  - Mount a second Phaser canvas, write unlockAll to localStorage, or duplicate gameplay math.
```

---

## 8. Assumptions & Fallbacks

| Assumption | What Invalidates It | Fallback if Wrong |
|---|---|---|
| Phaser's `scene.start('Level2Scene')` always runs `Level1Scene`'s `SHUTDOWN` event before `Level2Scene.create()` emits `scene-ready`. | A Phaser version change or custom scene plugin delaying `SHUTDOWN`. | Guard `Level1Scene` and `Level2Scene` `EventBus` handlers with `if (!this.scene.isActive()) return;` as defense-in-depth. |
| 18 programmatic SVG data-URI textures load quickly in `BootScene` (< 150ms on budget Android). | Slow SVG rasterization on low-end WebView devices causing noticeable boot delay. | Lazy-load Level 2 SVG textures in `Level2Scene.preload()` instead of `BootScene` (requires zero engine or React changes). |
| Finish-line `+5` win bonus is folded into `Final Score` in `CompletionModal`. | Stakeholders want an explicit "+5 Win Bonus" line item. | Add an optional `bonusNoteKey` line inside `CompletionModal`'s `levelId === 2` branch only. |
| Throttling `level2-state` emissions during `'racing'` to ~10 Hz (every ~100ms) keeps the HUD mini race bar smooth without causing 60fps React re-renders. | Mini race bar looks choppy on 120Hz phones. | Use CSS `transition: left 120ms linear` on the mini-bar icons in `Level2Hud.tsx` (zero extra React renders). |

---

## 9. Validation & Failure Analysis

### Scenario Walkthroughs
1. **Happy Path (End-to-End):** User completes L1 (or visits `/?unlockAll=1`) → L2 unlocks on `LevelSelectScreen` → taps **Play Level 2** → `Level1Scene` shuts down cleanly → `Level2Scene` creates & emits `scene-ready` → `App.tsx` emits `audio-mute-set` + `level2-start` → Unni & Scooter race 7 stops → 5–7 correct choices yield `leadDelta > 0`, Unni crosses Swap Shop finish arch first → `level2-complete` persists `levels[2]` in `ProgressStore` → `CompletionModal` shows 1★–3★ and score `80–110`.
2. **Outage Test (LocalStorage & WebAudio Blocked):** Private browsing blocks `localStorage` and browser suspends `AudioContext`. `ProgressStore` falls back to in-memory cache; `sharedSoundManager` silently no-ops; `?unlockAll=1` still allows full play; zero uncaught exceptions.
3. **Change Test (Swap SVG → Illustrated PNGs):** Drop PNGs into `public/assets/level2/` and update `BootScene.ts` texture paths. **1 file changes** (`BootScene.ts`); `Level2Scene.ts`, `level2Engine.ts`, and all React components remain untouched.
4. **Testability Test:** `level2Data.test.ts`, `level2Engine.test.ts`, and `progress.test.ts` run in pure Node via Vitest with injected `RngFn` and in-memory `StorageLike` — zero mocks, zero DOM, zero Phaser.
5. **Deletion Test:** Removing Level 2 deletes `level2Data.ts`, `level2Engine.ts`, `level2SvgTextures.ts`, `Level2Scene.ts`, `Level2Hud.tsx`, `Level2DecisionCard.tsx` and reverts the L2 union branches in `EventBus.ts`, `App.tsx`, and `CompletionModal.tsx` without breaking a single Level 1 test.

### Verification Matrix (Aligned with Requirements §5)

| Layer | Command | Key Assertions |
|---|---|---|
| **Pure Systems** | `npm test` | `level2Data.test.ts` (7 stops, 1 eco + 1 wasteful each, all `TranslationKey`s exist in `en.ts`); `level2Engine.test.ts` (initial state, deterministic `RngFn` choice shuffle, `+15`/`+10` clamp `100`/`+1.0` lead, `+0`/`-15` clamp `10`/`-1.5` lead, no early elimination on 3+ mistakes, `7/7→3★/110`, `6/7→2★/95`, `5/7→1★/80`, `4/7→0★/60/lost`, `computeRacerVisualPositions` parity, pause/resume across all 4 pauseable states); `progress.test.ts` (5-level catalog titles, `isLevelUnlocked` before L1 win / after L1 win / `?unlockAll=1`, L3–L5 always locked). |
| **Static Types & Build** | `npm run typecheck && npm run build` | Zero TypeScript errors; strict layer boundaries; clean Vite bundle. |
| **Mobile E2E Smoke** | `npm run test:e2e` | Landscape (`844×390`): updated 5-level names, L2 locked initially; `/?unlockAll=1` unlocks L2 → enters Level 2 → `Level2Hud` renders → Stop 1 `Level2DecisionCard` appears → keyboard/tap choice works → praise/eco-tip works → Pause/Resume works → completes with zero console errors. Portrait (`390×844`): `RotateOverlay` visible on Level 2. |

---

## 10. Open Questions & Out-of-Scope Items

### Open Questions
1. **Locked Level 2 Hint Copy:** On `LevelSelectScreen`, should locked Level 2 display `"Complete Level 1 to unlock"` (distinct from `"Coming Soon"` on Levels 3–5) so children immediately understand how to unlock it? *(Recommended: yes — add `levelSelect.completePrev` in `en.ts` while keeping L3–L5 as `Coming Soon`.)*
2. **Escape Key on Level 1:** Should `Escape` also toggle Pause in Level 1 for consistency, or remain scoped to Level 2 for now? *(Recommended: support `Escape` cleanly in `App.tsx` for Level 2 now; optionally extend to Level 1 if desired.)*

### Out of Scope
- Playable Levels 3–5 (`Fox & Grapes`, `Home Clean Challenge`, `Plastic Monster`).
- Illustrated raster PNG art pass for Level 2 (texture keys are swap-ready).
- Malayalam (`ml`) translations and language switcher UI.
- Per-stop countdown timers or manual steering/pedaling between stops.
- Backend leaderboards or cloud sync.
