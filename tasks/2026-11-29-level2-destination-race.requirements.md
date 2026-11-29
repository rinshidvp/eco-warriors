# Requirements: Eco Warriors — Level 2 (Destination Race)

- **Date:** 2026-11-29
- **Target Audience:** Children & youth ages 10–17 in Kerala (mobile-first landscape `1280×720`)
- **Educational Reference:** [docs/WASTE_RULES.md](../docs/WASTE_RULES.md)
- **Domain Glossary:** [GLOSSARY.md](../GLOSSARY.md)
- **Architecture Decisions:** [ADR-0001](../docs/adr/0001-react-overlays-over-shared-phaser-canvas.md), [ADR-0002](../docs/adr/0002-programmatic-svg-assets-and-webaudio-sfx.md), [ADR-0003](../docs/adr/0003-lightweight-typed-i18n-and-versioned-localstorage.md)
- **Related Spec:** [Level 1 Requirements](./2026-11-27-level1-bin-master.requirements.md)

---

## 1. Scope & Non-Goals

### In Scope
1. **Updated 5-Level Catalog (`LEVELS_CATALOG` & `en.ts`)** — Update the Level Select catalog titles and subtitles to:
   - **Level 1: Bin Master Challenge** — Unlocked by default.
   - **Level 2: Destination Race** — Unlocked after completing Level 1 (`progress.levels[1]?.completed === true`), plus an optional `?unlockAll=1` URL query parameter for QA and teacher/student demos (read-only bypass; does not mutate `localStorage`).
   - **Level 3: Fox & Grapes** — Locked (`Coming Soon`).
   - **Level 4: Home Clean Challenge** — Locked (`Coming Soon`).
   - **Level 5: Plastic Monster** — Locked (`Coming Soon`).
2. **Level 2: Destination Race (Side-Scrolling Kerala Road Race)** — Full 7-stop daily eco-habit journey where **Unni Kuttan** races against a playful **Rival (Litter-Bug Scooter)** from Home → School → Swap Shop:
   - Dedicated Phaser `Level2Scene` (`1280×720` centered safe playfield with full-bleed `DPR ≤ 2×` Kerala road parallax).
   - Pure TypeScript game engine (`level2Engine.ts`) and stop dataset (`level2Data.ts`) with zero Phaser/DOM imports.
   - React HUD (`Level2Hud.tsx`), React Decision & Eco-Tip Overlay (`Level2DecisionCard.tsx`), Pause modal, and generalized `CompletionModal.tsx` supporting both Level 1 and Level 2.
   - Programmatic SVG/vector textures for Level 2 assets (ADR-0002), keyed cleanly so illustrated PNGs can drop in later without touching scene logic.
   - Full mobile touch + desktop keyboard support (`1`/`2`, `ArrowLeft`/`ArrowRight` + `Enter`/`Space`, `Escape`).
   - Procedural WebAudio SFX additions (speed boost whoosh, gentle scooter sputter) via existing `SoundManager`.
3. **Persistence & i18n** — Save Level 2 completion, `bestScore`, and `bestStars` in `eco_warriors_progress_v1`; author all new copy strictly via typed keys in `src/game/systems/i18n/en.ts` (ready for Malayalam `ml`).

### Out of Scope (Non-Goals)
- Playable Levels 3–5 (locked teasers only).
- Illustrated raster PNG art pass for Level 2 (deferred; programmatic SVG textures ship first with swap-ready texture keys).
- Malayalam (`ml`) translations or language switcher UI.
- Per-stop countdown timers or physics-based manual steering/pedaling between stops.
- Backend leaderboards or cloud sync.

---

## 2. Level 2 Gameplay Specification

