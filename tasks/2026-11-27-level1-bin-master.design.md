# Software Design: Eco Warriors MVP — Home, Level Select & Level 1 (Bin Master Challenge)

- **Date:** 2026-11-27
- **Requirements:** [2026-11-27-level1-bin-master.requirements.md](./2026-11-27-level1-bin-master.requirements.md)
- **Domain Glossary:** [GLOSSARY.md](../GLOSSARY.md)
- **Educational Rules:** [docs/WASTE_RULES.md](../docs/WASTE_RULES.md)
- **ADRs:** [ADR-0001](../docs/adr/0001-react-overlays-over-shared-phaser-canvas.md), [ADR-0002](../docs/adr/0002-programmatic-svg-assets-and-webaudio-sfx.md), [ADR-0003](../docs/adr/0003-lightweight-typed-i18n-and-versioned-localstorage.md)

---

## 1. Architectural Overview & Strict Layer Boundaries

Eco Warriors enforces a **hard three-layer separation** so every gameplay rule is 100% unit-testable in Node without a browser, Phaser owns the 60fps canvas without fighting React renders, and React owns crisp accessible mobile UI.

```mermaid
flowchart TB
  subgraph ReactLayer["React UI Layer (src/components/, src/App.tsx)"]
    App["App.tsx (Screen Router & HUD State)"]
    Home["HomeScreen"]
    Select["LevelSelectScreen"]
    HUD["Level1Hud"]
    Dialogue["UnniDialogueOverlay"]
    Pause["PauseModal"]
    Complete["CompletionModal"]
    Rotate["RotateOverlay"]
  end

  subgraph Bridge["Typed Bridge (src/game/EventBus.ts)"]
    Bus["EventBus (GameEventMap)"]
  end

  subgraph PhaserLayer["Phaser 3 Presentation Layer (src/game/scenes/, audio/, assets/)"]
    Boot["BootScene (SVG Texture Registration)"]
    Level1["Level1Scene (Park Parallax, Drag/Tap, Tweens, Particles)"]
    Sound["SoundManager (Procedural WebAudio)"]
    Assets["svgTextures.ts (Vector Definitions)"]
  end

  subgraph PureSystems["Pure TypeScript Domain Layer (src/game/systems/) — ZERO Phaser/React/DOM imports"]
    Engine["level1Engine.ts (Timer, Lives, Wave Queue, State Machine)"]
    Waste["wasteData.ts (4 Bins, 10 Items, Classifier)"]
    Scoring["scoring.ts (+10 / -5 Clamped, Star Rating)"]
    Progress["progress.ts (ProgressStore v1, 5-Level Catalog)"]
    I18n["i18n/ (en.ts, t() Formatter)"]
  end

  App --> Home & Select & HUD & Dialogue & Pause & Complete & Rotate
  App <-->|"Typed Events Only"| Bus
  App -->|"Read/Write Progress & Copy"| Progress & I18n
  Bus <-->|"Typed Events Only"| Level1
  Boot -->|"Loads"| Assets
  Boot -->|"Starts"| Level1
  Level1 -->|"Pure State Transitions"| Engine
  Level1 -->|"Reads Bin/Item Metadata"| Waste
  Level1 -->|"Plays SFX"| Sound
  Engine -->|"Classifies"| Waste
  Engine -->|"Computes Points & Stars"| Scoring
```

### Dependency Rules (Enforced by Code Review & Typecheck)

| Layer | Allowed Imports | Forbidden Imports |
|---|---|---|
| **`src/game/systems/*`** | Other `src/game/systems/*` modules only | `phaser`, `react`, `react-dom`, `window`, `document`, `localStorage` global |
| **`src/game/EventBus.ts`** | Pure types from `src/game/systems/*` | `phaser`, `react`, DOM globals |
| **`src/game/scenes/*`, `audio/*`, `assets/*`** | `phaser`, `EventBus`, `src/game/systems/*`, `src/game/config.ts` | `react`, `src/components/*` |
| **`src/components/*`, `src/App.tsx`** | `react`, `EventBus`, `PhaserGame`, `src/game/systems/*` (read-only types, `ProgressStore`, `i18n`) | `phaser` (except `PhaserGame.tsx`), `src/game/scenes/*`, `src/game/audio/*` |

---

## 2. Deletion Test Audit

