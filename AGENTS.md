# Eco Warriors

Mobile-first landscape 2D educational adventure game (React + TypeScript + Vite + Phaser 3).

## Commands
- `npm run dev` — start Vite dev server (accessible on LAN)
- `npm run typecheck` — strict TypeScript check (`tsc --noEmit`)
- `npm test` — run Vitest unit tests (`src/**/*.test.ts`)
- `npm run build` — typecheck + production Vite bundle
- `npm run test:e2e` — run Playwright mobile smoke tests (`tests/`)

## Project Docs & Skills
- Waste segregation & child-safety rules: `docs/WASTE_RULES.md`
- Domain terms (create during discovery): `GLOSSARY.md`
- Architecture decisions (create during discovery): `docs/adr/`
- Phaser 3 + mobile game rules: `.agents/skills/phaser-2d-game/SKILL.md`

## Core Boundaries
- Pure game logic in `src/game/systems/` (zero Phaser/DOM imports).
- Phaser 3 scenes in `src/game/scenes/`; React UI/HUD in `src/components/`.
- Cross-boundary communication goes strictly through typed `src/game/EventBus.ts`.
