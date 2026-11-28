# Requirements: Mobile Visual Polish, Full-Bleed Background & Child-Friendly Feedback

- **Date:** 2026-11-28
- **Target Audience:** Children ages **6–12** (primary & middle school) in Kerala, on desktop (`1280×720`) and wide mobile landscape phones (`844×390`, `915×412`)
- **Educational & Safety Reference:** [docs/WASTE_RULES.md](../docs/WASTE_RULES.md) (mandatory child-safety rules in §4 remain strict and non-negotiable)
- **Baseline Architecture:** [ADR-0001](../docs/adr/0001-react-overlays-over-shared-phaser-canvas.md) (update with a short addendum for `Phaser.Scale.RESIZE` + centered `1280×720` safe playfield)
- **Predecessor Spec:** [2026-11-27-level1-bin-master.requirements.md](./2026-11-27-level1-bin-master.requirements.md)

---

## 1. Scope & Non-Goals

### In Scope
1. **Crisp, Kid-Readable Canvas Pill Badges:** HiDPI `Phaser.Text` + DPR-capped (`≤ 2×`) canvas backing buffer, larger logical typography, and auto-sized rounded high-contrast pill badges for all 4 bins and 10 waste items.
2. **Dynamic Full-Bleed Park Background on Wide Phones:** Switch from `Phaser.Scale.FIT` (which creates `75–92px` dark-green pillarbox bars on `19.5:9`/`20:9` phones) to `Phaser.Scale.RESIZE` with a centered `1280×720` safe playfield camera and dynamically extended sky, clouds, mid-trees, and grass layers.
3. **Child-Friendly Animations, Reactions & Copy:**
   - Bin happy "gulp" squash-and-stretch on correct drop + gentle "nope" wiggle on wrong drop.
   - Floating `+10` / `Oops!` popup anchored directly over the target bin.
   - Unni Kuttan joyful hop on correct drop + gentle bob/tilt while thinking.
   - Ages 6–12 warmer, shorter 1–2 line educational copy (preserving all Kerala source-segregation and child-safety rules), category-aware praise, and lightweight streak cheers (`3`, `5`, `10` in a row).
   - `UnniDialogueOverlay` polish: replace literal `"0"` badge on wrong drop with `💡` (show `-5` only when score decreases), add CSS pop-in animation (`prefers-reduced-motion` safe) and a speech-bubble tail pointing toward Unni Kuttan.

### Out of Scope (Explicitly Deferred)
- DOM/React overlay labels for canvas bins or waste items (staying with HiDPI Phaser Canvas pills).
- Correct-bin glow teaching pulse on wrong drop, idle bobbing/drag tilt on waste items, toast duration change (keep `3500ms`), and wrong-drop SFX waveform change (keep existing `SoundManager` tones).
- Native `3×` DPR canvas backing buffers (capped at `2×` to preserve 60fps on budget Android GPUs).
- Playable Levels 2–5 or Malayalam (`ml`) UI translations (preserve i18n key discipline).

---

## 2. Detailed Requirements

### 2.1 Problem 1 — Crisp, Kid-Readable Canvas Labels
- **HiDPI Rendering:**
  - Cap canvas backing resolution at `dpr = Math.min(window.devicePixelRatio || 1, 2)`.
  - Pass `resolution: dpr` to all `Phaser.GameObjects.Text` instances (bin labels, waste item labels, floating popups).
- **Legible Sizing on Wide Phones (`844×390` at `~0.542×` logical scale):**
  - **Bin labels:** Logical `fontSize: '22px'`, bold, crisp white `#ffffff` text → `~11.9–12.6 CSS px` on wide phones (up from `8.13px`).
  - **Waste item labels:** Logical `fontSize: '18px'`, bold, crisp white `#ffffff` text → `~9.8–10.3 CSS px` on wide phones (up from `6.50px`), crisp at `2×` backing resolution.
- **Auto-Sized Rounded Pill Badges:**
  - Replace fixed `180×30` and `138×24` sharp `this.add.rectangle` boxes (`Level1Scene.ts:186, 456`) with rounded pill `Graphics` shapes (`fillRoundedRect` + `strokeRoundedRect`) sized dynamically from `label.width + horizontalPadding` so long names like `"Expired Medicine Strip"` and `"Plastic Water Bottle"` never clip or crowd edges.
  - **Bin pills:** Dark forest fill (`0x103522`, alpha `0.94`), crisp `2.5px` border tinted with the bin's `accentHex` (or white outer / accent dot) so bin color identity is reinforced.
  - **Item pills:** Dark forest fill (`0x103522`, alpha `0.90`), crisp `2px` light border (`0xffffff`, alpha `0.75`) for instant contrast against grass and palm trunks.