Before committing to module boundaries, every candidate file was subjected to the **Deletion Test** (*"If we delete or merge this module, does clarity improve or do we lose an independent invariant/boundary?"*):

| Candidate | Decision | Rationale |
|---|---|---|
| Separate `lives.ts` and `timer.ts` files | **MERGED into `level1Engine.ts`** | Lives (`3 → 0`) and countdown timer (`60 → 0`, gated by `status === 'playing'`) are tiny invariants tightly coupled to Level 1's win/loss transitions. Keeping them as pure, exported helper functions inside `level1Engine.ts` eliminates micro-file indirection while keeping every rule 100% unit-testable. |
| Separate `ParkBackdropScene.ts` | **DELETED (merged into `Level1Scene.ts`)** | Running two scenes would duplicate sky/palm/Unni Kuttan rendering or require parallel scene orchestration. A single `Level1Scene` supporting `mode: 'menu' \| 'level1'` gives zero-flicker transitions (ADR-0001) and one source of truth for the Kerala park. |
| `src/game/scenes/SandboxScene.ts` | **DELETED** | Phase 0 proof-of-life scaffold is fully superseded by `Level1Scene.ts`. |
| Separate `WinModal.tsx` and `LossModal.tsx` | **MERGED into `CompletionModal.tsx`** | Both share the same backdrop, keyboard/touch trap, star/score summary container, and Replay / Level Select CTAs. Branching on `result.won` removes duplicate modal chrome. |
| Redux / Zustand / React Context store | **DELETED** | `App.tsx` manages 3 local pieces of state (`screen`, `hudSnapshot`, `progress`) driven by `EventBus` and `ProgressStore`. An external state library adds bundle size and boilerplate for zero gain. |
| `src/game/systems/scoring.ts` | **KEPT** | Scoring rules (`+10`, `-5` clamped at `0`) and star thresholds (`3★ / 2★ / 1★`) are reusable across Levels 1–5 and deserve isolated unit tests. |
| `src/game/systems/wasteData.ts` | **KEPT** | Canonical Kerala 4-bin & 10-item catalog plus pure classifier (`isCorrectBin`). Decouples educational content and child-safety key mapping from gameplay mechanics. |
| `src/game/systems/progress.ts` | **KEPT** | Encapsulates `eco_warriors_progress_v1` schema validation, monotonic `bestScore`/`bestStars`, fault-tolerant `StorageLike` IO, and the 5-level catalog. |
| `src/game/assets/svgTextures.ts` | **KEPT** | Isolates procedural/SVG vector strings from `BootScene.ts` so a future raster art pass replaces one file without touching scene logic (ADR-0002). |
| `src/game/audio/SoundManager.ts` | **KEPT** | Encapsulates `AudioContext` lazy creation, iOS/Android gesture unlock, oscillator synthesis, and mute gating so `Level1Scene` only calls semantic methods (`playCorrect()`, `playWrong()`, etc.). |

---

## 3. Target Directory Structure

```text
src/
├── App.tsx                             # Root screen router, EventBus listener, ProgressStore owner
├── main.tsx                            # React 19 entry point
├── styles/
│   └── global.css                      # Mobile landscape hygiene, safe-area insets, HUD & modal styles
├── components/
│   ├── HomeScreen.tsx                  # Title, Play CTA, Mute toggle, Kerala bin disclaimer
│   ├── LevelSelectScreen.tsx           # 5 level cards (L1 unlocked w/ best score & stars, L2–L5 locked)
│   ├── Level1Hud.tsx                   # Top bar: Pause, Mute, Sorted X/10, Timer, Score, 3 Hearts
│   ├── UnniDialogueOverlay.tsx         # Non-blocking educational/child-safety speech bubble
│   ├── PauseModal.tsx                  # Resume, Restart, Level Select
│   ├── CompletionModal.tsx             # Win summary (1★–3★) & encouraging Try Again screen
│   └── RotateOverlay.tsx               # Portrait orientation prompt (existing)
└── game/
    ├── config.ts                       # 1280×720 FIT config registering [BootScene, Level1Scene]
    ├── EventBus.ts                     # Strictly typed GameEventMap & TypedEventBus
    ├── PhaserGame.tsx                  # StrictMode-safe Phaser.Game mount/destroy wrapper
    ├── assets/
    │   └── svgTextures.ts              # Bundled SVG markup + texture key registry
    ├── audio/
    │   └── SoundManager.ts             # Procedural WebAudio SFX + mobile unlock + mute
    ├── scenes/
    │   ├── BootScene.ts                # Loads SVG textures, initializes SoundManager → Level1Scene
    │   └── Level1Scene.ts              # Park parallax, Unni Kuttan, 4 bins, drag/tap sorting, particles
    └── systems/                        # 100% pure TypeScript — ZERO Phaser/React/DOM imports
        ├── wasteData.ts                # BinId, WasteItemId, 4 bins, 10 items, pure classifier
        ├── scoring.ts                  # Score delta calculation (clamped ≥ 0) & star rating
        ├── level1Engine.ts             # Level 1 state machine (timer, lives, wave queue, drops)
        ├── progress.ts                 # ProgressStore (v1 schema, StorageLike) & 5-level catalog
        ├── i18n/
        │   ├── en.ts                   # Single source-of-truth English copy + child-safety tips
        │   └── index.ts                # Locale, TranslationKey, t(key, params?, locale?)
        └── __tests__/
            ├── wasteData.test.ts
            ├── scoring.test.ts
            ├── level1Engine.test.ts
            ├── progress.test.ts
            └── i18n.test.ts
```

