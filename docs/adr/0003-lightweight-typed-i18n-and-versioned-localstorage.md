# ADR-0003: Lightweight Typed i18n Dictionary and Versioned LocalStorage Persistence

- **Status:** Accepted
- **Date:** 2026-11-27
- **Context:** The MVP ships in English, but all user-facing copy must be cleanly structured for future Malayalam (`ml`) localization without adding heavy runtime dependencies. Player progress (Level 1 completion, best score, best stars, mute preference, locale) must persist across sessions in `localStorage` and degrade gracefully in private browsing or when storage is corrupted.

## Decision

1. **Zero-Dependency Typed i18n (`src/game/systems/i18n/`):**
   - Define `Locale = 'en' | 'ml'` and a single source-of-truth English dictionary `src/game/systems/i18n/en.ts` with strongly typed keys (e.g., `home.title`, `levels.l1.title`, `hud.score`, `item.banana_peel.name`, `item.aa_battery.hint`).
   - Provide a pure helper `t(key, params?, locale?)` supporting simple `{placeholder}` interpolation (e.g., `"{count} / {total}"`, `"+{points}"`).
   - Enforce a rule that **no user-facing gameplay or UI copy is hardcoded inline** in components or Phaser scenes; every string comes from `t(...)`.
   - Adding Malayalam later requires only adding `src/game/systems/i18n/ml.ts` satisfying `Record<TranslationKey, string>` and loading a Malayalam-capable webfont (e.g., Noto Sans Malayalam).
2. **Versioned LocalStorage Schema (`eco_warriors_progress_v1`):**
   - Store a single JSON payload under key `eco_warriors_progress_v1`:
     ```ts
     interface PlayerProgressV1 {
       version: 1;
       locale: 'en' | 'ml';
       soundMuted: boolean;
       levels: Record<number, {
         completed: boolean;
         bestScore: number;
         bestStars: 0 | 1 | 2 | 3;
       }>;
     }
     ```
   - Encapsulate read/write/merge logic inside a pure-testable `ProgressStore` (`src/game/systems/progress.ts`) that accepts an injectable `StorageLike` adapter (`getItem`/`setItem`), catches `SecurityError`/`QuotaExceededError`/invalid JSON, and falls back to safe defaults without crashing.

## Consequences

- **Positive:** Compile-time TypeScript guarantee that no translation key is misspelled or missing when Malayalam is added; zero bundle bloat; 100% unit-testable persistence with mock storage in Vitest.
- **Trade-off:** No pluralization rules engine (ICU MessageFormat) in MVP; if Malayalam pluralization needs arise later, `t()` can be extended or swapped behind the same typed interface.