### 2.2 Problem 2 — Full-Bleed Dynamic Park Background (`Two-Way Door`)
- **Scale Mode & Camera (`src/game/config.ts`, `src/game/scenes/Level1Scene.ts`):**
  - Switch `Phaser.Scale.FIT` → `Phaser.Scale.RESIZE` (with `dpr = Math.min(window.devicePixelRatio || 1, 2)` backing size via canvas zoom/CSS sizing so canvas fills `100% × 100%` of `.game-container` with zero pillarbox or letterbox bars).
  - Maintain a centered **`1280×720` logical safe playfield** in `Level1Scene`:
    - On `create()` and `this.scale.on('resize', ...)`, compute `zoom = Math.min(viewportWidth / GAME_WIDTH, viewportHeight / GAME_HEIGHT)`.
    - Apply `camera.setZoom(zoom)` and `camera.centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2)`.
    - Unni Kuttan (`UNNI_X = 135`), the 4 waste slots (`SLOT_COORDS`), and the 4 bins (`BIN_X_POSITIONS`) remain in their exact `1280×720` logical coordinates with zero distortion; notch/safe-area edges naturally fall into the extended bleed wings.
  - Clean up the `resize` listener in `SHUTDOWN` (`Level1Scene.ts`).
- **Dynamic Full-Bleed Park Layers:**
  - Compute visible world bounds (`viewWidth = Math.max(GAME_WIDTH, camera.worldView.width + 64)`, `viewHeight = Math.max(GAME_HEIGHT, camera.worldView.height + 64)`).
  - `bg_sky`: Stretch horizontally/vertically to cover `viewWidth × viewHeight` centered at `(640, 360)`.
  - `bg_clouds`: `TileSprite` spanning `viewWidth` (retains gentle horizontal drift in `update()`).
  - `bg_trees_mid` and `bg_grass_ground`: Convert from fixed-width `Image`s to `TileSprite`s spanning `viewWidth`, aligned so the center `1280px` framing matches the original park composition seamlessly on `16:9` while extending naturally to the left and right on `19.5:9` / `20:9` phones.
- **Drag Clamping & Hitboxes:**
  - Keep drag clamping within the safe playfield (`44 .. GAME_WIDTH - 44`, `64 .. GAME_HEIGHT - 36`) so kids cannot accidentally drag waste items off-screen or under system gesture edges.
- **Documentation & E2E Helper:**
  - Add a short addendum to `docs/adr/0001-react-overlays-over-shared-phaser-canvas.md` documenting `Phaser.Scale.RESIZE` + centered `1280×720` safe playfield.
  - Update the `toScreen(lx, ly)` projection helper in `tests/mobile-touch-polish.spec.ts` to project through the centered `1280×720` safe playfield within the full-bleed canvas.

### 2.3 Problem 3 — Child-Friendly Animations, Reactions & Copy (Ages 6–12)
- **Lightweight Phaser Tweens (Budget-Phone Safe — no extra textures or heavy particles):**
  1. **Bin Gulp (Correct Drop):** On correct sort, tween the target `bin.container` through a snappy squash-and-stretch (`scaleX: 1.12, scaleY: 0.90`, `110ms`, `yoyo: true`, `Quad.easeOut`), keeping the existing 10-star burst.
  2. **Bin Wiggle (Wrong Drop):** On wrong sort, play a gentle horizontal wiggle on the target `bin.container` (`±6px`, `60ms`, `yoyo: true`, `repeat: 2`, resetting exact `x`) so wrong drops feel visually distinct from out-of-bounds cancels.
  3. **Floating Bin Popup:** Spawn a lightweight HiDPI `Phaser.Text` popup at `(bin.x, bin.y - 95)` showing **`+10!`** (bright gold/green with crisp dark stroke) on correct drop or **`Oops!`** (warm amber/orange with crisp dark stroke) on wrong drop; tween upward `48px` while fading out over `650ms` and `destroy()` on complete (guard `if (popup.scene)`).
  4. **Unni Kuttan Expressive Tweens:**
     - `playUnniHappy()`: Add a joyful little hop (`y: UNNI_Y - 18`, `140ms`, `yoyo: true`, `Quad.easeOut`) alongside the squash-and-stretch.
     - `setUnniThinking()`: Add a subtle curious bob/tilt (`angle: -3 → 3`, `scaleY: UNNI_BASE_SCALE * 1.02`, `700ms`, `yoyo: true`, `repeat: -1`, `Sine.easeInOut`), always resetting `angle: 0` and `y: UNNI_Y` in `startUnniIdleBreathing()`.