---

## 4. Module Contracts & Data Schemas

### 4.1 `src/game/systems/wasteData.ts` (Waste Catalog & Classifier)

```ts
export type BinId = 'biodegradable' | 'plastic' | 'ewaste_hazardous' | 'glass_metal';

export type WasteItemId =
  | 'banana_peel' | 'veg_scraps' | 'dry_leaves'
  | 'pet_bottle' | 'chip_wrapper' | 'milk_packet'
  | 'aa_battery' | 'medicine_strip'
  | 'glass_jar' | 'tin_can';

export interface BinDefinition {
  readonly id: BinId;
  readonly labelKey: TranslationKey;
  readonly textureKey: string;
  readonly accentHex: string;
}

export interface WasteItemDefinition {
  readonly id: WasteItemId;
  readonly correctBin: BinId;
  readonly nameKey: TranslationKey;
  readonly hintKey: TranslationKey;
  readonly textureKey: string;
  readonly isChildSafetySensitive: boolean;
}

export function classifyWaste(itemId: WasteItemId, targetBinId: BinId): boolean;
export function getWasteItem(itemId: WasteItemId): WasteItemDefinition;
export function getBin(binId: BinId): BinDefinition;
```

```text
CONTRACT: wasteData.ts
GUARANTEES:
  - Exports exactly 4 immutable BinDefinitions and 10 immutable WasteItemDefinitions
    aligned with docs/WASTE_RULES.md.
  - classifyWaste(itemId, targetBinId) is pure, deterministic, and returns true iff
    targetBinId === getWasteItem(itemId).correctBin.
  - Every labelKey, nameKey, and hintKey is compile-time typed as TranslationKey.
  - Flags aa_battery, medicine_strip, and glass_jar with isChildSafetySensitive = true.
EXPECTS:
  - Valid WasteItemId / BinId arguments from callers.
DOES NOT:
  - Import Phaser, React, or DOM APIs.
  - Contain raw display strings (all copy lives in i18n/en.ts).
  - Mutate catalog arrays or store runtime game state.
```

---

### 4.2 `src/game/systems/scoring.ts` (Scoring & Star Rating)

```ts
export const SCORE_CORRECT_DELTA = 10;
export const SCORE_WRONG_DELTA = -5;
export const MAX_LEVEL1_SCORE = 100;

export type StarRating = 0 | 1 | 2 | 3;

export function applyScoreDelta(currentScore: number, isCorrect: boolean): {
  nextScore: number;
  pointsDelta: number;
};

export function calculateStars(params: {
  won: boolean;
  lives: number;
  score: number;
}): StarRating;
```

```text
CONTRACT: scoring.ts
GUARANTEES:
  - Correct sort adds +10; wrong sort subtracts 5, clamped at minimum 0 (Math.max(0, score - 5)).
  - pointsDelta reflects the actual applied change (e.g., 0 if score was already 0 on a wrong drop,
    or -5 otherwise; +10 on correct drop).
  - calculateStars returns:
      0 when won === false
      3 when won && lives === 3 && score >= 80
      2 when won && (lives >= 2 || score >= 60)
      1 when won && lives >= 1
  - 100% pure and stateless.
EXPECTS:
  - Non-negative finite integer inputs for currentScore and lives.
DOES NOT:
  - Track mutable score state, persist scores, or trigger audio/UI feedback.
```

