# Requirements: Eco Warriors MVP — Home, Level Select & Level 1 (Bin Master Challenge)

- **Date:** 2026-11-27
- **Target Audience:** Children & youth ages 10–17 in Kerala (mobile-first landscape `1280×720`)
- **Educational Reference:** [docs/WASTE_RULES.md](../docs/WASTE_RULES.md)
- **Domain Glossary:** [GLOSSARY.md](../GLOSSARY.md)
- **Architecture Decisions:** [ADR-0001](../docs/adr/0001-react-overlays-over-shared-phaser-canvas.md), [ADR-0002](../docs/adr/0002-programmatic-svg-assets-and-webaudio-sfx.md), [ADR-0003](../docs/adr/0003-lightweight-typed-i18n-and-versioned-localstorage.md)

---

## 1. Scope & Non-Goals

### In Scope (MVP)
1. **Home Screen** — Branded Eco Warriors title, Unni Kuttan greeting over the animated Kerala park canvas, Play CTA (→ Level Select), Sound Mute toggle, and brief educational disclaimer footer (bin colors vary by local body).
2. **Level Select Screen** — 5 level cards in a landscape-friendly layout:
   - **Level 1: Bin Master Challenge** (Park) — Unlocked; shows completion badge, `bestStars` (0–3★), and `bestScore` from LocalStorage.
   - **Level 2: Plastic Patrol** — Locked (`Coming Soon`).
   - **Level 3: Compost Hero** — Locked (`Coming Soon`).
   - **Level 4: Home Clean** — Locked (`Coming Soon`).
   - **Level 5: Haritha Champion** — Locked (`Coming Soon`).
3. **Level 1: Bin Master Challenge** — Full interactive waste-segregation game in the animated park:
   - 60-second countdown timer, 3 lives, `+10` correct / `-5` wrong (clamped at 0).
   - 4 waste categories/bins & 10 waste items spawned in staggered waves (3–4 active at once).
   - Drag-and-drop (generous hitboxes + lift offset) **and** Tap-Item → Tap-Bin accessibility fallback.
   - Unni Kuttan (`idle`, `happy`, `thinking`, `oops`) tween animations + educational feedback hints (including mandatory child-safety tips).
   - Pause modal (Resume / Restart / Level Select) that freezes the timer.
4. **Completion & Try Again Screen** — Win summary (score, stars 1★–3★, time remaining, eco-habit takeaway, Replay / Level Select) and encouraging Loss screen on 0 lives or timeout.
5. **Persistence & i18n Foundation** — Versioned `eco_warriors_progress_v1` LocalStorage store and typed English dictionary (`en.ts`) ready for Malayalam (`ml`).
6. **Mobile Landscape Hygiene** — `RotateOverlay` in portrait, `44×44px` minimum touch targets, `env(safe-area-inset-*)`, WebAudio unlock on first gesture.

### Out of Scope (Non-Goals for MVP)
- Playable Levels 2–5 (locked teasers only).
- Malayalam (`ml`) translations or language switcher UI (architecture and dictionary keys only).
- Backend accounts, leaderboards, or cloud sync.
- Sanitary Waste stream (deferred to Level 4: *Home Clean*).

---

## 2. Level 1 Gameplay Specification

### 2.1 Core Rules & State Machine
- **Timer:** Starts at `60` seconds, ticks down every `1s` while `status === 'playing'`. Frozen while `status === 'paused'`. Reaching `0` ends the run with `status === 'lost'` (`reason: 'timeout'`).
- **Lives:** Starts at `3`. Each wrong-bin drop deducts `1` life. Reaching `0` ends the run with `status === 'lost'` (`reason: 'out_of_lives'`).
- **Scoring:**
  - Correct bin drop: `+10` points.
  - Wrong bin drop: `-5` points, **clamped at minimum `0`** (`Math.max(0, score - 5)`).
  - Maximum possible score: `100` points (10 items × 10 pts with 0 mistakes).
- **Spawning (Staggered Waves):**
  - The 10 items are shuffled at level start (injectable RNG for deterministic tests).
  - Up to **4 items** are visible on designated park grass slots at a time (minimum 3–4 until the remaining queue has fewer).
  - When an item is sorted into its **correct** bin, it animates into the bin (shrink + pop + 8–12 star particles) and the next queued item smoothly pops into the vacated park slot.
