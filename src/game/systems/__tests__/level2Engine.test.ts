import { describe, expect, it } from 'vitest';
import { LEVEL2_STOPS } from '../level2Data';
import {
  LEVEL2_INITIAL_ENERGY,
  LEVEL2_MAX_ENERGY,
  LEVEL2_MAX_SCORE,
  LEVEL2_MIN_ENERGY,
  LEVEL2_SEGMENT_BASE_MS,
  LEVEL2_SEGMENT_BOOST_MS,
  LEVEL2_SEGMENT_SLOW_MS,
  LEVEL2_TOTAL_STOPS,
  advanceRaceSegment,
  arriveAtNextStop,
  calculateLevel2Stars,
  completeRaceFinish,
  computeRacerVisualPositions,
  createLevel2State,
  pauseLevel2,
  resumeAfterFeedback,
  resumeLevel2,
  submitLevel2Choice,
  type Level2State,
} from '../level2Engine';
import { createSeededRng } from '../rng';

function pickChoiceIndex(state: Level2State, wantCorrect: boolean): 0 | 1 {
  const active = state.activeStop;
  if (!active) {
    throw new Error('Expected activeStop to be present');
  }
  return active.choices[0].isCorrect === wantCorrect ? 0 : 1;
}

function playFullRun(answers: readonly boolean[], seed = 42): Level2State {
  let state = createLevel2State(createSeededRng(seed));
  for (const wantCorrect of answers) {
    const advanced = advanceRaceSegment(state, 5000);
    expect(advanced.arrivedAtStop).toBe(true);
    state = advanced.state;
    expect(state.status).toBe('decision');

    const active = state.activeStop!;
    const idx = pickChoiceIndex(state, wantCorrect);
    const result = submitLevel2Choice(state, active.stopId, idx);
    expect(result.outcome).toBe(wantCorrect ? 'correct' : 'wrong');
    state = resumeAfterFeedback(result.state);
    expect(state.status).toBe('racing');
  }

  const finished = advanceRaceSegment(state, 5000);
  expect(finished.crossedFinish).toBe(true);
  return finished.state;
}