---

### 4.3 `src/game/systems/level1Engine.ts` (Level 1 Pure State Machine)

Owns all Level 1 gameplay invariants: **60s timer**, **3 lives**, **staggered wave slots (4 visible at once)**, **drop evaluation**, **pause freeze**, and **win/loss resolution**.

```ts
export const LEVEL1_DURATION_SECONDS = 60;
export const LEVEL1_INITIAL_LIVES = 3;
export const LEVEL1_MAX_ACTIVE_SLOTS = 4;
export const LEVEL1_TIMER_URGENT_THRESHOLD = 10;

export type Level1Status = 'playing' | 'paused' | 'won' | 'lost';
export type Level1EndReason = 'completed' | 'timeout' | 'out_of_lives';

export interface ActiveSlotItem {
  readonly slotIndex: 0 | 1 | 2 | 3;
  readonly itemId: WasteItemId;
}

export interface Level1State {
  readonly status: Level1Status;
  readonly score: number;
  readonly lives: number;
  readonly timeRemaining: number;
  readonly sortedCount: number;
  readonly totalItems: number;
  readonly activeSlots: readonly (WasteItemId | null)[]; // length 4
  readonly queue: readonly WasteItemId[];
  readonly endReason: Level1EndReason | null;
  readonly stars: StarRating;
}

export interface DropResult {
  readonly state: Level1State;
  readonly outcome: 'ignored' | 'correct' | 'wrong';
  readonly pointsDelta: number;
  readonly feedbackKey: TranslationKey | null;
  readonly spawnedItem: ActiveSlotItem | null; // non-null when a vacated slot refills
}

export type RngFn = () => number; // returns [0, 1)

export function createLevel1State(rng?: RngFn): Level1State;
export function evaluateDrop(state: Level1State, itemId: WasteItemId, binId: BinId): DropResult;
export function tickTimer(state: Level1State, deltaSeconds?: number): Level1State;
export function pauseLevel1(state: Level1State): Level1State;
export function resumeLevel1(state: Level1State): Level1State;
export function isTimerUrgent(state: Level1State): boolean;
```

```text
CONTRACT: level1Engine.ts
GUARANTEES:
  - Immutable state transitions: every function returns a new Level1State and never mutates input.
  - createLevel1State(rng) shuffles all 10 waste items deterministically using rng (Fisher-Yates),
    fills all 4 activeSlots with the first 4 items, and places the remaining 6 in queue.
  - evaluateDrop when status !== 'playing' or itemId is not currently in activeSlots returns
    outcome: 'ignored' with unchanged state (prevents double-drop race conditions).
  - Correct drop:
      • Adds +10 score, increments sortedCount, vacates the item's slot.
      • Pops next item from queue into that exact vacated slot (staggered wave replenishment).
      • When sortedCount === totalItems (10), sets status = 'won', endReason = 'completed',
        and computes stars via scoring.calculateStars.
  - Wrong drop:
      • Keeps itemId in its original activeSlot (bounce-back invariant).
      • Deducts 1 life and applies -5 score (clamped at 0).
      • Returns the item's educational/child-safety hintKey as feedbackKey.
      • When lives reaches 0, sets status = 'lost', endReason = 'out_of_lives', stars = 0.
  - tickTimer(state, 1):
      • No-op unless status === 'playing' (frozen while 'paused', 'won', or 'lost').
      • Decrements timeRemaining clamped at 0; when 0 is reached, sets status = 'lost',
        endReason = 'timeout', stars = 0.
EXPECTS:
  - Caller (Level1Scene) ticks timer once per elapsed gameplay second and invokes evaluateDrop
    only when an item is dropped onto or tapped into a valid BinId (drops outside bins are
    visual-only bounce-backs in Phaser with zero engine call).
DOES NOT:
  - Call setInterval, Date.now, Math.random directly when rng is supplied, or import Phaser/DOM.
  - Perform animations, audio playback, or LocalStorage writes.
```

---

### 4.4 `src/game/systems/progress.ts` (Persistence & 5-Level Catalog)

