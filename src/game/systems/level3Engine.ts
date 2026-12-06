import type { TranslationKey } from './i18n';
import {
  LEVEL3_CHOICE_STEPS,
  LEVEL3_TRAIL_ITEMS,
  getLevel3ChoiceStep,
  getLevel3TrailItem,
  type Level3ChoiceOption,
  type Level3SceneId,
  type Level3StepId,
  type Level3TrailItemId,
} from './level3Data';
import type { RngFn } from './rng';
import type { StarRating } from './scoring';
import type { BinId } from './wasteData';

export const LEVEL3_TOTAL_SCENES = 3;
export const LEVEL3_TRAIL_TOTAL_ITEMS = LEVEL3_TRAIL_ITEMS.length; // 4
export const LEVEL3_TOTAL_MILESTONES = LEVEL3_TRAIL_TOTAL_ITEMS + LEVEL3_CHOICE_STEPS.length; // 8
export const LEVEL3_POINTS_SORT_CORRECT = 15;
export const LEVEL3_POINTS_CHOICE_CORRECT = 20;
export const LEVEL3_POINTS_WRONG_PENALTY = -5;
export const LEVEL3_MAX_SCORE =
  LEVEL3_TRAIL_TOTAL_ITEMS * LEVEL3_POINTS_SORT_CORRECT +
  LEVEL3_CHOICE_STEPS.length * LEVEL3_POINTS_CHOICE_CORRECT; // 140

export type Level3Status = 'playing' | 'paused' | 'won';

export interface Level3ShuffledStep {
  readonly stepId: Level3StepId;
  readonly sceneId: 2 | 3;
  readonly choices: readonly [Level3ChoiceOption, Level3ChoiceOption, Level3ChoiceOption];
}

export interface Level3State {
  readonly status: Level3Status;
  readonly sceneId: Level3SceneId; // 1, 2, or 3
  readonly score: number;
  readonly mistakes: number;
  readonly stars: StarRating;
  readonly completedMilestones: number; // 0..8
  readonly progressRatio: number; // 0..1

  // Scene 1: Trail litter sorting
  readonly remainingTrailItems: readonly Level3TrailItemId[];
  readonly sortedTrailItems: readonly Level3TrailItemId[];
  readonly selectedTrailItemId: Level3TrailItemId | null;

  // Scene 2: Pocket wrapper until bin
  readonly hasPocketedWrapper: boolean;
  readonly wrapperDisposed: boolean;

  // Scene 3: Compost grape scraps -> harvest grapes
  readonly compostReady: boolean;
  readonly grapesEarned: boolean;

  // Choice steps for Scenes 2 & 3 (shuffled deterministically)
  readonly shuffledSteps: Readonly<Record<Level3StepId, Level3ShuffledStep>>;
  readonly activeStepId: Level3StepId | null;
}

export interface Level3ActionFeedback {
  readonly outcome: 'ignored' | 'correct' | 'wrong';
  readonly state: Level3State;
  readonly messageKey: TranslationKey | null;
  readonly pointsDelta: number;
  readonly wrongBinId?: BinId;
  readonly sceneAdvanced: boolean;
  readonly levelWon: boolean;
}

function shuffleThree<T>(items: readonly [T, T, T], rng: RngFn): readonly [T, T, T] {
  const arr: [T, T, T] = [items[0], items[1], items[2]];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j] as T;
    arr[j] = tmp as T;
  }
  return arr;
}

export function calculateLevel3Stars(mistakes: number): StarRating {
  if (mistakes <= 1) return 3;
  if (mistakes <= 3) return 2;
  return 1;
}

function applyPenalty(score: number): { nextScore: number; pointsDelta: number } {
  const nextScore = Math.max(0, score + LEVEL3_POINTS_WRONG_PENALTY);
  return {
    nextScore,
    pointsDelta: nextScore - score,
  };
}

export function createLevel3State(rng: RngFn = Math.random): Level3State {
  const shuffledSteps = {} as Record<Level3StepId, Level3ShuffledStep>;
  for (const step of LEVEL3_CHOICE_STEPS) {
    shuffledSteps[step.id] = {
      stepId: step.id,
      sceneId: step.sceneId,
      choices: shuffleThree(step.choices, rng),
    };
  }

  const initialItems = LEVEL3_TRAIL_ITEMS.map((item) => item.id);

  return {
    status: 'playing',
    sceneId: 1,
    score: 0,
    mistakes: 0,
    stars: 0,
    completedMilestones: 0,
    progressRatio: 0,
    remainingTrailItems: initialItems,
    sortedTrailItems: [],
    selectedTrailItemId: initialItems[0] ?? null,
    hasPocketedWrapper: false,
    wrapperDisposed: false,
    compostReady: false,
    grapesEarned: false,
    shuffledSteps,
    activeStepId: null,
  };
}

export function selectLevel3TrailItem(
  state: Level3State,
  itemId: Level3TrailItemId,
): Level3State {
  if (
    state.status !== 'playing' ||
    state.sceneId !== 1 ||
    !state.remainingTrailItems.includes(itemId) ||
    state.selectedTrailItemId === itemId
  ) {
    return state;
  }

  return {
    ...state,
    selectedTrailItemId: itemId,
  };
}