- **Pure Game Engine (`src/game/systems/level1Engine.ts` — Zero Phaser/DOM Imports):**
  - Track `streak: number` in `Level1State` (`0` at start, `+1` on correct drop, reset to `0` on wrong drop).
  - Return **category-aware praise keys** on normal correct drops (e.g., `praise.biodegradable`, `praise.plastic`, `praise.ewaste_hazardous`, `praise.glass_metal`) and **streak cheer keys** when `streak` hits `3`, `5`, or `10` (`praise.streak3`, `praise.streak5`, `praise.streak10`).
- **Ages 6–12 Educational Copy (`src/game/systems/i18n/en.ts`):**
  - Shorten and warm up all 10 item wrong-drop hints to **1–2 crisp, kid-friendly sentences** (~10–18 words) while strictly keeping every child-safety rule from `docs/WASTE_RULES.md` §4:
    - `aa_battery`: Must state batteries go in E-Waste & Hazard, ask an adult to store safely, never touch leaking cells.
    - `medicine_strip`: Must state expired medicines go in E-Waste & Hazard, never open/swallow/flush, ask an adult.
    - `glass_jar`: Must state rinse for Glass & Metal, and if glass breaks never touch with bare hands—ask an adult to sweep and pack it safely.
  - Add warm, educational category-specific praise strings + streak cheers (`"3 in a row! Super Eco Warrior!"`, `"5 in a row! Kerala shines!"`, `"10 in a row! Perfect Bin Master!"`).
- **Unni Dialogue Bubble (`src/components/UnniDialogueOverlay.tsx`, `src/styles/global.css`):**
  - **Badge fix:** On correct drops show `+10` (or `+{pointsDelta}`). On wrong drops show **`-5`** only when `pointsDelta < 0`; when `pointsDelta === 0` (score clamped at 0), show a friendly **`💡`** icon instead of `"0"`.
  - **Speech-bubble tail & pop-in:** Add a subtle CSS downward-left speech-bubble pointer aimed toward Unni Kuttan and a snappy `180ms` CSS scale/fade pop-in keyframe (`animation: none` under `@media (prefers-reduced-motion: reduce)`).

---

## 3. Acceptance Criteria & Verification Plan

1. **Unit Tests (`npm test`):**
   - `level1Engine.test.ts`: Verify `streak` increments on correct drops, resets to `0` on wrong drops, emits category-aware praise keys on normal correct drops, and emits streak cheer keys at `3`, `5`, and `10`.
   - `wasteData.test.ts` & `i18n.test.ts`: Verify all new praise/streak keys exist in `en.ts` and all 3 child-safety hints (`aa_battery`, `medicine_strip`, `glass_jar`) preserve mandatory adult-help / no-bare-hands / no-swallow/flush rules.
2. **Typecheck & Build (`npm run typecheck && npm run build`):** Zero TypeScript errors, clean production bundle.
3. **E2E & Visual Verification (`npm run test:e2e` + live viewport audit):**
   - On `1280×720`, `844×390`, and `915×412`:
     - Canvas bounding box fills `100%` of viewport width and height (`canvasLeft === 0`, `canvasRightGap === 0`, zero pillarbox bars).
     - Drag-and-drop (center + fat-finger offset) and Tap-to-Select → Tap-Bin still pass with zero accidental scroll and zero console errors.
     - Wrong drop at `0` points displays `💡` (never `"0"`) in `[data-testid="unni-dialogue"]`.
     - Visual screenshot spot-check confirms crisp rounded pill badges (zero clipping on `"Expired Medicine Strip"`), full-bleed sky/clouds/trees/grass, and Unni speech-bubble polish.