- **Wrong-Bin Behavior (Bounce-Back):**
  - Item does **not** disappear; it tweens back to its park slot (`Back.easeOut`, ~220ms).
  - Deducts `1` life and `5` points (clamped at 0).
  - Triggers Unni Kuttan `oops` pose + soft horizontal shake + concise educational hint explaining which bin it belongs to and why.
- **Invalid Drop (Outside Any Bin):**
  - Item tweens smoothly back to its park slot (`Back.easeOut`, ~220ms) with **no penalty** to score or lives.
- **Win Condition & Star Rating:**
  - **Win:** All `10` items sorted before timer hits `0` with `lives > 0`.
  - **Stars:**
    - `3★`: `lives === 3` AND `score >= 80` (perfect or near-perfect run; note 3 lives implies 0 wrong drops → 100 pts, so `lives === 3 && score >= 80` cleanly awards 3★).
    - `2★`: `lives >= 2` OR `score >= 60`.
    - `1★`: Completed (`all 10 sorted`, `lives >= 1`).
  - Persist `completed = true`, `bestScore = max(prev, score)`, `bestStars = max(prev, stars)` immediately on win.

### 2.2 The 4 Waste Bins
Each bin displays a distinct color, clear icon, and concise label (from `i18n`):
1. **Biodegradable** (`biodegradable`) — Green bin, leaf/compost icon.
2. **Plastic** (`plastic`) — Blue bin, bottle/recycle icon.
3. **E-Waste & Hazardous** (`ewaste_hazardous`) — Red/Amber bin, battery/warning icon.
4. **Glass & Metal** (`glass_metal`) — Yellow/Teal bin, jar/can icon.

### 2.3 The 10 Waste Items & Mandatory Child-Safety Copy

| # | Item ID | Display Name | Correct Bin | Educational / Child-Safety Hint (on wrong drop or praise) |
|---|---|---|---|---|
| 1 | `banana_peel` | Banana Peel | `biodegradable` | Fruit peels rot naturally—compost them at home instead of mixing with plastic! |
| 2 | `veg_scraps` | Vegetable Scraps | `biodegradable` | Kitchen vegetable scraps make rich compost for plants! |
| 3 | `dry_leaves` | Dry Leaves | `biodegradable` | Dry leaves belong in Biodegradable—great for mulching or composting! |
| 4 | `pet_bottle` | Plastic Water Bottle | `plastic` | Rinse and dry plastic bottles before handing them to Haritha Karma Sena. Never burn plastic! |
| 5 | `chip_wrapper` | Chip Wrapper | `plastic` | Shake clean and dry plastic wrappers for monthly Haritha Karma Sena dry-waste collection. |
| 6 | `milk_packet` | Milk Packet | `plastic` | Rinse and dry milk packets completely so they stay clean for recycling! |
| 7 | `aa_battery` | Used AA Battery | `ewaste_hazardous` | **Child-safety:** Batteries contain harmful metals. Keep separate and ask an adult to store them safely for E-Waste drives—never touch leaking batteries! |
| 8 | `medicine_strip` | Expired Medicine Strip | `ewaste_hazardous` | **Child-safety:** Never open, swallow, or flush expired medicines. Ask an adult to keep them out of reach for special collection drives! |
| 9 | `glass_jar` | Empty Glass Jar | `glass_metal` | Rinse empty glass jars for scheduled Glass & Metal drives. (If glass ever breaks, ask an adult to sweep and pack it safely—never use bare hands!) |
| 10 | `tin_can` | Tin Can | `glass_metal` | Empty, rinsed tin and aluminium cans go in Glass & Metal for recycling! |

> **Child-Safety Audit Gate:** Every string in `en.ts` must comply with Section 4 of `docs/WASTE_RULES.md` (no bare-hand handling of broken glass, leaking batteries, or expired medicines).

---

## 3. Controls, UX & Accessibility

### 3.1 Input Modes
- **Primary (Drag-and-Drop):**
  - Generous touch hitbox (`≥ 96×96` logical px) on every waste item.
  - On `dragstart`: lift item `y - 24` above pointer and scale `1.12` so fingers never obscure it; Unni Kuttan switches to `thinking`.
  - On `dragenter` over a bin: bin scales `1.06` with subtle highlight glow; resets on `dragleave`.
