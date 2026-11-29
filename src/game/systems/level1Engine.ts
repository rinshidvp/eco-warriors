import type { TranslationKey } from './i18n';
import type { RngFn } from './rng';
import { applyScoreDelta, calculateStars, type StarRating } from './scoring';
import { WASTE_ITEMS, classifyWaste, getWasteItem, type BinId, type WasteItemId } from './wasteData';

export type { RngFn } from './rng';

export const LEVEL1_DURATION_SECONDS = 60;
export const LEVEL1_INITIAL_LIVES = 3;
export const LEVEL1_MAX_ACTIVE_SLOTS = 4;
export const LEVEL1_TIMER_URGENT_THRESHOLD = 10;

export type Level1Status = 'playing' | 'paused' | 'won' | 'lost';
export type Level1EndReason = 'completed' | 'timeout' | 'out_of_lives';

export interface ActiveSlotItem {
  readonly slotIndex: 0 | 1 | 2 | 3;
  readonly itemId: WasteItemId;
}

export interface Level1State {
  readonly status: Level1Status;
  readonly score: number;
  readonly lives: number;
  readonly timeRemaining: number;
  readonly sortedCount: number;
  readonly totalItems: number;
  readonly streak: number;
  readonly activeSlots: readonly (WasteItemId | null)[];
  readonly queue: readonly WasteItemId[];
  readonly endReason: Level1EndReason | null;
  readonly stars: StarRating;
}

export interface DropResult {
  readonly state: Level1State;
  readonly outcome: 'ignored' | 'correct' | 'wrong';
  readonly pointsDelta: number;
  readonly feedbackKey: TranslationKey | null;
  readonly spawnedItem: ActiveSlotItem | null;
}

const CATEGORY_PRAISE_KEYS: Readonly<Record<BinId, TranslationKey>> = {
  biodegradable: 'praise.biodegradable',
  plastic: 'praise.plastic',
  ewaste_hazardous: 'praise.ewaste_hazardous',
  glass_metal: 'praise.glass_metal',
};

function selectCorrectPraiseKey(streak: number, binId: BinId): TranslationKey {
  if (streak === 3) return 'praise.streak3';
  if (streak === 5) return 'praise.streak5';
  if (streak === 10) return 'praise.streak10';
  return CATEGORY_PRAISE_KEYS[binId];
}

function shuffleItems(items: readonly WasteItemId[], rng: RngFn): WasteItemId[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const current = arr[i];
    const swap = arr[j];
    if (current !== undefined && swap !== undefined) {
      arr[i] = swap;
      arr[j] = current;
    }
  }
  return arr;
}

export function createLevel1State(rng: RngFn = Math.random): Level1State {
  const shuffled = shuffleItems(
    WASTE_ITEMS.map((item) => item.id),
    rng,
  );
  const activeSlots = shuffled.slice(0, LEVEL1_MAX_ACTIVE_SLOTS);
  const queue = shuffled.slice(LEVEL1_MAX_ACTIVE_SLOTS);

  return {
    status: 'playing',
    score: 0,
    lives: LEVEL1_INITIAL_LIVES,
    timeRemaining: LEVEL1_DURATION_SECONDS,
    sortedCount: 0,
    totalItems: WASTE_ITEMS.length,
    streak: 0,
    activeSlots,
    queue,
    endReason: null,
    stars: 0,
  };
}

export function evaluateDrop(
  state: Level1State,
  itemId: WasteItemId,
  binId: BinId,
): DropResult {
  if (state.status !== 'playing') {
    return {
      state,
      outcome: 'ignored',
      pointsDelta: 0,
      feedbackKey: null,
      spawnedItem: null,
    };
  }

  const slotIndex = state.activeSlots.indexOf(itemId);
  if (slotIndex === -1) {
    return {
      state,
      outcome: 'ignored',
      pointsDelta: 0,
      feedbackKey: null,
      spawnedItem: null,
    };
  }

  const isCorrect = classifyWaste(itemId, binId);
  const { nextScore, pointsDelta } = applyScoreDelta(state.score, isCorrect);

  if (isCorrect) {
    const nextSortedCount = state.sortedCount + 1;
    const nextActiveSlots = [...state.activeSlots];
    let nextQueue = state.queue;
    let spawnedItem: ActiveSlotItem | null = null;

    const nextItemId = state.queue[0];
    if (nextItemId !== undefined) {
      nextActiveSlots[slotIndex] = nextItemId;
      nextQueue = state.queue.slice(1);
      spawnedItem = {
        slotIndex: slotIndex as 0 | 1 | 2 | 3,
        itemId: nextItemId,
      };
    } else {
      nextActiveSlots[slotIndex] = null;
    }

    const won = nextSortedCount >= state.totalItems;
    const nextStatus: Level1Status = won ? 'won' : 'playing';
    const nextStars = calculateStars({ won, lives: state.lives, score: nextScore });
    const nextStreak = state.streak + 1;
    const praiseKey = selectCorrectPraiseKey(nextStreak, binId);

    return {
      state: {
        ...state,
        status: nextStatus,
        score: nextScore,
        sortedCount: nextSortedCount,
        streak: nextStreak,
        activeSlots: nextActiveSlots,
        queue: nextQueue,
        endReason: won ? 'completed' : null,
        stars: nextStars,
      },
      outcome: 'correct',
      pointsDelta,
      feedbackKey: praiseKey,
      spawnedItem,
    };
  }

  // Wrong drop: item stays in its slot (bounce-back invariant)
  const nextLives = Math.max(0, state.lives - 1);
  const lost = nextLives === 0;
  const itemDef = getWasteItem(itemId);

  return {
    state: {
      ...state,
      status: lost ? 'lost' : 'playing',
      score: nextScore,
      lives: nextLives,
      streak: 0,
      endReason: lost ? 'out_of_lives' : null,
      stars: 0,
    },
    outcome: 'wrong',
    pointsDelta,
    feedbackKey: itemDef.hintKey,
    spawnedItem: null,
  };
}

export function tickTimer(state: Level1State, deltaSeconds = 1): Level1State {
  if (state.status !== 'playing' || deltaSeconds <= 0) {
    return state;
  }

  const nextTime = Math.max(0, state.timeRemaining - deltaSeconds);
  const timedOut = nextTime === 0;

  return {
    ...state,
    timeRemaining: nextTime,
    status: timedOut ? 'lost' : 'playing',
    endReason: timedOut ? 'timeout' : null,
    stars: 0,
  };
}

export function pauseLevel1(state: Level1State): Level1State {
  if (state.status !== 'playing') {
    return state;
  }
  return { ...state, status: 'paused' };
}

export function resumeLevel1(state: Level1State): Level1State {
  if (state.status !== 'paused') {
    return state;
  }
  return { ...state, status: 'playing' };
}

export function isTimerUrgent(state: Level1State): boolean {
  return state.status === 'playing' && state.timeRemaining <= LEVEL1_TIMER_URGENT_THRESHOLD;
}
