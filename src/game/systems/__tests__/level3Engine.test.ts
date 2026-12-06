import { describe, expect, it } from 'vitest';
import { LEVEL3_TRAIL_ITEMS, type Level3StepId } from '../level3Data';
import {
  LEVEL3_MAX_SCORE,
  LEVEL3_POINTS_CHOICE_CORRECT,
  LEVEL3_POINTS_SORT_CORRECT,
  calculateLevel3Stars,
  createLevel3State,
  pauseLevel3,
  resumeLevel3,
  selectLevel3TrailItem,
  submitLevel3Choice,
  submitLevel3TrailSort,
  type Level3State,
} from '../level3Engine';
import { createSeededRng } from '../rng';

function findChoiceIndex(state: Level3State, stepId: Level3StepId, wantCorrect: boolean): 0 | 1 | 2 {
  const step = state.shuffledSteps[stepId];
  const idx = step.choices.findIndex((c) => c.isCorrect === wantCorrect);
  if (idx !== 0 && idx !== 1 && idx !== 2) {
    throw new Error(`Expected choice index for ${stepId}`);
  }
  return idx;
}

function completeScene1(initial: Level3State): Level3State {
  let state = initial;
  for (const item of LEVEL3_TRAIL_ITEMS) {
    const res = submitLevel3TrailSort(state, item.id, item.correctBin);
    expect(res.outcome).toBe('correct');
    state = res.state;
  }
  return state;
}

