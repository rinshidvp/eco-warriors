import type { TranslationKey } from './i18n';
import {
  LEVEL2_STOPS,
  getLevel2Stop,
  type Level2Choice,
  type Level2LandmarkId,
  type Level2StopId,
} from './level2Data';
import type { RngFn } from './rng';
import type { StarRating } from './scoring';

export const LEVEL2_TOTAL_STOPS = 7;
export const LEVEL2_TOTAL_SEGMENTS = 8; // 7 approach segments + 1 finish sprint
export const LEVEL2_INITIAL_ENERGY = 50;
export const LEVEL2_MIN_ENERGY = 10;
export const LEVEL2_MAX_ENERGY = 100;
export const LEVEL2_ENERGY_CORRECT_DELTA = 10;
export const LEVEL2_ENERGY_WRONG_DELTA = -15;
export const LEVEL2_LEAD_CORRECT_DELTA = 1.0;
export const LEVEL2_LEAD_WRONG_DELTA = -1.5;
export const LEVEL2_POINTS_CORRECT = 15;
export const LEVEL2_WIN_BONUS = 5;
export const LEVEL2_MAX_SCORE = 110;
export const LEVEL2_WIN_MIN_CORRECT = 5;
export const LEVEL2_SEGMENT_BASE_MS = 2500;
export const LEVEL2_SEGMENT_BOOST_MS = 2200;
export const LEVEL2_SEGMENT_SLOW_MS = 2800;

export type Level2Status =
  | 'racing'
  | 'decision'
  | 'feedback_correct'
  | 'feedback_wrong'
  | 'paused'
  | 'won'
  | 'lost';

export type Level2PauseableStatus =
  | 'racing'
  | 'decision'
  | 'feedback_correct'
  | 'feedback_wrong';

export type Level2PaceMode = 'cruise' | 'boost' | 'slow';

export interface Level2ActiveStop {
  readonly stopId: Level2StopId;
  readonly stopIndex: number; // 0..6
  readonly landmark: Level2LandmarkId;
  readonly choices: readonly [Level2Choice, Level2Choice];
}

export interface Level2State {
  readonly status: Level2Status;
  readonly pausedFrom: Level2PauseableStatus | null;
  readonly currentStopIndex: number; // 0..7 (7 = final sprint to Swap Shop Finish Line)
  readonly completedStops: number; // 0..7
  readonly totalStops: number; // 7
  readonly score: number;
  readonly energy: number; // 10..100
  readonly leadDelta: number; // starts 0; +1.0 correct, -1.5 wrong
  readonly correctCount: number;
  readonly mistakes: number;
  readonly paceMode: Level2PaceMode;
  readonly segmentProgress: number; // 0..1 within current road segment
  readonly routeProgress: number; // 0..1 across all 8 segments
  readonly shuffledStops: readonly Level2ActiveStop[];
  readonly activeStop: Level2ActiveStop | null;
  readonly stars: StarRating;
}

export interface Level2AdvanceResult {
  readonly state: Level2State;
  readonly arrivedAtStop: boolean;
  readonly crossedFinish: boolean;
}

