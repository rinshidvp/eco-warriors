import { describe, expect, it } from 'vitest';
import { LEVEL5_ITEMS, getLevel5ItemsForWave } from '../level5Data';
import {
  LEVEL5_BASE_SHRINK,
  LEVEL5_INITIAL_MONSTER_STRENGTH,
  LEVEL5_MAX_MONSTER_STRENGTH,
  LEVEL5_MAX_SCORE,
  LEVEL5_MONSTER_DANGER_THRESHOLD,
  LEVEL5_POINTS_CORRECT,
  LEVEL5_POINTS_WAVE_BONUS,
  LEVEL5_POWER_PER_CORRECT,
  LEVEL5_RECOVERY_SHRINK_BONUS,
  calculateLevel5Stars,
  createLevel5State,
  isLevel5MonsterCritical,
  pauseLevel5,
  requestLevel5Help,
  resumeLevel5,
  selectLevel5Item,
  submitLevel5Action,
} from '../level5Engine';

describe('level5Engine', () => {
  it('initializes Wave 1 with initial monster strength, 0% power, and 0% village cleanliness', () => {
    const state = createLevel5State();

    expect(state.status).toBe('playing');
    expect(state.endReason).toBeNull();
    expect(state.currentWaveIndex).toBe(0);
    expect(state.currentWaveId).toBe('wave1');
    expect(state.clearedWaves).toEqual([]);
    expect(state.remainingWaveItems).toHaveLength(3);
    expect(state.selectedItemId).toBe('carry_bag_offer');
    expect(state.monsterStrength).toBe(LEVEL5_INITIAL_MONSTER_STRENGTH);
    expect(state.cleanupPower).toBe(0);
    expect(state.villageCleanRatio).toBe(0);
    expect(state.hksBadge).toBe(false);
    expect(isLevel5MonsterCritical(state)).toBe(false);
  });

  it('strengthens the monster on mistakes with specific feedback, supports help without penalty, and shrinks on recovery', () => {
    let state = createLevel5State();
    state = selectLevel5Item(state, 'rinsed_pet_bottles');
    expect(state.selectedItemId).toBe('rinsed_pet_bottles');

    // Eco Hint does not penalize score or strengthen monster
    const helpRes = requestLevel5Help(state);
    expect(helpRes.outcome).toBe('help');
    expect(helpRes.itemId).toBe('rinsed_pet_bottles');
    expect(helpRes.messageKey).toBe('level5.item.rinsed_pet_bottles.help');
    expect(helpRes.state.monsterStrength).toBe(LEVEL5_INITIAL_MONSTER_STRENGTH);
    expect(helpRes.state.helpUsedCount).toBe(1);

    // Wrong choice strengthens monster, keeps item active for recovery, and triggers critical threshold
    const wrongRes = submitLevel5Action(helpRes.state, 'rinsed_pet_bottles', 'biodegradable');
    expect(wrongRes.outcome).toBe('wrong');
    expect(wrongRes.wrongActionId).toBe('biodegradable');
    expect(wrongRes.messageKey).toBe('level5.item.rinsed_pet_bottles.wrong');
    expect(wrongRes.monsterDelta).toBe(14);
    expect(wrongRes.state.monsterStrength).toBe(LEVEL5_INITIAL_MONSTER_STRENGTH + 14);
    expect(wrongRes.state.monsterStrength).toBeGreaterThanOrEqual(LEVEL5_MONSTER_DANGER_THRESHOLD);
    expect(isLevel5MonsterCritical(wrongRes.state)).toBe(true);
    expect(wrongRes.state.mistakes).toBe(1);
    expect(wrongRes.state.remainingWaveItems).toContain('rinsed_pet_bottles');
    expect(wrongRes.levelLost).toBe(false);

    // Recovery with correct choice shrinks monster by base + recovery bonus and charges cleanup power
    const recoverRes = submitLevel5Action(wrongRes.state, 'rinsed_pet_bottles', 'clean_dry_plastic');
    expect(recoverRes.outcome).toBe('correct');
    expect(recoverRes.recoveredFromMistake).toBe(true);
    expect(recoverRes.monsterDelta).toBe(-(LEVEL5_BASE_SHRINK + LEVEL5_RECOVERY_SHRINK_BONUS));
    expect(recoverRes.state.monsterStrength).toBe(
      wrongRes.state.monsterStrength - (LEVEL5_BASE_SHRINK + LEVEL5_RECOVERY_SHRINK_BONUS),
    );
    expect(recoverRes.state.cleanupPower).toBe(LEVEL5_POWER_PER_CORRECT);
    expect(recoverRes.state.recoveries).toBe(1);
    expect(recoverRes.state.remainingWaveItems).not.toContain('rinsed_pet_bottles');
  });

  it('loses cleanly when repeated mistakes push monster strength to 100%', () => {
    let state = createLevel5State();
    const wrong1 = submitLevel5Action(state, 'carry_bag_offer', 'biodegradable');
    expect(wrong1.levelLost).toBe(false);
    expect(wrong1.state.status).toBe('playing');

    const wrong2 = submitLevel5Action(wrong1.state, 'carry_bag_offer', 'clean_dry_plastic');
    expect(wrong2.outcome).toBe('wrong');
    expect(wrong2.levelLost).toBe(true);
    expect(wrong2.state.status).toBe('lost');
    expect(wrong2.state.endReason).toBe('monster_overwhelmed');
    expect(wrong2.state.monsterStrength).toBe(LEVEL5_MAX_MONSTER_STRENGTH);
    expect(wrong2.state.stars).toBe(0);
    expect(wrong2.state.hksBadge).toBe(false);

    // Further actions are ignored after terminal loss
    expect(submitLevel5Action(wrong2.state, 'carry_bag_offer', 'reduce_refuse').outcome).toBe(
      'ignored',
    );
  });

  it('progresses through all 3 escalating waves, dissolves the monster to 0%, and awards max score and HKS badge', () => {
    let state = createLevel5State();

    // Wave 1
    for (const item of getLevel5ItemsForWave('wave1')) {
      const res = submitLevel5Action(state, item.id, item.correctAction);
      expect(res.outcome).toBe('correct');
      state = res.state;
    }
    expect(state.clearedWaves).toEqual(['wave1']);
    expect(state.currentWaveId).toBe('wave2');
    expect(state.score).toBe(3 * LEVEL5_POINTS_CORRECT + LEVEL5_POINTS_WAVE_BONUS);
    expect(state.monsterStrength).toBeLessThan(LEVEL5_INITIAL_MONSTER_STRENGTH);

    // Wave 2
    for (const item of getLevel5ItemsForWave('wave2')) {
      const res = submitLevel5Action(state, item.id, item.correctAction);
      expect(res.outcome).toBe('correct');
      state = res.state;
    }
    expect(state.clearedWaves).toEqual(['wave1', 'wave2']);
    expect(state.currentWaveId).toBe('wave3');

    // Wave 3 -> win
    const wave3Items = getLevel5ItemsForWave('wave3');
    for (let i = 0; i < wave3Items.length; i += 1) {
      const item = wave3Items[i]!;
      const res = submitLevel5Action(state, item.id, item.correctAction);
      expect(res.outcome).toBe('correct');
      if (i === wave3Items.length - 1) {
        expect(res.waveCleared).toBe(true);
        expect(res.clearedWaveId).toBe('wave3');
        expect(res.levelWon).toBe(true);
      }
      state = res.state;
    }

    expect(state.status).toBe('won');
    expect(state.endReason).toBe('village_cleaned');
    expect(state.clearedWaves).toEqual(['wave1', 'wave2', 'wave3']);
    expect(state.resolvedItems).toHaveLength(LEVEL5_ITEMS.length);
    expect(state.monsterStrength).toBe(0);
    expect(state.cleanupPower).toBe(100);
    expect(state.villageCleanRatio).toBe(1);
    expect(state.score).toBe(LEVEL5_MAX_SCORE);
    expect(state.stars).toBe(3);
    expect(state.hksBadge).toBe(true);
  });

  it('supports pause/resume and star rating thresholds', () => {
    const state = createLevel5State();
    const paused = pauseLevel5(state);
    expect(paused.status).toBe('paused');
    expect(submitLevel5Action(paused, 'carry_bag_offer', 'reduce_refuse').outcome).toBe('ignored');
    expect(requestLevel5Help(paused).outcome).toBe('ignored');

    const resumed = resumeLevel5(paused);
    expect(resumed.status).toBe('playing');

    expect(calculateLevel5Stars({ won: false, mistakes: 0 })).toBe(0);
    expect(calculateLevel5Stars({ won: true, mistakes: 1 })).toBe(3);
    expect(calculateLevel5Stars({ won: true, mistakes: 3 })).toBe(2);
    expect(calculateLevel5Stars({ won: true, mistakes: 4 })).toBe(1);
  });
});