describe('level3Engine', () => {
  it('initializes Scene 1 cleanly with deterministic choice shuffling', () => {
    const s1 = createLevel3State(createSeededRng(101));
    const s2 = createLevel3State(createSeededRng(101));

    expect(s1.status).toBe('playing');
    expect(s1.sceneId).toBe(1);
    expect(s1.score).toBe(0);
    expect(s1.mistakes).toBe(0);
    expect(s1.remainingTrailItems).toHaveLength(4);
    expect(s1.selectedTrailItemId).toBe('banana_peel');
    expect(s1.hasPocketedWrapper).toBe(false);
    expect(s1.compostReady).toBe(false);
    expect(s1.grapesEarned).toBe(false);

    expect(s1.shuffledSteps.pocket_trail.choices.map((c) => c.id)).toEqual(
      s2.shuffledSteps.pocket_trail.choices.map((c) => c.id),
    );
  });

  it('explains wrong trail sorts and allows retry until all 4 items advance to Scene 2', () => {
    let state = createLevel3State(createSeededRng(42));
    state = selectLevel3TrailItem(state, 'chip_wrapper');
    expect(state.selectedTrailItemId).toBe('chip_wrapper');

    // Wrong bin: banana_peel into plastic -> penalty clamped at 0, item remains for retry
    const wrong = submitLevel3TrailSort(state, 'banana_peel', 'plastic');
    expect(wrong.outcome).toBe('wrong');
    expect(wrong.wrongBinId).toBe('plastic');
    expect(wrong.messageKey).toBe('level3.scene1.item.banana_peel.wrong');
    expect(wrong.state.score).toBe(0);
    expect(wrong.state.mistakes).toBe(1);
    expect(wrong.state.remainingTrailItems).toContain('banana_peel');
    expect(wrong.sceneAdvanced).toBe(false);

    // Retry correctly
    const right = submitLevel3TrailSort(wrong.state, 'banana_peel', 'biodegradable');
    expect(right.outcome).toBe('correct');
    expect(right.pointsDelta).toBe(LEVEL3_POINTS_SORT_CORRECT);
    expect(right.state.remainingTrailItems).not.toContain('banana_peel');
    expect(right.state.sortedTrailItems).toEqual(['banana_peel']);

    // Finish remaining 3 items -> transitions to Scene 2 pocket_trail
    state = right.state;
    for (const item of LEVEL3_TRAIL_ITEMS.slice(1)) {
      const res = submitLevel3TrailSort(state, item.id, item.correctBin);
      expect(res.outcome).toBe('correct');
      state = res.state;
    }

    expect(state.sceneId).toBe(2);
    expect(state.activeStepId).toBe('pocket_trail');
    expect(state.remainingTrailItems).toHaveLength(0);
    expect(state.score).toBe(4 * LEVEL3_POINTS_SORT_CORRECT);
  });

  it('runs Scene 2 (pocket wrapper -> plastic bin) and Scene 3 (compost -> grapes) with retry support and full win', () => {
    let state = completeScene1(createLevel3State(createSeededRng(7)));
    expect(state.sceneId).toBe(2);

    // Scene 2 Step 1: wrong choice explains why & allows retry
    const wrongPocketIdx = findChoiceIndex(state, 'pocket_trail', false);
    const wrongPocket = submitLevel3Choice(state, 'pocket_trail', wrongPocketIdx);
    expect(wrongPocket.outcome).toBe('wrong');
    expect(wrongPocket.messageKey).toBeTruthy();
    expect(wrongPocket.state.activeStepId).toBe('pocket_trail');
    expect(wrongPocket.state.hasPocketedWrapper).toBe(false);

    // Retry correctly: pocket the wrapper
    const rightPocketIdx = findChoiceIndex(wrongPocket.state, 'pocket_trail', true);
    const rightPocket = submitLevel3Choice(wrongPocket.state, 'pocket_trail', rightPocketIdx);
    expect(rightPocket.outcome).toBe('correct');
    expect(rightPocket.pointsDelta).toBe(LEVEL3_POINTS_CHOICE_CORRECT);
    expect(rightPocket.state.hasPocketedWrapper).toBe(true);
    expect(rightPocket.state.activeStepId).toBe('pocket_bin');

    // Scene 2 Step 2: dispose in Plastic bin -> advances to Scene 3
    const rightBinIdx = findChoiceIndex(rightPocket.state, 'pocket_bin', true);
    const rightBin = submitLevel3Choice(rightPocket.state, 'pocket_bin', rightBinIdx);
    expect(rightBin.outcome).toBe('correct');
    expect(rightBin.sceneAdvanced).toBe(true);
    expect(rightBin.state.sceneId).toBe(3);
    expect(rightBin.state.hasPocketedWrapper).toBe(false);
    expect(rightBin.state.wrapperDisposed).toBe(true);
    expect(rightBin.state.activeStepId).toBe('compost_mix');

    // Scene 3 Step 1: compost grape scraps & dry leaves
    const rightCompostIdx = findChoiceIndex(rightBin.state, 'compost_mix', true);
    const rightCompost = submitLevel3Choice(rightBin.state, 'compost_mix', rightCompostIdx);
    expect(rightCompost.outcome).toBe('correct');
    expect(rightCompost.state.compostReady).toBe(true);
    expect(rightCompost.state.activeStepId).toBe('compost_harvest');

    // Scene 3 Step 2: feed grapevine roots -> win!
    const rightHarvestIdx = findChoiceIndex(rightCompost.state, 'compost_harvest', true);
    const winRes = submitLevel3Choice(rightCompost.state, 'compost_harvest', rightHarvestIdx);
    expect(winRes.outcome).toBe('correct');
    expect(winRes.levelWon).toBe(true);
    expect(winRes.state.status).toBe('won');
    expect(winRes.state.grapesEarned).toBe(true);
    expect(winRes.state.progressRatio).toBe(1);
    expect(winRes.state.stars).toBe(3); // 1 mistake -> 3 stars
  });

  it('awards perfect max score on a flawless run and computes star thresholds accurately', () => {
    let state = completeScene1(createLevel3State(createSeededRng(99)));
    const steps: Level3StepId[] = ['pocket_trail', 'pocket_bin', 'compost_mix', 'compost_harvest'];
    for (const stepId of steps) {
      const idx = findChoiceIndex(state, stepId, true);
      state = submitLevel3Choice(state, stepId, idx).state;
    }

    expect(state.status).toBe('won');
    expect(state.score).toBe(LEVEL3_MAX_SCORE);
    expect(state.mistakes).toBe(0);
    expect(state.stars).toBe(3);

    expect(calculateLevel3Stars(0)).toBe(3);
    expect(calculateLevel3Stars(1)).toBe(3);
    expect(calculateLevel3Stars(2)).toBe(2);
    expect(calculateLevel3Stars(3)).toBe(2);
    expect(calculateLevel3Stars(4)).toBe(1);
    expect(calculateLevel3Stars(9)).toBe(1);
  });

  it('supports pause/resume and ignores actions while paused or mismatched', () => {
    const playing = createLevel3State(createSeededRng(5));
    const paused = pauseLevel3(playing);
    expect(paused.status).toBe('paused');
    expect(pauseLevel3(paused)).toBe(paused);

    // Actions while paused are ignored
    const ignoredSort = submitLevel3TrailSort(paused, 'banana_peel', 'biodegradable');
    expect(ignoredSort.outcome).toBe('ignored');
    expect(ignoredSort.state).toBe(paused);

    const resumed = resumeLevel3(paused);
    expect(resumed.status).toBe('playing');
    expect(resumeLevel3(resumed)).toBe(resumed);

    // Out-of-scene choice is ignored
    const ignoredChoice = submitLevel3Choice(resumed, 'pocket_trail', 0);
    expect(ignoredChoice.outcome).toBe('ignored');
  });
});