### 2.1 Core Loop & State Machine
- **Journey Structure:** 7 sequential stops representing a Kerala student's day, followed by a final sprint to the **Swap Shop Finish Line**.
- **States (`Level2Status`):**
  - `'racing'` — Unni Kuttan and the Litter-Bug Scooter auto-run along the scrolling Kerala road toward the next stop (or finish arch after Stop 7). Segment duration is ~2.2–2.8s (faster briefly during a speed boost, slower briefly after a wrong choice).
  - `'decision'` — Road smoothly decelerates to a halt at the stop landmark; React `Level2DecisionCard` appears. **Untimed** so children can read carefully without stress.
  - `'feedback_correct'` — Player picked the eco-friendly choice. Brief celebratory praise toast (~1.6s auto-resume) while Unni triggers `happy` + speed boost and pulls ahead.
  - `'feedback_wrong'` — Player picked the wasteful choice. Educational eco-tip card stays visible until the player taps **"Keep Racing"** (or presses `Enter`/`Space`), ensuring the child reads the tip. Resuming triggers a brief slow-down sputter as the Rival pulls ahead.
  - `'paused'` — Freezes scene tweens, road scrolling, and timers; shows `PauseModal` (Resume / Restart / Level Select).
  - `'won'` / `'lost'` — After Stop 7's final sprint crosses the Swap Shop finish arch, emits `level2-complete` and displays the generalized `CompletionModal`.
- **No Early Elimination:** Even if the player makes 3+ mistakes, the race **continues through all 7 stops** so every child experiences the complete educational journey before the Rival crosses the finish line first.

### 2.2 Energy, Deterministic Race Lead, Scoring & Star Thresholds
- **Energy Meter (`energy`, `10`–`100`):**
  - Starts at `50%`.
  - Correct choice: `+10%` (clamped to `100%`).
  - Wrong choice: `-15%` (clamped to `10%`).
- **Deterministic Race Lead (`leadDelta`):**
  - Starts at `0` (neck-and-neck at the starting line).
  - Correct choice: `leadDelta += 1.0` (Unni pulls ahead).
  - Wrong choice: `leadDelta -= 1.5` (Litter-Bug Scooter pulls ahead).
  - Mathematical guarantee across 7 stops (`leadDelta = 2.5 * correctCount - 10.5`):
    - `7/7` correct (0 mistakes): `+7.0` → Unni wins decisively.
    - `6/7` correct (1 mistake): `+4.5` → Unni wins comfortably.
    - `5/7` correct (2 mistakes): `+2.0` → Unni edges across the finish line first.
    - `4/7` correct (3 mistakes): `-0.5` → Rival edges across the finish line first.
    - `≤ 3/7` correct (4+ mistakes): `≤ -3.0` → Rival wins clearly.
  - `Level2Scene` maps `leadDelta` smoothly to the horizontal screen separation between Unni Kuttan and the Litter-Bug Scooter so visual race standing always matches the deterministic win/loss outcome.
- **Scoring:**
  - Correct choice: `+15` points.
  - Wrong choice: `+0` points (no negative deduction; energy & race lead are the penalty).
  - Finish-line Win Bonus: `+5` points if Unni wins (`correctCount >= 5`).
  - **Maximum Score:** `110` (`7 × 15 + 5`). Minimum winning score: `80` (`5 × 15 + 5`).
- **Win Condition & Star Rating:**
  - **Win:** `correctCount >= 5` (0–2 mistakes; `leadDelta > 0`).
  - **Loss:** `mistakes >= 3` (`correctCount <= 4`; `leadDelta < 0`).
  - **Stars:**
    - `3★`: `7 / 7` correct (`0` mistakes)
    - `2★`: `6 / 7` correct (`1` mistake)
    - `1★`: `5 / 7` correct (`2` mistakes)
    - `0★`: Loss (`≤ 4 / 7` correct)
  - Persist `completed = true`, `bestScore = max(prev, score)`, `bestStars = max(prev, stars)` under `levels[2]` immediately on win via `ProgressStore.recordLevelWin(2, score, stars)`.

### 2.3 The 7-Stop Day Journey
Each stop has **2 choices** (1 eco-friendly, 1 wasteful). Left/right display order is randomized per run using an injectable RNG (`RngFn`) so children cannot memorize a fixed side and Vitest tests stay deterministic.