```ts
export const PROGRESS_STORAGE_KEY = 'eco_warriors_progress_v1';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface LevelProgress {
  completed: boolean;
  bestScore: number;
  bestStars: StarRating;
}

export interface PlayerProgressV1 {
  version: 1;
  locale: Locale;
  soundMuted: boolean;
  levels: Record<number, LevelProgress>;
}

export interface LevelCatalogEntry {
  readonly id: 1 | 2 | 3 | 4 | 5;
  readonly titleKey: TranslationKey;
  readonly subtitleKey: TranslationKey;
  readonly unlockedInMvp: boolean;
}

export const LEVELS_CATALOG: readonly LevelCatalogEntry[]; // L1 unlocked, L2–L5 locked

export class ProgressStore {
  constructor(storage?: StorageLike | null);
  load(): PlayerProgressV1;
  save(progress: PlayerProgressV1): void;
  recordLevelWin(levelId: number, score: number, stars: StarRating): PlayerProgressV1;
  setSoundMuted(muted: boolean): PlayerProgressV1;
}
```

```text
CONTRACT: progress.ts
GUARANTEES:
  - Reads/writes a single JSON object under 'eco_warriors_progress_v1'.
  - recordLevelWin updates completed = true, bestScore = Math.max(prev, score),
    bestStars = Math.max(prev, stars) monotonically (never downgrades a prior best).
  - Gracefully recovers from null storage, SecurityError, QuotaExceededError, invalid JSON,
    or wrong schema version by returning safe defaults without throwing.
  - Exports LEVELS_CATALOG with all 5 levels (L1 unlocked, L2–L5 locked 'Coming Soon').
EXPECTS:
  - Browser caller injects window.localStorage (wrapped in try/catch); tests inject an in-memory
    mock or throwing StorageLike.
DOES NOT:
  - Reference window or localStorage directly at module top level.
  - Emit EventBus events or mutate React state.
```

---

### 4.5 `src/game/systems/i18n/` (`en.ts` & `index.ts`)

```ts
export type Locale = 'en' | 'ml';
export type TranslationKey = keyof typeof en;
export type TranslationParams = Record<string, string | number>;

export function t(key: TranslationKey, params?: TranslationParams, locale?: Locale): string;
```

```text
CONTRACT: i18n
GUARANTEES:
  - Single source of truth in en.ts; every UI label, bin name, item name, Unni Kuttan praise/hint,
    disclaimer, and modal message is referenced by a compile-time checked TranslationKey.
  - Supports {placeholder} interpolation (e.g., t('hud.progress', { count: 3, total: 10 })).
  - Every hint for aa_battery, medicine_strip, and glass_jar complies with docs/WASTE_RULES.md
    Section 4 (mandatory child-safety rules: adult supervision, no bare-hand broken glass,
    no opening/flushing medicines, no touching leaking batteries).
  - Falls back safely to 'en' if a future 'ml' key is missing.
EXPECTS:
  - Callers pass valid TranslationKey and matching placeholder names.
DOES NOT:
  - Import React, Phaser, or external i18n libraries.
```

---

### 4.6 `src/game/EventBus.ts` (Typed React ↔ Phaser Contract)

Extends the existing `TypedEventBus` by replacing the Phase 0 `ui-ping`/`game-pong` events with the full MVP `GameEventMap`:

```ts
export interface Level1HudSnapshot {
  status: Level1Status;
  score: number;
  lives: number;
  timeRemaining: number;
  sortedCount: number;
  totalItems: number;
  activeItemIds: WasteItemId[];
}

export interface GameEventMap {
  // React -> Phaser
  'navigate-scene': { mode: 'menu' | 'level1' };
  'level1-start': { seed?: number };
  'level1-pause': { paused: boolean };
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
}
```

```text
CONTRACT: EventBus.ts
GUARANTEES:
  - Every cross-boundary message is statically type-checked via GameEventMap.
  - on() returns an idempotent unsubscribe function; emit() iterates a snapshot of listeners
    so unsubscribing inside a handler never skips sibling listeners.
  - Zero Phaser or React imports.
EXPECTS:
  - React components unsubscribe in useEffect cleanup (React 19 StrictMode safe).
  - Phaser scenes unsubscribe all listeners on Phaser.Scenes.Events.SHUTDOWN.
DOES NOT:
  - Persist state, replay past events to late subscribers, or catch/swallow listener bugs silently.
```

