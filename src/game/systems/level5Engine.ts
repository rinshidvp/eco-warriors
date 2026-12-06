import type { TranslationKey } from './i18n';
import {
  LEVEL5_ITEMS,
  LEVEL5_WAVES,
  getLevel5Item,
  getLevel5ItemsForWave,
  getLevel5Wave,
  type Level5ActionId,
  type Level5ItemId,
  type Level5WaveId,
} from './level5Data';
import type { StarRating } from './scoring';

export type Level5Status = 'playing' | 'paused' | 'won' | 'lost';
export type Level5EndReason = 'village_cleaned' | 'monster_overwhelmed' | null;

export const LEVEL5_TOTAL_WAVES = LEVEL5_WAVES.length;
export const LEVEL5_TOTAL_ITEMS = LEVEL5_ITEMS.length;
export const LEVEL5_INITIAL_MONSTER_STRENGTH = 72;
export const LEVEL5_MAX_MONSTER_STRENGTH = 100;
export const LEVEL5_MONSTER_DANGER_THRESHOLD = 85;
export const LEVEL5_BASE_SHRINK = 8;
export const LEVEL5_RECOVERY_SHRINK_BONUS = 10;
export const LEVEL5_POWER_PER_CORRECT = 34;
export const LEVEL5_POWER_WRONG_PENALTY = 15;
export const LEVEL5_POINTS_CORRECT = 20;
export const LEVEL5_POINTS_WAVE_BONUS = 30;
export const LEVEL5_POINTS_WRONG_PENALTY = 5;
export const LEVEL5_MAX_SCORE =
  LEVEL5_TOTAL_ITEMS * LEVEL5_POINTS_CORRECT + LEVEL5_TOTAL_WAVES * LEVEL5_POINTS_WAVE_BONUS;

export interface Level5State {
  readonly status: Level5Status;
  readonly endReason: Level5EndReason;
  readonly currentWaveIndex: number;
  readonly currentWaveId: Level5WaveId;
  readonly clearedWaves: readonly Level5WaveId[];
  readonly remainingWaveItems: readonly Level5ItemId[];
  readonly resolvedItems: readonly Level5ItemId[];
  readonly selectedItemId: Level5ItemId | null;
  readonly monsterStrength: number;
  readonly cleanupPower: number;
  readonly score: number;
  readonly mistakes: number;
  readonly recoveries: number;
  readonly helpUsedCount: number;
  readonly itemMistakeIds: readonly Level5ItemId[];
  readonly villageCleanRatio: number;
  readonly stars: StarRating;
  readonly hksBadge: boolean;
}

export interface Level5ActionResult {
  readonly state: Level5State;
  readonly outcome: 'correct' | 'wrong' | 'ignored';
  readonly itemId: Level5ItemId;
  readonly messageKey: TranslationKey | null;
  readonly pointsDelta: number;
  readonly monsterDelta: number;
  readonly powerDelta: number;
  readonly wrongActionId?: Level5ActionId;
  readonly recoveredFromMistake: boolean;
  readonly waveCleared: boolean;
  readonly clearedWaveId?: Level5WaveId;
  readonly levelWon: boolean;
  readonly levelLost: boolean;
}

