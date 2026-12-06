import type { Locale, TranslationKey } from './i18n';
import type { StarRating } from './scoring';

export const PROGRESS_STORAGE_KEY = 'eco_warriors_progress_v1';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface LevelProgress {
  completed: boolean;
  bestScore: number;
  bestStars: StarRating;
  badgeEarned?: boolean;
}

export interface PlayerProgressV1 {
  version: 1;
  locale: Locale;
  soundMuted: boolean;
  levels: Record<number, LevelProgress>;
}

export type LevelId = 1 | 2 | 3 | 4 | 5;
export type PlayableLevelId = 1 | 2 | 3 | 4 | 5;

export interface LevelCatalogEntry {
  readonly id: LevelId;
  readonly titleKey: TranslationKey;
  readonly subtitleKey: TranslationKey;
  readonly unlockedInMvp: boolean;
}

export const LEVELS_CATALOG: readonly LevelCatalogEntry[] = [
  {
    id: 1,
    titleKey: 'level.1.title',
    subtitleKey: 'level.1.subtitle',
    unlockedInMvp: true,
  },
  {
    id: 2,
    titleKey: 'level.2.title',
    subtitleKey: 'level.2.subtitle',
    unlockedInMvp: false,
  },
  {
    id: 3,
    titleKey: 'level.3.title',
    subtitleKey: 'level.3.subtitle',
    unlockedInMvp: false,
  },
  {
    id: 4,
    titleKey: 'level.4.title',
    subtitleKey: 'level.4.subtitle',
    unlockedInMvp: false,
  },
  {
    id: 5,
    titleKey: 'level.5.title',
    subtitleKey: 'level.5.subtitle',
    unlockedInMvp: false,
  },
] as const;

export function isLevelUnlocked(
  levelId: LevelId,
  progress: PlayerProgressV1,
  unlockAll = false,
): boolean {
  if (levelId === 1) {
    return true;
  }
  if (levelId === 2) {
    return unlockAll === true || progress.levels[1]?.completed === true;
  }
  if (levelId === 3) {
    return unlockAll === true || progress.levels[2]?.completed === true;
  }
  if (levelId === 4) {
    return unlockAll === true || progress.levels[3]?.completed === true;
  }
  if (levelId === 5) {
    return unlockAll === true || progress.levels[4]?.completed === true;
  }
  return false;
}

export function areAllLevelsCompleted(progress: PlayerProgressV1): boolean {
  return ([1, 2, 3, 4, 5] as const).every((id) => progress.levels[id]?.completed === true);
}

function createDefaultProgress(): PlayerProgressV1 {
  return {
    version: 1,
    locale: 'en',
    soundMuted: false,
    levels: {},
  };
}

function isValidStarRating(value: unknown): value is StarRating {
  return value === 0 || value === 1 || value === 2 || value === 3;
}

function sanitizeProgress(raw: unknown): PlayerProgressV1 {
  if (!raw || typeof raw !== 'object') {
    return createDefaultProgress();
  }
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1) {
    return createDefaultProgress();
  }

  const locale: Locale = obj.locale === 'ml' ? 'ml' : 'en';
  const soundMuted = Boolean(obj.soundMuted);
  const levels: Record<number, LevelProgress> = {};

  if (obj.levels && typeof obj.levels === 'object') {
    for (const [key, value] of Object.entries(obj.levels as Record<string, unknown>)) {
      const levelId = Number(key);
      if (
        key.trim() === '' ||
        !Number.isInteger(levelId) ||
        levelId < 1 ||
        !value ||
        typeof value !== 'object'
      ) {
        continue;
      }
      const entry = value as Record<string, unknown>;
      const bestScore =
        typeof entry.bestScore === 'number' && Number.isFinite(entry.bestScore) && entry.bestScore >= 0
          ? Math.floor(entry.bestScore)
          : 0;
      const bestStars: StarRating = isValidStarRating(entry.bestStars) ? entry.bestStars : 0;

      const badgeEarned = entry.badgeEarned === true;
      levels[levelId] = {
        completed: Boolean(entry.completed),
        bestScore,
        bestStars,
        ...(badgeEarned ? { badgeEarned: true } : {}),
      };
    }
  }

  return {
    version: 1,
    locale,
    soundMuted,
    levels,
  };
}

export class ProgressStore {
  private readonly storage: StorageLike | null;
  private cached: PlayerProgressV1 | null = null;

  constructor(storage?: StorageLike | null) {
    this.storage = storage ?? null;
  }

  load(): PlayerProgressV1 {
    if (!this.storage) {
      return this.cached ? { ...this.cached, levels: { ...this.cached.levels } } : createDefaultProgress();
    }

    try {
      const serialized = this.storage.getItem(PROGRESS_STORAGE_KEY);
      if (!serialized) {
        this.cached = createDefaultProgress();
        return this.cached;
      }
      const parsed: unknown = JSON.parse(serialized);
      this.cached = sanitizeProgress(parsed);
      return this.cached;
    } catch {
      this.cached = createDefaultProgress();
      return this.cached;
    }
  }

  save(progress: PlayerProgressV1): void {
    this.cached = progress;
    if (!this.storage) {
      return;
    }
    try {
      this.storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Gracefully degrade if storage quota or privacy restrictions block writes
    }
  }

  recordLevelWin(
    levelId: number,
    score: number,
    stars: StarRating,
    options?: { badgeEarned?: boolean },
  ): PlayerProgressV1 {
    const current = this.load();
    const prev = current.levels[levelId];
    const safeScore = Math.max(0, Math.floor(score));
    const badgeEarned = prev?.badgeEarned === true || options?.badgeEarned === true;

    const updatedLevel: LevelProgress = {
      completed: true,
      bestScore: prev ? Math.max(prev.bestScore, safeScore) : safeScore,
      bestStars: (prev ? Math.max(prev.bestStars, stars) : stars) as StarRating,
      ...(badgeEarned ? { badgeEarned: true } : {}),
    };

    const next: PlayerProgressV1 = {
      ...current,
      levels: {
        ...current.levels,
        [levelId]: updatedLevel,
      },
    };
    this.save(next);
    return next;
  }

  setSoundMuted(muted: boolean): PlayerProgressV1 {
    const current = this.load();
    const next: PlayerProgressV1 = {
      ...current,
      soundMuted: muted,
    };
    this.save(next);
    return next;
  }
}
