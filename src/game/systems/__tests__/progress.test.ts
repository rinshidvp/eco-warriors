import { describe, expect, it } from 'vitest';
import {
  LEVELS_CATALOG,
  PROGRESS_STORAGE_KEY,
  ProgressStore,
  type StorageLike,
} from '../progress';

function createMemoryStorage(): StorageLike & { data: Record<string, string> } {
  const data: Record<string, string> = {};
  return {
    data,
    getItem(key: string): string | null {
      return Object.prototype.hasOwnProperty.call(data, key) ? (data[key] ?? null) : null;
    },
    setItem(key: string, value: string) {
      data[key] = value;
    },
  };
}

describe('ProgressStore & LEVELS_CATALOG', () => {
  it('exposes 5 levels with only Level 1 unlocked in MVP', () => {
    expect(LEVELS_CATALOG).toHaveLength(5);
    expect(LEVELS_CATALOG.map((l) => l.id)).toEqual([1, 2, 3, 4, 5]);
    expect(LEVELS_CATALOG[0]?.unlockedInMvp).toBe(true);
    expect(LEVELS_CATALOG.slice(1).every((l) => !l.unlockedInMvp)).toBe(true);
  });

  it('persists wins monotonically under eco_warriors_progress_v1 and saves mute state', () => {
    const storage = createMemoryStorage();
    const store = new ProgressStore(storage);

    const initial = store.load();
    expect(initial.version).toBe(1);
    expect(initial.locale).toBe('en');
    expect(initial.soundMuted).toBe(false);

    const afterWin1 = store.recordLevelWin(1, 80, 2);
    expect(afterWin1.levels[1]).toEqual({ completed: true, bestScore: 80, bestStars: 2 });
    expect(storage.data[PROGRESS_STORAGE_KEY]).toBeTruthy();

    // Lower score/stars must not downgrade previous best
    const afterWin2 = store.recordLevelWin(1, 60, 1);
    expect(afterWin2.levels[1]).toEqual({ completed: true, bestScore: 80, bestStars: 2 });

    // Higher score/stars upgrade monotonically
    const afterWin3 = store.recordLevelWin(1, 100, 3);
    expect(afterWin3.levels[1]).toEqual({ completed: true, bestScore: 100, bestStars: 3 });

    const afterMute = store.setSoundMuted(true);
    expect(afterMute.soundMuted).toBe(true);

    const reloaded = new ProgressStore(storage).load();
    expect(reloaded.soundMuted).toBe(true);
    expect(reloaded.levels[1]).toEqual({ completed: true, bestScore: 100, bestStars: 3 });
  });

  it('recovers safely from null storage, corrupted JSON, wrong schema version, and throwing storage', () => {
    expect(new ProgressStore(null).load().version).toBe(1);

    const corruptStorage = createMemoryStorage();
    corruptStorage.data[PROGRESS_STORAGE_KEY] = '{not-valid-json';
    expect(new ProgressStore(corruptStorage).load().levels).toEqual({});

    const wrongVersionStorage = createMemoryStorage();
    wrongVersionStorage.data[PROGRESS_STORAGE_KEY] = JSON.stringify({ version: 99, soundMuted: true });
    expect(new ProgressStore(wrongVersionStorage).load().soundMuted).toBe(false);

    const throwingStorage: StorageLike = {
      getItem() {
        throw new Error('SecurityError');
      },
      setItem() {
        throw new Error('QuotaExceededError');
      },
    };
    const safeStore = new ProgressStore(throwingStorage);
    expect(() => safeStore.load()).not.toThrow();
    expect(() => safeStore.recordLevelWin(1, 90, 3)).not.toThrow();
    expect(() => safeStore.setSoundMuted(true)).not.toThrow();
  });
});