| Stop # | Stop ID | Setting / Landmark | Scenario Prompt | Eco-Friendly Choice (Correct) | Wasteful Choice (Wrong) | Eco-Tip (Shown on Wrong / Praise) |
|---|---|---|---|---|---|---|
| 1 | `brushing_tap` | Home (Morning) | You are brushing your teeth before school. What do you do with the tap? | Turn off the tap while brushing and turn it on only to rinse | Leave the tap running continuously until you finish | Turning off the tap while brushing saves liters of clean Kerala drinking water every single morning! |
| 2 | `breakfast_waste` | Home (Kitchen/Yard) | Some vegetable peels and breakfast scraps are left over. Where should they go? | Put them in the home biodegradable / compost bin | Toss them into the open compound or roadside plot | Composting wet food scraps at home turns waste into rich soil for plants and keeps neighborhoods clean! |
| 3 | `bus_wrapper` | School Bus | You finish a chocolate on the school bus. What do you do with the plastic wrapper? | Keep it safely in your pocket or bag until you reach the school dry-waste bin | Toss the wrapper out of the bus window onto the road | Plastic wrappers never rot and clog Kerala drains. Hold onto dry waste until you find a clean dry-waste bin! |
| 4 | `midday_meal` | School (Lunch) | It is mid-day meal time at school. How do you serve and finish your meal? | Take only what you can eat, and put any unavoidable scraps in the bio bin | Pile your plate high and dump half the food into the trash | Taking only what you can finish prevents food waste, and biodegradable bins turn unavoidable scraps into compost! |
| 5 | `paper_boats` | School (Rainy Break) | Your friends are making paper boats during break. Which paper do you use? | Fold boats from used scrap paper or old newspapers | Tear fresh, blank pages out of your new notebook | Reusing scrap paper saves trees and water—save fresh notebook pages for studying! |
| 6 | `faded_dress` | Home (Afternoon) | You are getting ready to visit a cousin. Your favorite shirt is clean and fits well, just slightly faded. | Wear the clean, comfortable shirt proudly—reusing clothes reduces textile waste | Insist on buying a brand-new outfit just because it is slightly faded | Making new clothes uses huge amounts of water and energy. Reusing clean, wearable clothes is a superpower! |
| 7 | `swap_shop_donate` | Swap Shop (Finish) | You have outgrown clothes to donate at the community Swap Shop. How do you prepare them? | Wash, fold, and check for tears so another child can wear them happily | Stuff unwashed, torn clothes loosely into a plastic bag | Checking for tears, washing, and folding clothes shows respect and ensures donated items are truly reused at the Swap Shop! |

> **Child-Safety & Kerala Alignment Gate:** All copy in `en.ts` must stay positive, age-appropriate (ages 10–17), and aligned with `docs/WASTE_RULES.md` (source-level segregation, anti-littering, reuse/Swap Shop culture).

---

## 3. Controls, UX & Accessibility

### 3.1 Mobile Touch & Keyboard Controls
- **Between Stops:** Auto-run (no continuous hold/tap required so children focus cleanly on reading and eco-decisions).
- **Decision Card (`Level2DecisionCard.tsx`):**
  - **Mobile Touch:** Two large, high-contrast choice buttons (`≥ 44×44px` minimum, styled as generous landscape cards) with clear icons and readable copy. Respects `env(safe-area-inset-*)` and uses `overflow-y: auto; touch-action: pan-y` on ultra-short viewports (`< 340px` height).
  - **Keyboard:**
    - `1` / `2` selects the left / right choice directly.
    - `ArrowLeft` / `ArrowRight` moves focus between choices; `Enter` / `Space` confirms.
    - `Enter` / `Space` dismisses the wrong-choice eco-tip ("Keep Racing").
    - `Escape` toggles Pause while racing or at a decision.
- **Accessibility:** Semantic `<button>` elements, `role="dialog"` with `aria-modal="true"` on decision/pause/completion cards, `aria-live="polite"` on praise/eco-tip feedback, and high-contrast color + icon pairing (never color-only).

