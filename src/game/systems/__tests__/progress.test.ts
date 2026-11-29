import { describe, expect, it } from 'vitest';
import { t } from '../i18n';
import {
  LEVELS_CATALOG,
  PROGRESS_STORAGE_KEY,
  ProgressStore,
  isLevelUnlocked,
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
  it('exposes the updated 5-level catalog titles and unlock policy', () => {
    expect(LEVELS_CATALOG).toHaveLength(5);
    expect(LEVELS_CATALOG.map((l) => l.id)).toEqual([1, 2, 3, 4, 5]);
    expect(LEVELS_CATALOG.map((l) => t(l.titleKey))).toEqual([
      'Bin Master Challenge',
      'Destination Race',
      'Fox & Grapes',
      'Home Clean Challenge',
      'Plastic Monster',
    ]);
  });

  it('unlocks Level 2 only after Level 1 win or with read-only unlockAll, keeping Levels 3-5 locked', () => {
    const storage = createMemoryStorage();
    const store = new ProgressStore(storage);
    const fresh = store.load();

    // Fresh state: L1 unlocked, L2-L5 locked
    expect(isLevelUnlocked(1, fresh)).toBe(true);
    expect(isLevelUnlocked(2, fresh)).toBe(false);
    expect(isLevelUnlocked(3, fresh)).toBe(false);
    expect(isLevelUnlocked(4, fresh)).toBe(false);
    expect(isLevelUnlocked(5, fresh)).toBe(false);

    // unlockAll=true unlocks L1 & L2 without mutating storage, keeps L3-L5 locked
    expect(isLevelUnlocked(1, fresh, true)).toBe(true);
    expect(isLevelUnlocked(2, fresh, true)).toBe(true);
    expect(isLevelUnlocked(3, fresh, true)).toBe(false);
    expect(isLevelUnlocked(4, fresh, true)).toBe(false);
    expect(isLevelUnlocked(5, fresh, true)).toBe(false);
    expect(storage.data[PROGRESS_STORAGE_KEY]).toBeUndefined();

    // Completing Level 1 unlocks Level 2 automatically
    const afterL1Win = store.recordLevelWin(1, 90, 2);
    expect(isLevelUnlocked(2, afterL1Win)).toBe(true);
    expect(isLevelUnlocked(3, afterL1Win)).toBe(false);

    // Level 2 wins persist monotonically under levels[2]
    const afterL2Win1 = store.recordLevelWin(2, 95, 2);
    expect(afterL2Win1.levels[2]).toEqual({ completed: true, bestScore: 95, bestStars: 2 });
    const afterL2Win2 = store.recordLevelWin(2, 80, 1);
    expect(afterL2Win2.levels[2]).toEqual({ completed: true, bestScore: 95, bestStars: 2 });
    const afterL2Win3 = store.recordLevelWin(2, 110, 3);
    expect(afterL2Win3.levels[2]).toEqual({ completed: true, bestScore: 110, bestStars: 3 });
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