- **Fallback (Tap-to-Select → Tap-Bin):**
  - Tapping a waste item selects it (pulsing highlight ring + Unni Kuttan `thinking`).
  - Tapping a bin while an item is selected tweens the item into that bin and evaluates the same sort rule.
  - Tapping another item switches selection; tapping the same item deselects it.

### 3.2 HUD & Modals (React)
- **Top HUD Bar** (respects `env(safe-area-inset-*)`, all buttons `≥ 44×44px`):
  - Left: **Pause** button, **Mute/Unmute** button.
  - Center: **Progress** (`Sorted: X / 10`), **Timer** (`00:60`, pulses amber/red at `≤ 10s`).
  - Right: **Score** (`0` pts), **Lives** (3 heart icons).
- **Unni Kuttan Hint Toast:** Compact, non-blocking speech bubble anchored near Unni Kuttan (auto-dismisses after ~3.5s or on next sort).
- **Pause Modal:** Freezes timer and disables canvas input; actions: **Resume**, **Restart Level**, **Level Select**.
- **Completion / Try Again Modal:**
  - **Win:** Celebratory badge, 1★–3★ display, final score, best score, time left, short Kerala eco-fact, **Play Again** & **Level Select** buttons.
  - **Loss:** Encouraging Unni Kuttan message ("Great try! Every Eco Warrior learns by practicing!"), items sorted count, **Try Again** & **Level Select** buttons.

---

## 4. Technical Architecture & EventBus Contract

### 4.1 Pure Systems (`src/game/systems/` — zero Phaser/DOM imports)
- `wasteData.ts` — 4 bin definitions, 10 waste item definitions (IDs, category, texture keys, i18n keys).
- `level1Engine.ts` — Pure state machine for Level 1 (`createLevel1State`, `evaluateDrop`, `tickTimer`, `pause`, `resume`, `calculateStars`).
- `progress.ts` — `ProgressStore` for `eco_warriors_progress_v1` with injectable `StorageLike`.
- `i18n/en.ts` & `i18n/index.ts` — Typed dictionary + `t(key, params?, locale?)`.

### 4.2 Typed EventBus (`src/game/EventBus.ts`)
- **React → Phaser:**
  - `navigate-scene`: `{ mode: 'menu' | 'level1' }`
  - `level1-start`: `{ seed?: number }`
  - `level1-pause`: `{ paused: boolean }`
  - `audio-mute-set`: `{ muted: boolean }`
- **Phaser → React:**
  - `scene-ready`: `{ sceneKey: string }`
  - `level1-state`: `{ status, score, lives, timeRemaining, sortedCount, totalItems, activeItemIds }`
  - `level1-feedback`: `{ kind: 'correct' | 'wrong'; itemId: string; binId: string; messageKey: string; pointsDelta: number }`
  - `level1-complete`: `{ won: boolean; reason: 'completed' | 'timeout' | 'out_of_lives'; score: number; stars: 0 | 1 | 2 | 3; timeRemaining: number; sortedCount: number }`

---

## 5. Acceptance Criteria & Verification Plan

1. **Unit Tests (Vitest — `npm test`):**
   - `level1Engine.test.ts`: `+10` correct, `-5` wrong clamped at `0`, bounce-back keeps item active, staggered wave replenishment up to 4 active until 10 cleared, timer countdown & pause freeze, timeout loss, 0-lives loss, star thresholds (`3★`, `2★`, `1★`).
   - `wasteData.test.ts`: Exactly 4 bins, 10 items, all mapped to valid bins, all i18n keys exist in `en.ts`.
   - `progress.test.ts`: Read/write `eco_warriors_progress_v1`, `bestScore`/`bestStars` monotonic updates, graceful fallback on corrupted JSON or throwing storage.
   - `i18n.test.ts`: Parameter interpolation and key resolution.
2. **Typecheck & Build (`npm run typecheck && npm run build`):** Zero TypeScript errors, clean production bundle.
3. **E2E Smoke Tests (Playwright — `npm run test:e2e`):**
   - Landscape (`844×390`): Home Screen renders over visible Phaser canvas → click Play → Level Select shows 5 levels with Levels 2–5 locked → click Level 1 → HUD shows `60`, `3` lives, `0` score, `0 / 10` → Pause freezes timer → Resume works → zero console errors.
   - Portrait (`390×844`): `RotateOverlay` is visible.