export function submitLevel3TrailSort(
  state: Level3State,
  itemId: Level3TrailItemId,
  binId: BinId,
): Level3ActionFeedback {
  if (
    state.status !== 'playing' ||
    state.sceneId !== 1 ||
    !state.remainingTrailItems.includes(itemId)
  ) {
    return {
      outcome: 'ignored',
      state,
      messageKey: null,
      pointsDelta: 0,
      sceneAdvanced: false,
      levelWon: false,
    };
  }

  const itemDef = getLevel3TrailItem(itemId);
  if (itemDef.correctBin !== binId) {
    const { nextScore, pointsDelta } = applyPenalty(state.score);
    return {
      outcome: 'wrong',
      state: {
        ...state,
        score: nextScore,
        mistakes: state.mistakes + 1,
        selectedTrailItemId: itemId,
      },
      messageKey: itemDef.wrongKey,
      pointsDelta,
      wrongBinId: binId,
      sceneAdvanced: false,
      levelWon: false,
    };
  }

  const nextRemaining = state.remainingTrailItems.filter((id) => id !== itemId);
  const nextSorted = [...state.sortedTrailItems, itemId];
  const nextCompleted = state.completedMilestones + 1;
  const scene1Done = nextRemaining.length === 0;

  return {
    outcome: 'correct',
    state: {
      ...state,
      sceneId: scene1Done ? 2 : 1,
      score: state.score + LEVEL3_POINTS_SORT_CORRECT,
      completedMilestones: nextCompleted,
      progressRatio: nextCompleted / LEVEL3_TOTAL_MILESTONES,
      remainingTrailItems: nextRemaining,
      sortedTrailItems: nextSorted,
      selectedTrailItemId: nextRemaining[0] ?? null,
      activeStepId: scene1Done ? 'pocket_trail' : null,
    },
    messageKey: itemDef.praiseKey,
    pointsDelta: LEVEL3_POINTS_SORT_CORRECT,
    sceneAdvanced: scene1Done,
    levelWon: false,
  };
}

export function submitLevel3Choice(
  state: Level3State,
  stepId: Level3StepId,
  choiceIndex: 0 | 1 | 2,
): Level3ActionFeedback {
  if (state.status !== 'playing' || state.activeStepId !== stepId) {
    return {
      outcome: 'ignored',
      state,
      messageKey: null,
      pointsDelta: 0,
      sceneAdvanced: false,
      levelWon: false,
    };
  }

  const shuffled = state.shuffledSteps[stepId];
  const chosen = shuffled?.choices[choiceIndex];
  if (!chosen) {
    return {
      outcome: 'ignored',
      state,
      messageKey: null,
      pointsDelta: 0,
      sceneAdvanced: false,
      levelWon: false,
    };
  }

  if (!chosen.isCorrect) {
    const { nextScore, pointsDelta } = applyPenalty(state.score);
    return {
      outcome: 'wrong',
      state: {
        ...state,
        score: nextScore,
        mistakes: state.mistakes + 1,
      },
      messageKey: chosen.feedbackKey,
      pointsDelta,
      sceneAdvanced: false,
      levelWon: false,
    };
  }

  const nextScore = state.score + LEVEL3_POINTS_CHOICE_CORRECT;
  const nextCompleted = state.completedMilestones + 1;
  const nextProgress = nextCompleted / LEVEL3_TOTAL_MILESTONES;

  if (stepId === 'pocket_trail') {
    return {
      outcome: 'correct',
      state: {
        ...state,
        score: nextScore,
        completedMilestones: nextCompleted,
        progressRatio: nextProgress,
        hasPocketedWrapper: true,
        activeStepId: 'pocket_bin',
      },
      messageKey: chosen.feedbackKey,
      pointsDelta: LEVEL3_POINTS_CHOICE_CORRECT,
      sceneAdvanced: false,
      levelWon: false,
    };
  }

  if (stepId === 'pocket_bin') {
    return {
      outcome: 'correct',
      state: {
        ...state,
        sceneId: 3,
        score: nextScore,
        completedMilestones: nextCompleted,
        progressRatio: nextProgress,
        hasPocketedWrapper: false,
        wrapperDisposed: true,
        activeStepId: 'compost_mix',
      },
      messageKey: chosen.feedbackKey,
      pointsDelta: LEVEL3_POINTS_CHOICE_CORRECT,
      sceneAdvanced: true,
      levelWon: false,
    };
  }

  if (stepId === 'compost_mix') {
    return {
      outcome: 'correct',
      state: {
        ...state,
        score: nextScore,
        completedMilestones: nextCompleted,
        progressRatio: nextProgress,
        compostReady: true,
        activeStepId: 'compost_harvest',
      },
      messageKey: chosen.feedbackKey,
      pointsDelta: LEVEL3_POINTS_CHOICE_CORRECT,
      sceneAdvanced: false,
      levelWon: false,
    };
  }

  // Final step: compost_harvest -> earn the grapes & win Level 3!
  const stars = calculateLevel3Stars(state.mistakes);
  return {
    outcome: 'correct',
    state: {
      ...state,
      status: 'won',
      score: nextScore,
      stars,
      completedMilestones: nextCompleted,
      progressRatio: 1,
      grapesEarned: true,
      activeStepId: null,
    },
    messageKey: chosen.feedbackKey,
    pointsDelta: LEVEL3_POINTS_CHOICE_CORRECT,
    sceneAdvanced: false,
    levelWon: true,
  };
}

export function pauseLevel3(state: Level3State): Level3State {
  if (state.status !== 'playing') {
    return state;
  }
  return {
    ...state,
    status: 'paused',
  };
}

export function resumeLevel3(state: Level3State): Level3State {
  if (state.status !== 'paused') {
    return state;
  }
  return {
    ...state,
    status: 'playing',
  };
}

export function getActiveLevel3StepPromptKey(state: Level3State): TranslationKey | null {
  if (!state.activeStepId) return null;
  return getLevel3ChoiceStep(state.activeStepId).promptKey;
}