describe('level2Engine', () => {
  it('initializes with default race metrics and deterministic choice shuffling', () => {
    const s1 = createLevel2State(createSeededRng(1234));
    const s2 = createLevel2State(createSeededRng(1234));

    expect(s1.status).toBe('racing');
    expect(s1.pausedFrom).toBeNull();
    expect(s1.currentStopIndex).toBe(0);
    expect(s1.completedStops).toBe(0);
    expect(s1.totalStops).toBe(LEVEL2_TOTAL_STOPS);
    expect(s1.score).toBe(0);
    expect(s1.energy).toBe(LEVEL2_INITIAL_ENERGY);
    expect(s1.leadDelta).toBe(0);
    expect(s1.correctCount).toBe(0);
    expect(s1.mistakes).toBe(0);
    expect(s1.paceMode).toBe('cruise');
    expect(s1.segmentProgress).toBe(0);
    expect(s1.routeProgress).toBe(0);
    expect(s1.activeStop).toBeNull();
    expect(s1.stars).toBe(0);
    expect(s1.shuffledStops).toHaveLength(7);

    // Deterministic across identical seeds
    expect(s1.shuffledStops.map((s) => s.choices[0].id)).toEqual(
      s2.shuffledStops.map((s) => s.choices[0].id),
    );

    // Always-low vs always-high RNG flips side ordering
    const lowRngState = createLevel2State(() => 0.1);
    const highRngState = createLevel2State(() => 0.9);
    expect(lowRngState.shuffledStops.every((s) => s.choices[0].isCorrect)).toBe(true);
    expect(highRngState.shuffledStops.every((s) => !s.choices[0].isCorrect)).toBe(true);
  });

  it('advances road segments smoothly and stops at each landmark without mutating input', () => {
    const initial = createLevel2State(createSeededRng(7));
    const half = advanceRaceSegment(initial, LEVEL2_SEGMENT_BASE_MS / 2);

    expect(initial.segmentProgress).toBe(0);
    expect(half.arrivedAtStop).toBe(false);
    expect(half.crossedFinish).toBe(false);
    expect(half.state.status).toBe('racing');
    expect(half.state.segmentProgress).toBeCloseTo(0.5, 5);
    expect(half.state.routeProgress).toBeCloseTo(0.5 / 8, 5);

    // Non-positive or NaN deltaMs is a no-op
    expect(advanceRaceSegment(half.state, 0).state).toBe(half.state);
    expect(advanceRaceSegment(half.state, -100).state).toBe(half.state);
    expect(advanceRaceSegment(half.state, Number.NaN).state).toBe(half.state);

    const arrived = advanceRaceSegment(half.state, LEVEL2_SEGMENT_BASE_MS / 2);
    expect(arrived.arrivedAtStop).toBe(true);
    expect(arrived.crossedFinish).toBe(false);
    expect(arrived.state.status).toBe('decision');
    expect(arrived.state.activeStop?.stopId).toBe(LEVEL2_STOPS[0]?.id);
    expect(arrived.state.activeStop?.stopIndex).toBe(0);

    // Advancing while in decision is a no-op
    const ignored = advanceRaceSegment(arrived.state, 1000);
    expect(ignored.state).toBe(arrived.state);
    expect(ignored.arrivedAtStop).toBe(false);
  });

  it('awards +15 score, +10 energy (clamped <= 100), +1.0 leadDelta, and boost pace on correct choices', () => {
    let state = createLevel2State(() => 0.1);
    // Drive 6 correct choices to verify energy hits 100 and clamps
    for (let i = 0; i < 6; i += 1) {
      state = arriveAtNextStop(state);
      const stopId = state.activeStop!.stopId;
      const result = submitLevel2Choice(state, stopId, 0);

      expect(result.outcome).toBe('correct');
      expect(result.pointsDelta).toBe(15);
      expect(result.tipKey).toBe(LEVEL2_STOPS[i]?.praiseKey);
      expect(result.state.status).toBe('feedback_correct');
      expect(result.state.paceMode).toBe('boost');
      expect(result.state.score).toBe((i + 1) * 15);
      expect(result.state.leadDelta).toBeCloseTo(i + 1, 5);
      expect(result.state.energy).toBeLessThanOrEqual(LEVEL2_MAX_ENERGY);

      state = resumeAfterFeedback(result.state);
    }

    expect(state.energy).toBe(LEVEL2_MAX_ENERGY);
    // Boost segment duration is faster than base
    const boostStep = advanceRaceSegment(state, LEVEL2_SEGMENT_BOOST_MS);
    expect(boostStep.arrivedAtStop).toBe(true);
  });

  it('applies +0 score, -15 energy (clamped >= 10), -1.5 leadDelta, slow pace, and never eliminates early on 3+ mistakes', () => {
    let state = createLevel2State(() => 0.1);
    // Make 4 consecutive wrong choices (more than 3 mistakes)
    for (let i = 0; i < 4; i += 1) {
      state = arriveAtNextStop(state);
      const stopId = state.activeStop!.stopId;
      const result = submitLevel2Choice(state, stopId, 1);

      expect(result.outcome).toBe('wrong');
      expect(result.pointsDelta).toBe(0);
      expect(result.tipKey).toBe(LEVEL2_STOPS[i]?.ecoTipKey);
      expect(result.state.status).toBe('feedback_wrong');
      expect(result.state.paceMode).toBe('slow');
      expect(result.state.score).toBe(0);
      expect(result.state.mistakes).toBe(i + 1);
      expect(result.state.energy).toBeGreaterThanOrEqual(LEVEL2_MIN_ENERGY);

      // Must wait for resumeAfterFeedback
      expect(advanceRaceSegment(result.state, 5000).state).toBe(result.state);
      state = resumeAfterFeedback(result.state);
      expect(state.status).toBe('racing');
    }

    expect(state.energy).toBe(LEVEL2_MIN_ENERGY);
    expect(state.leadDelta).toBeCloseTo(-6.0, 5);
    expect(state.completedStops).toBe(4);
    expect(state.status).toBe('racing');

    // Slow segment takes LEVEL2_SEGMENT_SLOW_MS
    const partialSlow = advanceRaceSegment(state, LEVEL2_SEGMENT_BASE_MS);
    expect(partialSlow.arrivedAtStop).toBe(false);
    const fullSlow = advanceRaceSegment(state, LEVEL2_SEGMENT_SLOW_MS);
    expect(fullSlow.arrivedAtStop).toBe(true);
  });

  it('resolves exact win/loss, score bonus, leadDelta parity, and star boundaries across all 7 stops', () => {
    // 7/7 correct -> won, 3 stars, 110 pts, leadDelta = +7.0
    const win3 = playFullRun([true, true, true, true, true, true, true]);
    expect(win3.status).toBe('won');
    expect(win3.stars).toBe(3);
    expect(win3.score).toBe(LEVEL2_MAX_SCORE);
    expect(win3.leadDelta).toBeCloseTo(7.0, 5);
    expect(win3.routeProgress).toBe(1);

    // 6/7 correct -> won, 2 stars, 95 pts, leadDelta = +4.5
    const win2 = playFullRun([true, true, false, true, true, true, true]);
    expect(win2.status).toBe('won');
    expect(win2.stars).toBe(2);
    expect(win2.score).toBe(95);
    expect(win2.leadDelta).toBeCloseTo(4.5, 5);

    // 5/7 correct -> won, 1 star, 80 pts, leadDelta = +2.0
    const win1 = playFullRun([true, false, true, false, true, true, true]);
    expect(win1.status).toBe('won');
    expect(win1.stars).toBe(1);
    expect(win1.score).toBe(80);
    expect(win1.leadDelta).toBeCloseTo(2.0, 5);

    // 4/7 correct -> lost, 0 stars, 60 pts, leadDelta = -0.5
    const loss4 = playFullRun([true, false, true, false, true, false, true]);
    expect(loss4.status).toBe('lost');
    expect(loss4.stars).toBe(0);
    expect(loss4.score).toBe(60);
    expect(loss4.leadDelta).toBeCloseTo(-0.5, 5);

    // 0/7 correct -> lost, 0 stars, 0 pts, leadDelta = -10.5
    const loss0 = playFullRun([false, false, false, false, false, false, false]);
    expect(loss0.status).toBe('lost');
    expect(loss0.stars).toBe(0);
    expect(loss0.score).toBe(0);
    expect(loss0.leadDelta).toBeCloseTo(-10.5, 5);

    expect(calculateLevel2Stars(7)).toBe(3);
    expect(calculateLevel2Stars(6)).toBe(2);
    expect(calculateLevel2Stars(5)).toBe(1);
    expect(calculateLevel2Stars(4)).toBe(0);
    expect(calculateLevel2Stars(0)).toBe(0);
  });

  it('preserves exact pre-pause status across all 4 pauseable states and ignores invalid transitions', () => {
    // 1. racing
    const racing = createLevel2State(() => 0.1);
    const pausedFromRacing = pauseLevel2(racing);
    expect(pausedFromRacing.status).toBe('paused');
    expect(pausedFromRacing.pausedFrom).toBe('racing');
    expect(pauseLevel2(pausedFromRacing)).toBe(pausedFromRacing);
    expect(resumeLevel2(pausedFromRacing).status).toBe('racing');
    expect(resumeLevel2(racing)).toBe(racing);

    // 2. decision
    const decision = arriveAtNextStop(racing);
    const pausedFromDecision = pauseLevel2(decision);
    expect(pausedFromDecision.status).toBe('paused');
    expect(pausedFromDecision.pausedFrom).toBe('decision');
    expect(resumeLevel2(pausedFromDecision).status).toBe('decision');

    // 3. feedback_correct
    const fbCorrect = submitLevel2Choice(decision, decision.activeStop!.stopId, 0).state;
    const pausedFromCorrect = pauseLevel2(fbCorrect);
    expect(pausedFromCorrect.status).toBe('paused');
    expect(pausedFromCorrect.pausedFrom).toBe('feedback_correct');
    expect(resumeLevel2(pausedFromCorrect).status).toBe('feedback_correct');

    // 4. feedback_wrong
    const fbWrong = submitLevel2Choice(decision, decision.activeStop!.stopId, 1).state;
    const pausedFromWrong = pauseLevel2(fbWrong);
    expect(pausedFromWrong.status).toBe('paused');
    expect(pausedFromWrong.pausedFrom).toBe('feedback_wrong');
    expect(resumeLevel2(pausedFromWrong).status).toBe('feedback_wrong');

    // Terminal states cannot be paused
    const won = playFullRun([true, true, true, true, true, true, true]);
    expect(pauseLevel2(won)).toBe(won);
    expect(completeRaceFinish(won)).toBe(won);
  });

  it('ignores duplicate or mismatched choice submissions', () => {
    const racing = createLevel2State(() => 0.1);
    const whileRacing = submitLevel2Choice(racing, 'brushing_tap', 0);
    expect(whileRacing.outcome).toBe('ignored');
    expect(whileRacing.state).toBe(racing);

    const decision = arriveAtNextStop(racing);
    const wrongStopId = submitLevel2Choice(decision, 'breakfast_waste', 0);
    expect(wrongStopId.outcome).toBe('ignored');
    expect(wrongStopId.state).toBe(decision);

    const firstSubmit = submitLevel2Choice(decision, 'brushing_tap', 0);
    expect(firstSubmit.outcome).toBe('correct');
    const duplicateSubmit = submitLevel2Choice(firstSubmit.state, 'brushing_tap', 0);
    expect(duplicateSubmit.outcome).toBe('ignored');
    expect(duplicateSubmit.state).toBe(firstSubmit.state);
  });

  it('maps leadDelta to horizontal racer positions with strict visual parity inside playfield bounds', () => {
    const tied = computeRacerVisualPositions(0);
    expect(tied.unniX).toBeCloseTo(tied.rivalX, 5);

    const ahead = computeRacerVisualPositions(2.0);
    expect(ahead.unniX).toBeGreaterThan(ahead.rivalX);

    const behind = computeRacerVisualPositions(-0.5);
    expect(behind.unniX).toBeLessThan(behind.rivalX);

    const extremeAhead = computeRacerVisualPositions(100, 1280);
    expect(extremeAhead.unniX).toBeGreaterThan(extremeAhead.rivalX);
    expect(extremeAhead.unniX).toBeLessThanOrEqual(1280);
    expect(extremeAhead.rivalX).toBeGreaterThanOrEqual(0);

    const extremeBehind = computeRacerVisualPositions(-100, 1280);
    expect(extremeBehind.unniX).toBeLessThan(extremeBehind.rivalX);
    expect(extremeBehind.unniX).toBeGreaterThanOrEqual(0);
    expect(extremeBehind.rivalX).toBeLessThanOrEqual(1280);
  });
});