---

### 4.7 `src/game/audio/SoundManager.ts` (Procedural WebAudio SFX)

```ts
export type SfxName = 'pickup' | 'correct' | 'wrong' | 'tick' | 'win' | 'lose' | 'click';

export class SoundManager {
  unlock(): void;                 // Creates/resumes AudioContext on first user gesture
  setMuted(muted: boolean): void;
  isMuted(): boolean;
  play(sfx: SfxName): void;       // No-op if muted, locked, or AudioContext unavailable
}
```

```text
CONTRACT: SoundManager.ts
GUARANTEES:
  - Zero external audio files; synthesizes lightweight, child-friendly tones using WebAudio
    oscillators and exponential gain ramps.
  - Never throws if WebAudio is unsupported (e.g., headless test environments) or suspended.
  - Respects mute state immediately on every play() call.
EXPECTS:
  - unlock() is invoked from a user gesture (pointerdown in Phaser or button click in React).
  - Initial mute state is synced from ProgressStore via 'audio-mute-set'.
DOES NOT:
  - Auto-play sound before user gesture or access localStorage directly.
```

---

### 4.8 `src/game/scenes/BootScene.ts` & `src/game/scenes/Level1Scene.ts` (Phaser Layer)

#### Logical `1280×720` Spatial Layout (No Overlaps with HUD or Safe Areas)

```text
+-------------------------------------------------------------------+ 0
|  [React Top HUD Safe Zone: y = 0..88, pointer-events: none]       |
+-------------------------------------------------------------------+ 88
|  Sky, drifting clouds, distant Kerala hills, swaying palms        |
|                                                                   |
|  [Unni Kuttan]         Park Grass Playfield (4 Spawn Slots)       |
|   x: 135, y: 390       Slot 0 (360,330)   Slot 1 (570,355)        |
|                        Slot 2 (790,330)   Slot 3 (1010,355)       |
+-------------------------------------------------------------------+ 460
|  4 Waste Bins (Drop Zones — generously spaced across bottom)      |
|  [Bio: x=260]  [Plastic: x=515]  [E-Waste: x=770]  [Glass: x=1025]|
|                          y = 585                                  |
+-------------------------------------------------------------------+ 720
```

#### Visual & Interaction Mechanics in `Level1Scene.ts`
1. **Park Parallax & Living World (Active in both `'menu'` and `'level1'` modes):**
   - Sky gradient, 3–4 gently drifting clouds (wrapping across `x = -120..1400`), layered green Kerala hills, 2–3 swaying coconut palms (`angle` sine tween), sunlit grass foreground, park bench/pathway accents.
   - **Unni Kuttan** anchored at `(135, 390)` with continuous idle breathing tween (`scaleY: 1.03, scaleX: 0.98, yoyo: true, repeat: -1, duration: 1400ms`).
2. **Mode Switching (`'menu'` vs `'level1'`):**
   - In `'menu'` mode: bins and waste items are hidden/disabled; park and idle Unni Kuttan animate serenely behind React Home / Level Select overlays.
   - On `'level1-start'`: initializes `this.state = createLevel1State(rng)` (using optional deterministic seed for tests), shows the 4 bins, spawns the 4 initial waste items into slots `0..3` with pop-in tweens, starts a 1000ms Phaser `TimeEvent` timer loop, and emits `'level1-state'`.
3. **Dual Input (Drag-and-Drop + Tap-to-Select Fallback):**
   - Every waste item sprite has a padded interactive hit area (`≥ 96×96` logical px) and `draggable: true`.
   - **Drag:**
     - `dragstart`: clears any tap selection, kills conflicting tweens, lifts sprite to `pointer.y - 24` and `scale: 1.12`, sets depth above other items, sets Unni Kuttan to `thinking`, plays `pickup` SFX.
     - `dragenter` over bin drop zone: bin scales to `1.06` with highlight glow; resets to `1.0` on `dragleave`.
     - `drop` onto bin zone: calls `handleSortAttempt(itemId, binId)`.
     - `dragend` with `dropped === false` (outside any bin): tweens smoothly back to slot (`Back.easeOut`, `220ms`) with **zero penalty**.
   - **Tap-to-Select → Tap-Bin:**
     - Short pointer tap on a waste item (movement `< 10px` before `pointerup`) toggles selection: draws/shows a pulsing highlight ring around the item and sets Unni Kuttan to `thinking`.
     - Tapping another item switches selection; tapping the same item deselects it.
     - Tapping any bin while an item is selected tweens the selected item smoothly to the bin (`180ms`) and calls `handleSortAttempt(selectedItemId, binId)`.
