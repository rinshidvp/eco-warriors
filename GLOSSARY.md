# Eco Warriors — Domain Glossary

Canonical terminology for **Eco Warriors**, aligned with `docs/WASTE_RULES.md` (Suchitwa Mission, LSGD Kerala, and Haritha Karma Sena) and the Phaser 3 + React architecture.

---

## Educational & Waste-Management Terms (Kerala Context)

| Term | Definition | Usage in Game |
|---|---|---|
| **Source-Level Segregation** | Separating waste at the point of generation (home, school, park) into distinct streams before collection or composting. | Core educational goal across all 5 levels. |
| **Biodegradable (Wet) Waste** | Organic waste that decomposes naturally (banana peels, vegetable scraps, dry leaves, leftover food) and should be composted at source. | Level 1 bin category (`biodegradable`, Green). |
| **Plastic (Dry Waste)** | Recyclable/processable dry plastics (PET bottles, chip wrappers, milk packets) that must be rinsed and dried before handing to Haritha Karma Sena; never burned. | Level 1 bin category (`plastic`, Blue). |
| **E-Waste & Special Hazardous** | Batteries, expired medicine strips, CFL/tube lights, and broken electronics containing heavy metals or chemicals; kept strictly separate for scheduled special drives. | Level 1 bin category (`ewaste_hazardous`, Red/Amber hazard styling) with mandatory child-safety adult-supervision tips. |
| **Glass & Metal** | Clean, empty glass jars/bottles and tin/aluminium cans collected on scheduled dry-waste drives. | Level 1 bin category (`glass_metal`, Yellow/Teal). |
| **Sanitary Waste** | Sanitary pads, diapers, and soiled napkins; must be wrapped and kept in a separate household stream (never mixed with compost or dry recyclables). | Reserved for Level 4 (*Home Clean*); not in Level 1. |
| **Suchitwa Mission** | Government of Kerala nodal agency for sanitation and source-level solid waste management. | Authoritative guideline source (`docs/WASTE_RULES.md`). |
| **Haritha Karma Sena (HKS)** | Kudumbashree-led women's green task force conducting door-to-door dry waste collection and ward-level Mini-MCF sorting in Kerala. | Referenced in educational tips and Level 5 (*Haritha Champion*). |
| **Child-Safety Rule** | Mandatory copy constraint (ages 10–17) forbidding instructions that encourage children to handle dangerous items (batteries, medicines, mercury bulbs, broken glass) without an adult. | Enforced on every `ewaste_hazardous` and glass feedback tip. |

---

## Characters & World

| Term | Definition |
|---|---|
| **Unni Kuttan** | The friendly Kerala eco-mascot who guides the player, reacts to every sort (`idle`, `happy`, `thinking`, `oops`), and delivers concise educational tips. |
| **Animated Park** | The sunlit Kerala neighborhood park backdrop rendered in Phaser (`1280×720` landscape) with gently swaying coconut palms, drifting clouds, butterflies/birds, and clean grass slots where waste items appear. |

---

## Gameplay & Mechanics

| Term | Definition |
|---|---|
| **Bin Master Challenge** | Level 1 of Eco Warriors: sort all 10 park waste items into 4 bins within 60 seconds with 3 lives. |
| **Staggered Wave** | Spawning model where 3–4 waste items are active in the park simultaneously; each successful sort spawns the next item from the shuffled 10-item queue until all 10 are cleared. |
| **Bounce-Back** | Wrong-bin behavior: the item smoothly tweens back to its park slot (`Back.easeOut`), deducts 1 life and 5 points (clamped at 0), and shows Unni Kuttan's `oops` educational hint so the child tries again. |
| **Tap-to-Select Fallback** | Accessibility and small-screen alternative to drag-and-drop: tapping a waste item highlights it as selected, and tapping any bin attempts to sort it there. |
| **Star Rating (1★–3★)** | Completion mastery metric for Level 1: `3★` (all 3 lives intact & score ≥ 80), `2★` (≥ 2 lives or score ≥ 60), `1★` (all 10 items sorted before timeout with ≥ 1 life). |
| **LocalStorage Progress** | Versioned browser persistence (`eco_warriors_progress_v1`) storing per-level completion, `bestScore`, `bestStars`, `soundMuted`, and `locale`. |

---

## Architecture Terms

| Term | Definition |
|---|---|
| **Pure Game System (`src/game/systems/`)** | Framework-agnostic TypeScript modules (scoring, lives, timer, wave queue, classification, i18n, persistence) with zero Phaser or DOM imports, tested deterministically via Vitest. |
| **EventBus (`src/game/EventBus.ts`)** | Strictly typed pub/sub bridge (`GameEventMap`) used for all communication between Phaser scenes and React UI overlays. |
| **Logical Coordinates (`1280×720`)** | Fixed 16:9 landscape safe-playfield coordinate space centered inside a full-bleed DPR-scaled (`≤ 2×`) canvas so gameplay framing stays consistent while park layers bleed cleanly across wide mobile aspect ratios. |
| **Copy Key (`i18n` Key)** | Typed string identifier (e.g., `level1.item.banana_peel.name`) resolved via `t(key, params)` from `src/game/systems/i18n/en.ts`, structured for drop-in Malayalam (`ml`) translation. |