export interface Level5HelpResult {
  readonly state: Level5State;
  readonly outcome: 'help' | 'ignored';
  readonly itemId: Level5ItemId | null;
  readonly messageKey: TranslationKey | null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function calculateLevel5Stars(params: {
  won: boolean;
  mistakes: number;
}): StarRating {
  if (!params.won) return 0;
  if (params.mistakes <= 1) return 3;
  if (params.mistakes <= 3) return 2;
  return 1;
}

export function isLevel5MonsterCritical(state: Level5State): boolean {
  return state.status === 'playing' && state.monsterStrength >= LEVEL5_MONSTER_DANGER_THRESHOLD;
}

export function createLevel5State(): Level5State {
  const firstWave = LEVEL5_WAVES[0]!;
  const firstItems = getLevel5ItemsForWave(firstWave.id).map((item) => item.id);

  return {
    status: 'playing',
    endReason: null,
    currentWaveIndex: 0,
    currentWaveId: firstWave.id,
    clearedWaves: [],
    remainingWaveItems: firstItems,
    resolvedItems: [],
    selectedItemId: firstItems[0] ?? null,
    monsterStrength: LEVEL5_INITIAL_MONSTER_STRENGTH,
    cleanupPower: 0,
    score: 0,
    mistakes: 0,
    recoveries: 0,
    helpUsedCount: 0,
    itemMistakeIds: [],
    villageCleanRatio: 0,
    stars: 0,
    hksBadge: false,
  };
}

export function selectLevel5Item(state: Level5State, itemId: Level5ItemId): Level5State {
  if (state.status !== 'playing') return state;
  if (!state.remainingWaveItems.includes(itemId)) return state;
  if (state.selectedItemId === itemId) return state;
  return {
    ...state,
    selectedItemId: itemId,
  };
}

export function submitLevel5Action(
  state: Level5State,
  itemId: Level5ItemId,
  actionId: Level5ActionId,
): Level5ActionResult {
  if (state.status !== 'playing' || !state.remainingWaveItems.includes(itemId)) {
    return {
      state,
      outcome: 'ignored',
      itemId,
      messageKey: null,
      pointsDelta: 0,
      monsterDelta: 0,
      powerDelta: 0,
      recoveredFromMistake: false,
      waveCleared: false,
      levelWon: false,
      levelLost: false,
    };
  }

  const item = getLevel5Item(itemId);
  const currentWave = getLevel5Wave(state.currentWaveId);

  if (item.correctAction !== actionId) {
    const nextMonster = clamp(
      state.monsterStrength + currentWave.wrongBoost,
      0,
      LEVEL5_MAX_MONSTER_STRENGTH,
    );
    const monsterDelta = nextMonster - state.monsterStrength;
    const nextPower = clamp(state.cleanupPower - LEVEL5_POWER_WRONG_PENALTY, 0, 100);
    const powerDelta = nextPower - state.cleanupPower;
    const nextScore = Math.max(0, state.score - LEVEL5_POINTS_WRONG_PENALTY);
    const pointsDelta = nextScore - state.score;
    const nextItemMistakeIds = state.itemMistakeIds.includes(itemId)
      ? state.itemMistakeIds
      : [...state.itemMistakeIds, itemId];
    const overwhelmed = nextMonster >= LEVEL5_MAX_MONSTER_STRENGTH;

    const nextState: Level5State = {
      ...state,
      status: overwhelmed ? 'lost' : 'playing',
      endReason: overwhelmed ? 'monster_overwhelmed' : null,
      selectedItemId: itemId,
      monsterStrength: nextMonster,
      cleanupPower: nextPower,
      score: nextScore,
      mistakes: state.mistakes + 1,
      itemMistakeIds: nextItemMistakeIds,
      stars: 0,
      hksBadge: false,
    };

    return {
      state: nextState,
      outcome: 'wrong',
      itemId,
      messageKey: item.wrongKey,
      pointsDelta,
      monsterDelta,
      powerDelta,
      wrongActionId: actionId,
      recoveredFromMistake: false,
      waveCleared: false,
      levelWon: false,
      levelLost: overwhelmed,
    };
  }

  // Correct choice!
  const recoveredFromMistake = state.itemMistakeIds.includes(itemId);
  const nextRemaining = state.remainingWaveItems.filter((id) => id !== itemId);
  const nextResolved = [...state.resolvedItems, itemId];
  const nextItemMistakeIds = state.itemMistakeIds.filter((id) => id !== itemId);
  const waveCleared = nextRemaining.length === 0;
  const isFinalWave = state.currentWaveIndex >= LEVEL5_TOTAL_WAVES - 1;
  const levelWon = waveCleared && isFinalWave;

  const pointsDelta = LEVEL5_POINTS_CORRECT + (waveCleared ? LEVEL5_POINTS_WAVE_BONUS : 0);
  const nextScore = state.score + pointsDelta;

  const shrinkAmount =
    LEVEL5_BASE_SHRINK + (recoveredFromMistake ? LEVEL5_RECOVERY_SHRINK_BONUS : 0);
  const nextMonster = levelWon ? 0 : clamp(state.monsterStrength - shrinkAmount, 4, 100);
  const monsterDelta = nextMonster - state.monsterStrength;

  const chargedPower = waveCleared ? 100 : clamp(state.cleanupPower + LEVEL5_POWER_PER_CORRECT, 0, 100);
  const nextPower = waveCleared && !levelWon ? 0 : chargedPower;
  const powerDelta = chargedPower - state.cleanupPower;

  const nextClearedWaves = waveCleared
    ? [...state.clearedWaves, state.currentWaveId]
    : state.clearedWaves;
  const nextVillageCleanRatio = nextResolved.length / LEVEL5_TOTAL_ITEMS;

  if (levelWon) {
    const stars = calculateLevel5Stars({
      won: true,
      mistakes: state.mistakes,
    });
    const nextState: Level5State = {
      ...state,
      status: 'won',
      endReason: 'village_cleaned',
      clearedWaves: nextClearedWaves,
      remainingWaveItems: [],
      resolvedItems: nextResolved,
      selectedItemId: null,
      monsterStrength: 0,
      cleanupPower: 100,
      score: nextScore,
      recoveries: state.recoveries + (recoveredFromMistake ? 1 : 0),
      itemMistakeIds: nextItemMistakeIds,
      villageCleanRatio: 1,
      stars,
      hksBadge: true,
    };

    return {
      state: nextState,
      outcome: 'correct',
      itemId,
      messageKey: item.praiseKey,
      pointsDelta,
      monsterDelta,
      powerDelta,
      recoveredFromMistake,
      waveCleared: true,
      clearedWaveId: state.currentWaveId,
      levelWon: true,
      levelLost: false,
    };
  }

  if (waveCleared) {
    const nextWaveIndex = state.currentWaveIndex + 1;
    const nextWave = LEVEL5_WAVES[nextWaveIndex]!;
    const nextWaveItems = getLevel5ItemsForWave(nextWave.id).map((i) => i.id);

    const nextState: Level5State = {
      ...state,
      currentWaveIndex: nextWaveIndex,
      currentWaveId: nextWave.id,
      clearedWaves: nextClearedWaves,
      remainingWaveItems: nextWaveItems,
      resolvedItems: nextResolved,
      selectedItemId: nextWaveItems[0] ?? null,
      monsterStrength: nextMonster,
      cleanupPower: nextPower,
      score: nextScore,
      recoveries: state.recoveries + (recoveredFromMistake ? 1 : 0),
      itemMistakeIds: nextItemMistakeIds,
      villageCleanRatio: nextVillageCleanRatio,
    };

    return {
      state: nextState,
      outcome: 'correct',
      itemId,
      messageKey: item.praiseKey,
      pointsDelta,
      monsterDelta,
      powerDelta,
      recoveredFromMistake,
      waveCleared: true,
      clearedWaveId: state.currentWaveId,
      levelWon: false,
      levelLost: false,
    };
  }

  const nextState: Level5State = {
    ...state,
    remainingWaveItems: nextRemaining,
    resolvedItems: nextResolved,
    selectedItemId: nextRemaining[0] ?? null,
    monsterStrength: nextMonster,
    cleanupPower: nextPower,
    score: nextScore,
    recoveries: state.recoveries + (recoveredFromMistake ? 1 : 0),
    itemMistakeIds: nextItemMistakeIds,
    villageCleanRatio: nextVillageCleanRatio,
  };

  return {
    state: nextState,
    outcome: 'correct',
    itemId,
    messageKey: item.praiseKey,
    pointsDelta,
    monsterDelta,
    powerDelta,
    recoveredFromMistake,
    waveCleared: false,
    levelWon: false,
    levelLost: false,
  };
}

export function requestLevel5Help(
  state: Level5State,
  itemId?: Level5ItemId,
): Level5HelpResult {
  if (state.status !== 'playing') {
    return { state, outcome: 'ignored', itemId: null, messageKey: null };
  }
  const targetId =
    itemId && state.remainingWaveItems.includes(itemId)
      ? itemId
      : (state.selectedItemId ?? state.remainingWaveItems[0] ?? null);
  if (!targetId) {
    return { state, outcome: 'ignored', itemId: null, messageKey: null };
  }

  const item = getLevel5Item(targetId);
  return {
    state: {
      ...state,
      selectedItemId: targetId,
      helpUsedCount: state.helpUsedCount + 1,
    },
    outcome: 'help',
    itemId: targetId,
    messageKey: item.helpKey,
  };
}

export function pauseLevel5(state: Level5State): Level5State {
  if (state.status !== 'playing') return state;
  return { ...state, status: 'paused' };
}

export function resumeLevel5(state: Level5State): Level5State {
  if (state.status !== 'paused') return state;
  return { ...state, status: 'playing' };
}
