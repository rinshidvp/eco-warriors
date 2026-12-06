import type { TranslationKey } from './i18n';
import {
  LEVEL4_ITEMS,
  LEVEL4_ROOMS,
  getLevel4Item,
  getLevel4ItemsForRoom,
  type Level4BinId,
  type Level4ItemId,
  type Level4RoomId,
} from './level4Data';
import type { StarRating } from './scoring';

export const LEVEL4_TOTAL_ROOMS = LEVEL4_ROOMS.length; // 3
export const LEVEL4_TOTAL_ITEMS = LEVEL4_ITEMS.length; // 9
export const LEVEL4_DEFAULT_DURATION_SEC = 120;
export const LEVEL4_URGENT_THRESHOLD_SEC = 15;
export const LEVEL4_POINTS_CORRECT = 15;
export const LEVEL4_POINTS_ROOM_BONUS = 10;
export const LEVEL4_POINTS_WRONG_PENALTY = -5;
export const LEVEL4_MAX_SCORE =
  LEVEL4_TOTAL_ITEMS * LEVEL4_POINTS_CORRECT +
  LEVEL4_TOTAL_ROOMS * LEVEL4_POINTS_ROOM_BONUS; // 165

export type Level4Status = 'playing' | 'paused' | 'won' | 'lost';
export type Level4EndReason = 'all_rooms_clean' | 'timeout' | null;

export interface Level4State {
  readonly status: Level4Status;
  readonly endReason: Level4EndReason;
  readonly currentRoomIndex: number; // 0..2
  readonly currentRoomId: Level4RoomId;
  readonly cleanedRooms: readonly Level4RoomId[];
  readonly remainingRoomItems: readonly Level4ItemId[];
  readonly sortedItems: readonly Level4ItemId[];
  readonly selectedItemId: Level4ItemId | null;
  readonly score: number;
  readonly mistakes: number;
  readonly helpUsedCount: number;
  readonly timeRemaining: number;
  readonly totalDuration: number;
  readonly stars: StarRating;
  readonly superHeroBadge: boolean;
  readonly houseCleanRatio: number; // 0..1
  readonly roomCleanRatio: number; // 0..1 for active room
}

export interface Level4ActionResult {
  readonly outcome: 'ignored' | 'correct' | 'wrong';
  readonly state: Level4State;
  readonly messageKey: TranslationKey | null;
  readonly pointsDelta: number;
  readonly wrongBinId?: Level4BinId;
  readonly roomCleared: boolean;
  readonly clearedRoomId?: Level4RoomId;
  readonly levelWon: boolean;
}

export interface Level4HelpResult {
  readonly outcome: 'ignored' | 'help';
  readonly state: Level4State;
  readonly itemId: Level4ItemId | null;
  readonly messageKey: TranslationKey | null;
}

function getRoomItemIds(roomId: Level4RoomId): readonly Level4ItemId[] {
  return getLevel4ItemsForRoom(roomId).map((item) => item.id);
}

export function calculateLevel4Stars(params: {
  won: boolean;
  mistakes: number;
  timeRemaining: number;
}): StarRating {
  if (!params.won) {
    return 0;
  }
  if (params.mistakes <= 1 && params.timeRemaining >= 20) {
    return 3;
  }
  if (params.mistakes <= 3) {
    return 2;
  }
  return 1;
}

export function isLevel4TimerUrgent(state: Level4State): boolean {
  return (
    state.status === 'playing' &&
    state.timeRemaining > 0 &&
    state.timeRemaining <= LEVEL4_URGENT_THRESHOLD_SEC
  );
}

export function createLevel4State(durationSec: number = LEVEL4_DEFAULT_DURATION_SEC): Level4State {
  const safeDuration =
    Number.isFinite(durationSec) && durationSec >= 1
      ? Math.floor(durationSec)
      : LEVEL4_DEFAULT_DURATION_SEC;

  const firstRoom = LEVEL4_ROOMS[0]!;
  const firstRoomItems = getRoomItemIds(firstRoom.id);

  return {
    status: 'playing',
    endReason: null,
    currentRoomIndex: 0,
    currentRoomId: firstRoom.id,
    cleanedRooms: [],
    remainingRoomItems: firstRoomItems,
    sortedItems: [],
    selectedItemId: firstRoomItems[0] ?? null,
    score: 0,
    mistakes: 0,
    helpUsedCount: 0,
    timeRemaining: safeDuration,
    totalDuration: safeDuration,
    stars: 0,
    superHeroBadge: false,
    houseCleanRatio: 0,
    roomCleanRatio: 0,
  };
}

export function selectLevel4Item(state: Level4State, itemId: Level4ItemId): Level4State {
  if (
    state.status !== 'playing' ||
    !state.remainingRoomItems.includes(itemId) ||
    state.selectedItemId === itemId
  ) {
    return state;
  }

  return {
    ...state,
    selectedItemId: itemId,
  };
}