### 3.2 HUD & Modals (React)
- **Top HUD Bar (`Level2Hud.tsx`, respects `env(safe-area-inset-*)`, buttons `≥ 44×44px`):**
  - Left: **Pause** button, **Mute/Unmute** button.
  - Center: **Stop Progress** (`Stop X / 7`) + compact mini race progress bar showing Unni vs Rival icons along the 7-stop route.
  - Right: **Energy Bar** (`50%` with animated fill color: green ≥ 60%, amber 30–59%, coral < 30%) and **Score** (`0 pts`).
- **Praise Toast (Correct Choice):** Compact, non-blocking banner near Unni (`+15 pts · Speed Boost!`, auto-dismisses after ~1.6s as Unni surges ahead).
- **Eco-Tip Card (Wrong Choice):** Calm, encouraging Unni Kuttan `oops` tip explaining the better habit + **"Keep Racing →"** button.
- **Pause Modal (`PauseModal.tsx`):** Reused directly (Resume / Restart / Level Select).
- **Generalized Completion Modal (`CompletionModal.tsx`):**
  - Supports both Level 1 (items sorted, time left) and Level 2 (stops mastered `X / 7`, final energy `%`, race result: "Unni Kuttan won the race!" vs "The Litter-Bug Scooter sneaked ahead—try again to beat it!").
  - Win screen shows 1★–3★, score, best score, Kerala eco-habit takeaway, **Play Again**, and **Level Select**.
  - Loss screen stays warm and encouraging, showing stops mastered, **Try Again**, and **Level Select**.

---

## 4. Visual Assets, Multi-Frame Race Animation & Scene Architecture

### 4.1 Programmatic SVG / Vector Assets & High-Quality Multi-Frame Animation (ADR-0002)
- Ship Level 2 with crisp **programmatic SVG data-URI frame sequences** (registered in `BootScene` alongside existing fallbacks) using dedicated texture keys so illustrated raster PNG spritesheets can be dropped into `public/assets/level2/` later with zero scene code changes.
- **High-Quality Multi-Frame Race Animations (60fps canvas, Phaser `anims` frame cycles):**
  - **Unni Kuttan Run Cycle (`l2_unni_run_0`–`l2_unni_run_5`, 6 frames):** Distinct leg stride, swinging arms, schoolbag bounce, and lean-forward posture played via Phaser animation (`10 fps` cruising, `16 fps` during speed boost, `6 fps` during wrong-choice slow-down), plus `unni_idle` / `unni_happy` / `unni_oops` reactions when halted at stops.
  - **Litter-Bug Scooter Rival Cycle (`l2_rival_scooter_0`–`l2_rival_scooter_3`, 4 frames):** Rotating wheel spokes, suspension bounce, cheeky rider bob, and animated exhaust puff particles (`12 fps` cruising, `16 fps` when pulling ahead).
  - **Multi-Layer 60fps Kerala Road Parallax & Motion Polish:**
    - 5 depth layers: `bg_sky` → drifting `bg_clouds` → distant Western Ghats hills (`l2_bg_hills`, slow) → roadside coconut palms, milestones, & Kerala houses (`l2_bg_roadside`, medium) → paved road with lane dashes & green verge (`l2_road_tile`, fast).
    - Smooth ease-in/ease-out acceleration & braking curves when departing/arriving at each stop landmark.
    - Dynamic speed lines + star/leaf boost trail behind Unni on correct answers; comic sputter puff + brief wobble on wrong answers.
  - **Stop Landmarks & Finish Arch:** `l2_stop_home`, `l2_stop_bus`, `l2_stop_school`, `l2_stop_swap_shop`, and `l2_finish_arch` (Swap Shop Finish Line banner with confetti/star burst on win).
- Reuse existing `bg_sky`, `bg_clouds`, `unni_idle`, `unni_happy`, `unni_oops`, and `particle_star` textures where appropriate for visual continuity across levels.