export interface Level2ChoiceResult {
  readonly state: Level2State;
  readonly outcome: 'ignored' | 'correct' | 'wrong';
  readonly pointsDelta: number;
  readonly energyDelta: number;
  readonly tipKey: TranslationKey | null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function getSegmentDurationMs(paceMode: Level2PaceMode): number {
  if (paceMode === 'boost') return LEVEL2_SEGMENT_BOOST_MS;
  if (paceMode === 'slow') return LEVEL2_SEGMENT_SLOW_MS;
  return LEVEL2_SEGMENT_BASE_MS;
}

function computeRouteProgress(completedStops: number, segmentProgress: number): number {
  return clamp((completedStops + segmentProgress) / LEVEL2_TOTAL_SEGMENTS, 0, 1);
}

function isPauseableStatus(status: Level2Status): status is Level2PauseableStatus {
  return (
    status === 'racing' ||
    status === 'decision' ||
    status === 'feedback_correct' ||
    status === 'feedback_wrong'
  );
}

export function createLevel2State(rng: RngFn = Math.random): Level2State {
  const shuffledStops: Level2ActiveStop[] = LEVEL2_STOPS.map((stop, index) => {
    const ecoFirst = rng() < 0.5;
    const choices: readonly [Level2Choice, Level2Choice] = ecoFirst
      ? [stop.ecoChoice, stop.wastefulChoice]
      : [stop.wastefulChoice, stop.ecoChoice];

    return {
      stopId: stop.id,
      stopIndex: index,
      landmark: stop.landmark,
      choices,
    };
  });

  return {
    status: 'racing',
    pausedFrom: null,
    currentStopIndex: 0,
    completedStops: 0,
    totalStops: LEVEL2_TOTAL_STOPS,
    score: 0,
    energy: LEVEL2_INITIAL_ENERGY,
    leadDelta: 0,
    correctCount: 0,
    mistakes: 0,
    paceMode: 'cruise',
    segmentProgress: 0,
    routeProgress: 0,
    shuffledStops,
    activeStop: null,
    stars: 0,
  };
}

export function arriveAtNextStop(state: Level2State): Level2State {
  if (state.status !== 'racing' || state.completedStops >= state.totalStops) {
    return state;
  }

  const nextStop = state.shuffledStops[state.currentStopIndex];
  if (!nextStop) {
    return state;
  }

  return {
    ...state,
    status: 'decision',
    segmentProgress: 1,
    routeProgress: computeRouteProgress(state.completedStops, 1),
    activeStop: nextStop,
  };
}

export function calculateLevel2Stars(correctCount: number): StarRating {
  if (correctCount >= 7) return 3;
  if (correctCount === 6) return 2;
  if (correctCount === 5) return 1;
  return 0;
}

export function completeRaceFinish(state: Level2State): Level2State {
  if (state.status === 'won' || state.status === 'lost') {
    return state;
  }

  const won = state.correctCount >= LEVEL2_WIN_MIN_CORRECT;
  const finalScore = won ? state.score + LEVEL2_WIN_BONUS : state.score;
  const stars = won ? calculateLevel2Stars(state.correctCount) : 0;

  return {
    ...state,
    status: won ? 'won' : 'lost',
    pausedFrom: null,
    score: finalScore,
    stars,
    segmentProgress: 1,
    routeProgress: 1,
    activeStop: null,
  };
}

export function advanceRaceSegment(
  state: Level2State,
  deltaMs: number,
): Level2AdvanceResult {
  if (state.status !== 'racing' || !Number.isFinite(deltaMs) || deltaMs <= 0) {
    return { state, arrivedAtStop: false, crossedFinish: false };
  }

  const durationMs = getSegmentDurationMs(state.paceMode);
  const nextSegment = state.segmentProgress + deltaMs / durationMs;

  if (nextSegment >= 1) {
    if (state.completedStops < state.totalStops) {
      return {
        state: arriveAtNextStop(state),
        arrivedAtStop: true,
        crossedFinish: false,
      };
    }

    return {
      state: completeRaceFinish(state),
      arrivedAtStop: false,
      crossedFinish: true,
    };
  }

  return {
    state: {
      ...state,
      segmentProgress: nextSegment,
      routeProgress: computeRouteProgress(state.completedStops, nextSegment),
    },
    arrivedAtStop: false,
    crossedFinish: false,
  };
}

export function submitLevel2Choice(
  state: Level2State,
  stopId: Level2StopId,
  choiceIndex: 0 | 1,
): Level2ChoiceResult {
  if (state.status !== 'decision' || !state.activeStop || state.activeStop.stopId !== stopId) {
    return {
      state,
      outcome: 'ignored',
      pointsDelta: 0,
      energyDelta: 0,
      tipKey: null,
    };
  }

  const chosen = state.activeStop.choices[choiceIndex];
  if (!chosen) {
    return {
      state,
      outcome: 'ignored',
      pointsDelta: 0,
      energyDelta: 0,
      tipKey: null,
    };
  }

  const stopDef = getLevel2Stop(stopId);
  const nextCompleted = state.completedStops + 1;
  const nextStopIndex = state.currentStopIndex + 1;

  if (chosen.isCorrect) {
    const nextEnergy = clamp(
      state.energy + LEVEL2_ENERGY_CORRECT_DELTA,
      LEVEL2_MIN_ENERGY,
      LEVEL2_MAX_ENERGY,
    );
    const actualEnergyDelta = nextEnergy - state.energy;

    return {
      state: {
        ...state,
        status: 'feedback_correct',
        score: state.score + LEVEL2_POINTS_CORRECT,
        energy: nextEnergy,
        leadDelta: state.leadDelta + LEVEL2_LEAD_CORRECT_DELTA,
        correctCount: state.correctCount + 1,
        completedStops: nextCompleted,
        currentStopIndex: nextStopIndex,
        paceMode: 'boost',
        segmentProgress: 0,
        routeProgress: computeRouteProgress(nextCompleted, 0),
        activeStop: null,
      },
      outcome: 'correct',
      pointsDelta: LEVEL2_POINTS_CORRECT,
      energyDelta: actualEnergyDelta,
      tipKey: stopDef.praiseKey,
    };
  }

  const nextEnergy = clamp(
    state.energy + LEVEL2_ENERGY_WRONG_DELTA,
    LEVEL2_MIN_ENERGY,
    LEVEL2_MAX_ENERGY,
  );
  const actualEnergyDelta = nextEnergy - state.energy;

  return {
    state: {
      ...state,
      status: 'feedback_wrong',
      energy: nextEnergy,
      leadDelta: state.leadDelta + LEVEL2_LEAD_WRONG_DELTA,
      mistakes: state.mistakes + 1,
      completedStops: nextCompleted,
      currentStopIndex: nextStopIndex,
      paceMode: 'slow',
      segmentProgress: 0,
      routeProgress: computeRouteProgress(nextCompleted, 0),
      activeStop: null,
    },
    outcome: 'wrong',
    pointsDelta: 0,
    energyDelta: actualEnergyDelta,
    tipKey: stopDef.ecoTipKey,
  };
}

export function resumeAfterFeedback(state: Level2State): Level2State {
  if (state.status !== 'feedback_correct' && state.status !== 'feedback_wrong') {
    return state;
  }

  return {
    ...state,
    status: 'racing',
  };
}

export function pauseLevel2(state: Level2State): Level2State {
  if (!isPauseableStatus(state.status)) {
    return state;
  }

  return {
    ...state,
    status: 'paused',
    pausedFrom: state.status,
  };
}

export function resumeLevel2(state: Level2State): Level2State {
  if (state.status !== 'paused' || !state.pausedFrom) {
    return state;
  }

  return {
    ...state,
    status: state.pausedFrom,
    pausedFrom: null,
  };
}

export function computeRacerVisualPositions(
  leadDelta: number,
  playfieldWidth = 1280,
): { unniX: number; rivalX: number } {
  const centerX = playfieldWidth * 0.44;
  const maxSpread = playfieldWidth * 0.24;
  const clampedLead = clamp(leadDelta, -10.5, 10.5);
  const offset = (clampedLead / 10.5) * maxSpread;
  const minX = playfieldWidth * 0.14;
  const maxX = playfieldWidth * 0.82;

  return {
    unniX: clamp(centerX + offset, minX, maxX),
    rivalX: clamp(centerX - offset, minX, maxX),
  };
}