export function requestLevel4Help(
  state: Level4State,
  itemId?: Level4ItemId,
): Level4HelpResult {
  if (state.status !== 'playing') {
    return {
      outcome: 'ignored',
      state,
      itemId: null,
      messageKey: null,
    };
  }

  const targetId =
    itemId && state.remainingRoomItems.includes(itemId)
      ? itemId
      : state.selectedItemId ?? state.remainingRoomItems[0] ?? null;

  if (!targetId) {
    return {
      outcome: 'ignored',
      state,
      itemId: null,
      messageKey: null,
    };
  }

  const itemDef = getLevel4Item(targetId);
  return {
    outcome: 'help',
    state: {
      ...state,
      selectedItemId: targetId,
      helpUsedCount: state.helpUsedCount + 1,
    },
    itemId: targetId,
    messageKey: itemDef.helpKey,
  };
}

export function submitLevel4Sort(
  state: Level4State,
  itemId: Level4ItemId,
  binId: Level4BinId,
): Level4ActionResult {
  if (state.status !== 'playing' || !state.remainingRoomItems.includes(itemId)) {
    return {
      outcome: 'ignored',
      state,
      messageKey: null,
      pointsDelta: 0,
      roomCleared: false,
      levelWon: false,
    };
  }

  const itemDef = getLevel4Item(itemId);

  if (itemDef.correctBin !== binId) {
    const nextScore = Math.max(0, state.score + LEVEL4_POINTS_WRONG_PENALTY);
    return {
      outcome: 'wrong',
      state: {
        ...state,
        score: nextScore,
        mistakes: state.mistakes + 1,
        selectedItemId: itemId,
      },
      messageKey: itemDef.wrongKey,
      pointsDelta: nextScore - state.score,
      wrongBinId: binId,
      roomCleared: false,
      levelWon: false,
    };
  }

  const nextRemaining = state.remainingRoomItems.filter((id) => id !== itemId);
  const nextSorted = [...state.sortedItems, itemId];
  const nextHouseCleanRatio = nextSorted.length / LEVEL4_TOTAL_ITEMS;
  const roomTotal = getRoomItemIds(state.currentRoomId).length;
  const roomCleared = nextRemaining.length === 0;
  const pointsDelta = LEVEL4_POINTS_CORRECT + (roomCleared ? LEVEL4_POINTS_ROOM_BONUS : 0);
  const nextScore = state.score + pointsDelta;

  if (!roomCleared) {
    const cleanedInRoom = roomTotal - nextRemaining.length;
    return {
      outcome: 'correct',
      state: {
        ...state,
        remainingRoomItems: nextRemaining,
        sortedItems: nextSorted,
        selectedItemId: nextRemaining[0] ?? null,
        score: nextScore,
        houseCleanRatio: nextHouseCleanRatio,
        roomCleanRatio: roomTotal > 0 ? cleanedInRoom / roomTotal : 0,
      },
      messageKey: itemDef.praiseKey,
      pointsDelta,
      roomCleared: false,
      levelWon: false,
    };
  }

  const clearedRoomId = state.currentRoomId;
  const nextCleanedRooms = [...state.cleanedRooms, clearedRoomId];
  const nextRoomIndex = state.currentRoomIndex + 1;
  const nextRoomDef = LEVEL4_ROOMS[nextRoomIndex];

  if (nextRoomDef) {
    const nextRoomItems = getRoomItemIds(nextRoomDef.id);
    return {
      outcome: 'correct',
      state: {
        ...state,
        currentRoomIndex: nextRoomIndex,
        currentRoomId: nextRoomDef.id,
        cleanedRooms: nextCleanedRooms,
        remainingRoomItems: nextRoomItems,
        sortedItems: nextSorted,
        selectedItemId: nextRoomItems[0] ?? null,
        score: nextScore,
        houseCleanRatio: nextHouseCleanRatio,
        roomCleanRatio: 0,
      },
      messageKey: itemDef.praiseKey,
      pointsDelta,
      roomCleared: true,
      clearedRoomId,
      levelWon: false,
    };
  }

  // All 3 rooms cleaned in time -> Win + Super Hero Badge!
  const stars = calculateLevel4Stars({
    won: true,
    mistakes: state.mistakes,
    timeRemaining: state.timeRemaining,
  });

  return {
    outcome: 'correct',
    state: {
      ...state,
      status: 'won',
      endReason: 'all_rooms_clean',
      cleanedRooms: nextCleanedRooms,
      remainingRoomItems: [],
      sortedItems: nextSorted,
      selectedItemId: null,
      score: nextScore,
      stars,
      superHeroBadge: true,
      houseCleanRatio: 1,
      roomCleanRatio: 1,
    },
    messageKey: itemDef.praiseKey,
    pointsDelta,
    roomCleared: true,
    clearedRoomId,
    levelWon: true,
  };
}

export function tickLevel4Timer(state: Level4State, deltaSec: number = 1): Level4State {
  if (state.status !== 'playing' || deltaSec <= 0) {
    return state;
  }

  const nextTime = Math.max(0, state.timeRemaining - deltaSec);
  if (nextTime <= 0) {
    return {
      ...state,
      status: 'lost',
      endReason: 'timeout',
      timeRemaining: 0,
      stars: 0,
      superHeroBadge: false,
    };
  }

  return {
    ...state,
    timeRemaining: nextTime,
  };
}

export function pauseLevel4(state: Level4State): Level4State {
  if (state.status !== 'playing') {
    return state;
  }
  return {
    ...state,
    status: 'paused',
  };
}

export function resumeLevel4(state: Level4State): Level4State {
  if (state.status !== 'paused') {
    return state;
  }
  return {
    ...state,
    status: 'playing',
  };
}
