import { describe, expect, it } from 'vitest';
import { LEVEL4_ITEMS, getLevel4ItemsForRoom } from '../level4Data';
import {
  LEVEL4_DEFAULT_DURATION_SEC,
  LEVEL4_MAX_SCORE,
  LEVEL4_POINTS_CORRECT,
  LEVEL4_POINTS_ROOM_BONUS,
  calculateLevel4Stars,
  createLevel4State,
  isLevel4TimerUrgent,
  pauseLevel4,
  requestLevel4Help,
  resumeLevel4,
  selectLevel4Item,
  submitLevel4Sort,
  tickLevel4Timer,
} from '../level4Engine';

describe('level4Engine', () => {
  it('initializes in the Kitchen with fair countdown and 0% house cleanliness', () => {
    const state = createLevel4State();

    expect(state.status).toBe('playing');
    expect(state.endReason).toBeNull();
    expect(state.currentRoomId).toBe('kitchen');
    expect(state.currentRoomIndex).toBe(0);
    expect(state.cleanedRooms).toEqual([]);
    expect(state.remainingRoomItems).toHaveLength(3);
    expect(state.selectedItemId).toBe('veg_peels');
    expect(state.timeRemaining).toBe(LEVEL4_DEFAULT_DURATION_SEC);
    expect(state.houseCleanRatio).toBe(0);
    expect(state.roomCleanRatio).toBe(0);
    expect(state.superHeroBadge).toBe(false);
  });

  it('gives encouraging feedback on wrong choice, supports help without penalty, and allows retry', () => {
    let state = createLevel4State(90);
    state = selectLevel4Item(state, 'broken_glass_cup');
    expect(state.selectedItemId).toBe('broken_glass_cup');

    // Request Help hint -> no score penalty, increments helpUsedCount
    const helpRes = requestLevel4Help(state);
    expect(helpRes.outcome).toBe('help');
    expect(helpRes.itemId).toBe('broken_glass_cup');
    expect(helpRes.messageKey).toBe('level4.item.broken_glass_cup.help');
    expect(helpRes.state.score).toBe(0);
    expect(helpRes.state.helpUsedCount).toBe(1);

    // Wrong choice -> explains why, clamps score at 0, keeps item in room for retry
    const wrongRes = submitLevel4Sort(helpRes.state, 'broken_glass_cup', 'dry_recyclable');
    expect(wrongRes.outcome).toBe('wrong');
    expect(wrongRes.wrongBinId).toBe('dry_recyclable');
    expect(wrongRes.messageKey).toBe('level4.item.broken_glass_cup.wrong');
    expect(wrongRes.state.score).toBe(0);
    expect(wrongRes.state.mistakes).toBe(1);
    expect(wrongRes.state.remainingRoomItems).toContain('broken_glass_cup');
    expect(wrongRes.roomCleared).toBe(false);

    // Retry correctly with Ask an Adult -> succeeds and cleans item
    const rightRes = submitLevel4Sort(wrongRes.state, 'broken_glass_cup', 'ask_adult');
    expect(rightRes.outcome).toBe('correct');
    expect(rightRes.pointsDelta).toBe(LEVEL4_POINTS_CORRECT);
    expect(rightRes.state.remainingRoomItems).not.toContain('broken_glass_cup');
    expect(rightRes.state.sortedItems).toEqual(['broken_glass_cup']);
    expect(rightRes.state.roomCleanRatio).toBeCloseTo(1 / 3, 5);
    expect(rightRes.state.houseCleanRatio).toBeCloseTo(1 / 9, 5);
  });

  it('progresses Kitchen -> Bedroom -> Bathroom and awards Super Hero badge when all rooms are cleaned in time', () => {
    let state = createLevel4State(120);

    // Room 1: Kitchen
    for (const item of getLevel4ItemsForRoom('kitchen')) {
      const res = submitLevel4Sort(state, item.id, item.correctBin);
      expect(res.outcome).toBe('correct');
      state = res.state;
    }
    expect(state.cleanedRooms).toEqual(['kitchen']);
    expect(state.currentRoomId).toBe('bedroom');
    expect(state.score).toBe(3 * LEVEL4_POINTS_CORRECT + LEVEL4_POINTS_ROOM_BONUS);

    // Room 2: Bedroom
    for (const item of getLevel4ItemsForRoom('bedroom')) {
      const res = submitLevel4Sort(state, item.id, item.correctBin);
      expect(res.outcome).toBe('correct');
      state = res.state;
    }
    expect(state.cleanedRooms).toEqual(['kitchen', 'bedroom']);
    expect(state.currentRoomId).toBe('bathroom');

    // Room 3: Bathroom -> wins level and awards Super Hero badge!
    const bathroomItems = getLevel4ItemsForRoom('bathroom');
    for (let i = 0; i < bathroomItems.length; i += 1) {
      const item = bathroomItems[i]!;
      const res = submitLevel4Sort(state, item.id, item.correctBin);
      expect(res.outcome).toBe('correct');
      if (i === bathroomItems.length - 1) {
        expect(res.roomCleared).toBe(true);
        expect(res.clearedRoomId).toBe('bathroom');
        expect(res.levelWon).toBe(true);
      }
      state = res.state;
    }

    expect(state.status).toBe('won');
    expect(state.endReason).toBe('all_rooms_clean');
    expect(state.cleanedRooms).toEqual(['kitchen', 'bedroom', 'bathroom']);
    expect(state.sortedItems).toHaveLength(LEVEL4_ITEMS.length);
    expect(state.houseCleanRatio).toBe(1);
    expect(state.roomCleanRatio).toBe(1);
    expect(state.score).toBe(LEVEL4_MAX_SCORE);
    expect(state.stars).toBe(3);
    expect(state.superHeroBadge).toBe(true);
  });

  it('handles countdown urgency, pause/resume, and timeout loss without Super Hero badge', () => {
    let state = createLevel4State(18);
    expect(isLevel4TimerUrgent(state)).toBe(false);

    // Tick down into urgent window (<= 15s)
    state = tickLevel4Timer(state, 3);
    expect(state.timeRemaining).toBe(15);
    expect(isLevel4TimerUrgent(state)).toBe(true);

    // Pause freezes timer and ignores sorting/help
    const paused = pauseLevel4(state);
    expect(paused.status).toBe('paused');
    expect(tickLevel4Timer(paused, 5)).toBe(paused);
    expect(submitLevel4Sort(paused, 'veg_peels', 'biodegradable').outcome).toBe('ignored');
    expect(requestLevel4Help(paused).outcome).toBe('ignored');

    // Resume allows countdown to finish in timeout
    const resumed = resumeLevel4(paused);
    expect(resumed.status).toBe('playing');
    const timedOut = tickLevel4Timer(resumed, 15);
    expect(timedOut.status).toBe('lost');
    expect(timedOut.endReason).toBe('timeout');
    expect(timedOut.timeRemaining).toBe(0);
    expect(timedOut.stars).toBe(0);
    expect(timedOut.superHeroBadge).toBe(false);

    // Star calculation edge cases
    expect(calculateLevel4Stars({ won: false, mistakes: 0, timeRemaining: 0 })).toBe(0);
    expect(calculateLevel4Stars({ won: true, mistakes: 1, timeRemaining: 25 })).toBe(3);
    expect(calculateLevel4Stars({ won: true, mistakes: 2, timeRemaining: 10 })).toBe(2);
    expect(calculateLevel4Stars({ won: true, mistakes: 5, timeRemaining: 5 })).toBe(1);
  });
});
