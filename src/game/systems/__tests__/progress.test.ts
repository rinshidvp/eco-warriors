import { describe, expect, it } from 'vitest';
import { t } from '../i18n';
import {
  LEVELS_CATALOG,
  PROGRESS_STORAGE_KEY,
  ProgressStore,
  areAllLevelsCompleted,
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

  it('unlocks Levels 2–5 sequentially after prior wins (or unlockAll) and detects all-five completion', () => {
    const storage = createMemoryStorage();
    const store = new ProgressStore(storage);
    const fresh = store.load();

    // Fresh state: L1 unlocked, L2-L5 locked
    expect(isLevelUnlocked(1, fresh)).toBe(true);
    expect(isLevelUnlocked(2, fresh)).toBe(false);
    expect(isLevelUnlocked(3, fresh)).toBe(false);
    expect(isLevelUnlocked(4, fresh)).toBe(false);
    expect(isLevelUnlocked(5, fresh)).toBe(false);
    expect(areAllLevelsCompleted(fresh)).toBe(false);

    // unlockAll=true unlocks L1-L5 without mutating storage
    expect(isLevelUnlocked(1, fresh, true)).toBe(true);
    expect(isLevelUnlocked(2, fresh, true)).toBe(true);
    expect(isLevelUnlocked(3, fresh, true)).toBe(true);
    expect(isLevelUnlocked(4, fresh, true)).toBe(true);
    expect(isLevelUnlocked(5, fresh, true)).toBe(true);
    expect(storage.data[PROGRESS_STORAGE_KEY]).toBeUndefined();

    // Completing Level 1 unlocks Level 2 automatically, Levels 3-5 still locked
    const afterL1Win = store.recordLevelWin(1, 90, 2);
    expect(isLevelUnlocked(2, afterL1Win)).toBe(true);
    expect(isLevelUnlocked(3, afterL1Win)).toBe(false);
    expect(isLevelUnlocked(4, afterL1Win)).toBe(false);
    expect(isLevelUnlocked(5, afterL1Win)).toBe(false);

    // Level 2 wins persist monotonically under levels[2] and unlock Level 3 (L4-L5 still locked)
    const afterL2Win1 = store.recordLevelWin(2, 95, 2);
    expect(afterL2Win1.levels[2]).toEqual({ completed: true, bestScore: 95, bestStars: 2 });
    expect(isLevelUnlocked(3, afterL2Win1)).toBe(true);
    expect(isLevelUnlocked(4, afterL2Win1)).toBe(false);

    const afterL2Win2 = store.recordLevelWin(2, 80, 1);
    expect(afterL2Win2.levels[2]).toEqual({ completed: true, bestScore: 95, bestStars: 2 });
    const afterL2Win3 = store.recordLevelWin(2, 110, 3);
    expect(afterL2Win3.levels[2]).toEqual({ completed: true, bestScore: 110, bestStars: 3 });

    // Level 3 wins persist monotonically under levels[3] and unlock Level 4, while Level 5 stays locked
    const afterL3Win1 = store.recordLevelWin(3, 120, 2);
    expect(afterL3Win1.levels[3]).toEqual({ completed: true, bestScore: 120, bestStars: 2 });
    expect(isLevelUnlocked(4, afterL3Win1)).toBe(true);
    expect(isLevelUnlocked(5, afterL3Win1)).toBe(false);
    const afterL3Win2 = store.recordLevelWin(3, 140, 3);
    expect(afterL3Win2.levels[3]).toEqual({ completed: true, bestScore: 140, bestStars: 3 });

    // Level 4 wins persist monotonically with Super Hero badge and unlock Level 5
    const afterL4Win1 = store.recordLevelWin(4, 150, 2, { badgeEarned: true });
    expect(afterL4Win1.levels[4]).toEqual({
      completed: true,
      bestScore: 150,
      bestStars: 2,
      badgeEarned: true,
    });
    expect(isLevelUnlocked(5, afterL4Win1)).toBe(true);
    expect(areAllLevelsCompleted(afterL4Win1)).toBe(false);

    const afterL4Win2 = store.recordLevelWin(4, 120, 1);
    expect(afterL4Win2.levels[4]).toEqual({
      completed: true,
      bestScore: 150,
      bestStars: 2,
      badgeEarned: true,
    });

    // Level 5 win persists monotonically with HKS badge and completes all 5 levels
    const afterL5Win1 = store.recordLevelWin(5, 240, 3, { badgeEarned: true });
    expect(afterL5Win1.levels[5]).toEqual({
      completed: true,
      bestScore: 240,
      bestStars: 3,
      badgeEarned: true,
    });
    expect(areAllLevelsCompleted(afterL5Win1)).toBe(true);

    const afterL5Win2 = store.recordLevelWin(5, 180, 2);
    expect(afterL5Win2.levels[5]).toEqual({
      completed: true,
      bestScore: 240,
      bestStars: 3,
      badgeEarned: true,
    });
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