4. **Feedback & Reactions (`handleSortAttempt`):**
   - Calls `evaluateDrop(this.state, itemId, binId)`.
   - On `'correct'`:
     - Plays `correct` SFX; tweens item shrinking into bin (`160ms`), emits 10 star particles at bin mouth, destroys sorted item sprite.
     - Kills conflicting tweens on Unni Kuttan, swaps texture to `unni_happy`, plays squash-and-stretch (`scaleX: 1.15, scaleY: 0.88 → 1.0`), returns to `unni_idle` + breathing after `900ms`.
     - If `result.spawnedItem` exists, pops the new item into `result.spawnedItem.slotIndex`.
     - Emits `'level1-feedback'` (`kind: 'correct'`) and `'level1-state'`.
   - On `'wrong'`:
     - Plays `wrong` SFX; tweens item back to its home slot (`Back.easeOut`, `220ms`).
     - Swaps Unni Kuttan to `unni_oops`, runs gentle horizontal shake (`±8px`, 2 repeats), returns to `unni_idle` after `1100ms`.
     - Emits `'level1-feedback'` (`kind: 'wrong'`, item's child-safety/educational `hintKey`) and `'level1-state'`.
   - On terminal state (`status === 'won' || status === 'lost'`):
     - Stops timer event, disables item/bin input, plays `win` or `lose` SFX, emits `'level1-complete'`.
5. **Pause & Shutdown Safety:**
   - `'level1-pause'` calls `pauseLevel1` / `resumeLevel1`, toggles Phaser `input.enabled` for gameplay sprites, and pauses/resumes the 1s timer event cleanly.
   - `this.events.once(Phaser.Scenes.Events.SHUTDOWN, ...)` unsubscribes all `EventBus` listeners and clears timers.

```text
CONTRACT: Level1Scene.ts
GUARANTEES:
  - Never implements scoring, lives, timer, or classification math inline; delegates 100%
    to src/game/systems/level1Engine.ts.
  - Emits 'scene-ready' once mounted, 'level1-state' after every state transition,
    'level1-feedback' on every evaluated drop, and 'level1-complete' exactly once per run.
  - Cleans up all EventBus subscriptions and timers on Phaser.Scenes.Events.SHUTDOWN.
  - Unlocks SoundManager on first pointerdown.
EXPECTS:
  - BootScene has registered all SVG texture keys from svgTextures.ts before starting Level1Scene.
  - React overlays keep pointer-events: none over the playable canvas area.
DOES NOT:
  - Import React, read/write localStorage directly, or render HUD counters/modals in Phaser text.
```

---

### 4.9 `src/App.tsx` & `src/components/*` (React UI Overlay Layer)

#### Screen & Overlay State Machine in `App.tsx`
- `screen: 'home' | 'level-select' | 'level1'`
- `hud: Level1HudSnapshot | null` (updated exclusively by `'level1-state'`)
- `feedback: GameEventMap['level1-feedback'] | null` (auto-clears after `3500ms` or on next feedback/screen change)
- `completion: GameEventMap['level1-complete'] | null` (set by `'level1-complete'`; immediately calls `progressStore.recordLevelWin(1, score, stars)` when `won === true`)
- `progress: PlayerProgressV1` (initialized once from `ProgressStore(safeLocalStorage)`)

#### Pointer-Event & Mobile Hygiene Contract
- Root overlay wrapper uses `pointer-events: none`; only interactive cards, HUD buttons, and active modals set `pointer-events: auto`.
- Every interactive control enforces `min-width: 44px; min-height: 44px` and respects `env(safe-area-inset-top/right/bottom/left)`.
- Every visible string is resolved via `t(key, params, progress.locale)`.
- `RotateOverlay` remains CSS media-query driven (`@media (orientation: portrait) and (max-width: 900px)`).

```text
CONTRACT: React UI Layer (App.tsx & src/components/*)
GUARANTEES:
  - Mounts PhaserGame exactly once at the root; never unmounts/remounts Phaser when switching
    between Home, Level Select, and Level 1.
  - Syncs initial soundMuted preference to Phaser on 'scene-ready' and whenever the user
    toggles Mute.
  - Persists Level 1 wins to ProgressStore immediately upon receiving 'level1-complete'.
  - Unsubscribes all EventBus listeners in useEffect cleanup (React 19 StrictMode safe).
  - Contains zero hardcoded user-facing strings (all via t()).
EXPECTS:
  - Phaser emits 'scene-ready', 'level1-state', 'level1-feedback', and 'level1-complete'
    conforming to GameEventMap.
DOES NOT:
  - Import phaser (outside PhaserGame.tsx), run requestAnimationFrame gameplay loops,
    or duplicate scoring/timer/classification logic.
```

---

## 5. Key Interaction Flows

### 5.1 Sort Cycle (Drag-and-Drop & Tap-to-Select)

```mermaid
sequenceDiagram
  actor Player
  participant Scene as Level1Scene (Phaser)
  participant Engine as level1Engine (Pure TS)
  participant Sound as SoundManager
  participant Bus as EventBus
  participant React as App + HUD + Dialogue

  Player->>Scene: Drag item onto bin (or Tap item -> Tap bin)
  Scene->>Engine: evaluateDrop(state, itemId, binId)
  Engine-->>Scene: DropResult { state, outcome, pointsDelta, feedbackKey, spawnedItem }

  alt outcome === 'correct'
    Scene->>Sound: play('correct')
    Scene->>Scene: Shrink into bin + 10 star particles + Unni 'happy' + pop spawnedItem
  else outcome === 'wrong'
    Scene->>Sound: play('wrong')
    Scene->>Scene: Bounce item back to slot (Back.easeOut) + Unni 'oops' shake
  end

  Scene->>Bus: emit('level1-feedback', ...)
  Scene->>Bus: emit('level1-state', snapshot)
  Bus-->>React: Update HUD (score/lives/sorted) & show UnniDialogueOverlay

  opt state.status === 'won' or 'lost'
    Scene->>Sound: play(won ? 'win' : 'lose')
    Scene->>Bus: emit('level1-complete', summary)
    Bus-->>React: Record win in ProgressStore & show CompletionModal
  end
```

### 5.2 Pause / Resume & Safe Teardown
1. Player taps HUD **Pause** (`≥ 44×44px`) → React emits `'level1-pause' { paused: true }` → `Level1Scene` calls `pauseLevel1(state)`, pauses its 1s timer event, disables gameplay drag/tap input, and emits updated `'level1-state'` (`status: 'paused'`) → React renders `PauseModal`.
2. **Resume** emits `'level1-pause' { paused: false }`; **Restart** emits `'level1-start' {}`; **Level Select** emits `'navigate-scene' { mode: 'menu' }` and switches React `screen` to `'level-select'`.

---

## 6. Verification & Test Strategy

| Layer | Tool | What Is Verified |
|---|---|---|
| **Pure Systems** | Vitest (`npm test`) | `wasteData.test.ts` (4 bins, 10 items, valid `TranslationKey`s, child-safety flags); `scoring.test.ts` (`+10`, `-5` clamped at `0`, `3★/2★/1★/0★` boundaries); `level1Engine.test.ts` (seeded deterministic shuffle, 4-slot staggered wave replenishment, bounce-back on wrong drop, pause freezes timer, timeout loss, 0-lives loss, win after 10 items, ignored drops after game over); `progress.test.ts` (`eco_warriors_progress_v1` round-trip, monotonic `bestScore`/`bestStars`, corrupted JSON & throwing storage recovery); `i18n.test.ts` (interpolation & child-safety copy assertions). |
| **Static Types & Bundle** | `npm run typecheck && npm run build` | Zero TypeScript errors across all layers; strict boundary adherence; clean Vite production bundle. |
| **End-to-End Mobile Flows** | Playwright (`npm run test:e2e`) | Landscape (`844×390`): Home Screen over visible canvas → Play → Level Select (5 cards, L2–L5 locked) → Level 1 → HUD shows `01:00`/`60`, `3` lives, `0` score, `0 / 10` → Pause freezes timer → Resume resumes countdown → Mute toggles cleanly → zero console errors. Portrait (`390×844`): `RotateOverlay` visible. |
