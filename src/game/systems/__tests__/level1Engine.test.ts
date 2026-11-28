import { describe, expect, it } from 'vitest';
import {
  LEVEL1_DURATION_SECONDS,
  LEVEL1_INITIAL_LIVES,
  LEVEL1_MAX_ACTIVE_SLOTS,
  LEVEL1_TIMER_URGENT_THRESHOLD,
  createLevel1State,
  evaluateDrop,
  isTimerUrgent,
  pauseLevel1,
  resumeLevel1,
  tickTimer,
} from '../level1Engine';
import { getWasteItem, type BinId, type WasteItemId } from '../wasteData';

function makeSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function getWrongBin(itemId: WasteItemId): BinId {
  const correct = getWasteItem(itemId).correctBin;
  return correct === 'biodegradable' ? 'plastic' : 'biodegradable';
}

describe('level1Engine', () => {
  it('initializes deterministically with 4 active slots and 6 queued items', () => {
    const a = createLevel1State(makeSeededRng(42));
    const b = createLevel1State(makeSeededRng(42));

    expect(a).toEqual(b);
    expect(a.status).toBe('playing');
    expect(a.score).toBe(0);
    expect(a.lives).toBe(LEVEL1_INITIAL_LIVES);
    expect(a.timeRemaining).toBe(LEVEL1_DURATION_SECONDS);
    expect(a.sortedCount).toBe(0);
    expect(a.totalItems).toBe(10);
    expect(a.activeSlots).toHaveLength(LEVEL1_MAX_ACTIVE_SLOTS);
    expect(a.activeSlots.every((id) => id !== null)).toBe(true);
    expect(a.queue).toHaveLength(6);

    const allIds = [...a.activeSlots, ...a.queue];
    expect(new Set(allIds).size).toBe(10);
  });

  it('adds +10, increments sortedCount, and refills exact vacated slot on correct drop', () => {
    const initial = createLevel1State(makeSeededRng(7));
    const targetItem = initial.activeSlots[1]!;
    const expectedNextFromQueue = initial.queue[0];

    const result = evaluateDrop(initial, targetItem, getWasteItem(targetItem).correctBin);

    expect(result.outcome).toBe('correct');
    expect(result.pointsDelta).toBe(10);
    expect(result.feedbackKey).toBeTruthy();
    expect(result.state.score).toBe(10);
    expect(result.state.sortedCount).toBe(1);
    expect(result.state.lives).toBe(3);
    expect(result.spawnedItem).toEqual({ slotIndex: 1, itemId: expectedNextFromQueue });
    expect(result.state.activeSlots[1]).toBe(expectedNextFromQueue);
    expect(result.state.queue).toHaveLength(5);
    // Input state was not mutated
    expect(initial.sortedCount).toBe(0);
    expect(initial.activeSlots[1]).toBe(targetItem);
  });

  it('bounces item back in same slot, deducts 1 life and -5 clamped at 0, and returns hintKey on wrong drop', () => {
    const initial = createLevel1State(makeSeededRng(11));
    const itemId = initial.activeSlots[0]!;
    const item = getWasteItem(itemId);

    const firstWrong = evaluateDrop(initial, itemId, getWrongBin(itemId));
    expect(firstWrong.outcome).toBe('wrong');
    expect(firstWrong.pointsDelta).toBe(0);
    expect(firstWrong.feedbackKey).toBe(item.hintKey);
    expect(firstWrong.spawnedItem).toBeNull();
    expect(firstWrong.state.score).toBe(0);
    expect(firstWrong.state.lives).toBe(2);
    expect(firstWrong.state.activeSlots[0]).toBe(itemId);

    const afterCorrect = evaluateDrop(firstWrong.state, itemId, item.correctBin);
    const secondItem = afterCorrect.state.activeSlots[2]!;
    const secondWrong = evaluateDrop(afterCorrect.state, secondItem, getWrongBin(secondItem));
    expect(secondWrong.pointsDelta).toBe(-5);
    expect(secondWrong.state.score).toBe(5);
    expect(secondWrong.state.lives).toBe(1);
  });

  it('ends with out_of_lives when lives reach 0 and ignores subsequent drops', () => {
    let state = createLevel1State(makeSeededRng(99));
    const itemId = state.activeSlots[0]!;
    const wrongBin = getWrongBin(itemId);

    state = evaluateDrop(state, itemId, wrongBin).state;
    state = evaluateDrop(state, itemId, wrongBin).state;
    const fatal = evaluateDrop(state, itemId, wrongBin);

    expect(fatal.state.status).toBe('lost');
    expect(fatal.state.endReason).toBe('out_of_lives');
    expect(fatal.state.lives).toBe(0);
    expect(fatal.state.stars).toBe(0);

    const lateDrop = evaluateDrop(fatal.state, itemId, getWasteItem(itemId).correctBin);
    expect(lateDrop.outcome).toBe('ignored');
    expect(lateDrop.state).toBe(fatal.state);
  });

  it('freezes timer while paused, resumes cleanly, flags urgent threshold, and ends on timeout', () => {
    let state = createLevel1State(makeSeededRng(3));
    state = tickTimer(state, 1);
    expect(state.timeRemaining).toBe(59);

    const paused = pauseLevel1(state);
    expect(paused.status).toBe('paused');
    expect(tickTimer(paused, 5).timeRemaining).toBe(59);

    const droppedWhilePaused = evaluateDrop(
      paused,
      paused.activeSlots[0]!,
      getWasteItem(paused.activeSlots[0]!).correctBin,
    );
    expect(droppedWhilePaused.outcome).toBe('ignored');

    const resumed = resumeLevel1(paused);
    expect(resumed.status).toBe('playing');

    const urgent = tickTimer(resumed, 59 - LEVEL1_TIMER_URGENT_THRESHOLD);
    expect(urgent.timeRemaining).toBe(LEVEL1_TIMER_URGENT_THRESHOLD);
    expect(isTimerUrgent(urgent)).toBe(true);

    const timedOut = tickTimer(urgent, LEVEL1_TIMER_URGENT_THRESHOLD);
    expect(timedOut.timeRemaining).toBe(0);
    expect(timedOut.status).toBe('lost');
    expect(timedOut.endReason).toBe('timeout');
    expect(timedOut.stars).toBe(0);
  });

  it('wins with 3 stars after all 10 items are sorted cleanly', () => {
    let state = createLevel1State(makeSeededRng(123));

    for (let i = 0; i < 10; i += 1) {
      const nextItem = state.activeSlots.find((id): id is WasteItemId => id !== null)!;
      const result = evaluateDrop(state, nextItem, getWasteItem(nextItem).correctBin);
      state = result.state;
    }

    expect(state.status).toBe('won');
    expect(state.endReason).toBe('completed');
    expect(state.sortedCount).toBe(10);
    expect(state.score).toBe(100);
    expect(state.lives).toBe(3);
    expect(state.stars).toBe(3);
    expect(state.activeSlots.every((slot) => slot === null)).toBe(true);
    expect(state.queue).toHaveLength(0);
  });

  it('tracks streak, returns category-aware praise, resets streak on wrong drop, and triggers streak cheers at 3, 5, and 10', () => {
    let state = createLevel1State(makeSeededRng(42));
    expect(state.streak).toBe(0);

    // 1st correct drop -> streak 1 -> category-aware praise
    const firstItem = state.activeSlots[0]!;
    const firstBin = getWasteItem(firstItem).correctBin;
    const r1 = evaluateDrop(state, firstItem, firstBin);
    expect(r1.state.streak).toBe(1);
    expect(r1.feedbackKey).toBe(`praise.${firstBin}`);
    state = r1.state;

    // Wrong drop -> streak resets to 0
    const wrongItem = state.activeSlots[0]!;
    const rWrong = evaluateDrop(state, wrongItem, getWrongBin(wrongItem));
    expect(rWrong.state.streak).toBe(0);
    expect(rWrong.feedbackKey).toBe(getWasteItem(wrongItem).hintKey);

    // Fresh run for clean 10-in-a-row streak milestones (3, 5, 10)
    let cleanState = createLevel1State(makeSeededRng(123));
    const observedKeys: string[] = [];
    for (let i = 1; i <= 10; i += 1) {
      const nextItem = cleanState.activeSlots.find((id): id is WasteItemId => id !== null)!;
      const bin = getWasteItem(nextItem).correctBin;
      const res = evaluateDrop(cleanState, nextItem, bin);
      expect(res.state.streak).toBe(i);
      observedKeys.push(res.feedbackKey ?? '');
      if (i === 3) {
        expect(res.feedbackKey).toBe('praise.streak3');
      } else if (i === 5) {
        expect(res.feedbackKey).toBe('praise.streak5');
      } else if (i === 10) {
        expect(res.feedbackKey).toBe('praise.streak10');
      } else {
        expect(res.feedbackKey).toBe(`praise.${bin}`);
      }
      cleanState = res.state;
    }
    expect(observedKeys).toHaveLength(10);
  });
});