### 4.2 Phaser Scene & EventBus Contract
- **Scene Routing:**
  - Register `Level2Scene` (`KEY = 'Level2Scene'`) in `src/game/config.ts` alongside `BootScene` and `Level1Scene`.
  - Expand `navigate-scene` payload in `src/game/EventBus.ts` to `{ mode: 'menu' | 'level1' | 'level2' }`.
  - `Level2Scene` mirrors `Level1Scene`'s full-bleed HiDPI `computePlayfieldCamera(scale.width, scale.height, 1280, 720)` and `ResizeObserver` pattern, with complete listener/timer/tween cleanup on `Phaser.Scenes.Events.SHUTDOWN`.
- **Pure Systems (`src/game/systems/` — zero Phaser/DOM imports):**
  - `level2Data.ts` — Typed `Level2StopId`, `Level2Choice`, `Level2StopDefinition`, and the 7-stop catalog (`LEVEL2_STOPS`).
  - `level2Engine.ts` — Pure state machine (`createLevel2State`, `arriveAtNextStop`, `submitLevel2Choice`, `resumeAfterFeedback`, `completeRaceFinish`, `pauseLevel2`, `resumeLevel2`, `calculateLevel2Stars`).
- **New Typed EventBus Events (`src/game/EventBus.ts`):**
  - **React → Phaser:**
    - `level2-start`: `{ seed?: number }`
    - `level2-pause`: `{ paused: boolean }`
    - `level2-choice`: `{ stopId: Level2StopId; choiceIndex: 0 | 1 }`
    - `level2-continue`: `{}` (dismisses wrong-choice eco-tip and resumes racing)
  - **Phaser → React:**
    - `level2-state`: `Level2HudSnapshot` (`status`, `currentStopIndex`, `totalStops`, `score`, `energy`, `leadDelta`, `correctCount`, `mistakes`, `activeStop?: { stopId, choices: [Level2Choice, Level2Choice] }`)
    - `level2-feedback`: `{ kind: 'correct' | 'wrong'; stopId: Level2StopId; tipKey: TranslationKey; pointsDelta: number; energyDelta: number }`
    - `level2-complete`: `{ won: boolean; score: number; stars: StarRating; correctCount: number; totalStops: number; mistakes: number; finalEnergy: number }`

---

## 5. Acceptance Criteria & Verification Plan

1. **Unit Tests (Vitest — `npm test`):**
   - `level2Data.test.ts`: Exactly 7 stops, each with 1 correct and 1 wrong choice, all i18n keys exist in `en.ts`.
   - `level2Engine.test.ts`:
     - Initial state (`energy = 50`, `leadDelta = 0`, `score = 0`, `status = 'racing'`).
     - Deterministic choice shuffling with injected `RngFn`.
     - Correct choice (`+15` pts, `+10` energy clamped at `100`, `leadDelta + 1.0`, `status = 'feedback_correct'`).
     - Wrong choice (`+0` pts, `-15` energy clamped at `10`, `leadDelta - 1.5`, `status = 'feedback_wrong'`, waits for `resumeAfterFeedback`).
     - Race never terminates early on 3+ mistakes; all 7 stops are played.
     - Win/loss & star boundaries: `7/7 → won, 3★, 110 pts`; `6/7 → won, 2★, 95 pts`; `5/7 → won, 1★, 80 pts`; `4/7 → lost, 0★, 60 pts`.
     - Pause/resume preserves prior status (`'racing'`, `'decision'`, or feedback state).
   - `progress.test.ts`: Updated 5-level catalog titles; Level 2 unlock helper returns `false` before L1 win, `true` after L1 win, and `true` when `?unlockAll=1` is passed.
2. **Typecheck & Build (`npm run typecheck && npm run build`):** Zero TypeScript errors, clean production bundle.
3. **E2E Smoke Tests (Playwright — `npm run test:e2e`):**
   - Landscape (`844×390`): Level Select shows updated 5-level names with L2 locked initially; visiting `/?unlockAll=1` unlocks Level 2 → entering Level 2 renders `Level2Hud`, arrives at Stop 1 decision card, accepts keyboard/tap selection, shows feedback, supports Pause/Resume, and completes with zero console errors.
   - Portrait (`390×844`): `RotateOverlay` remains visible on Level 2.
