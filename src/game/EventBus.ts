import type { TranslationKey } from './systems/i18n';
import type { Level1EndReason, Level1Status } from './systems/level1Engine';
import type { Level2Choice, Level2LandmarkId, Level2StopId } from './systems/level2Data';
import type { Level2Status } from './systems/level2Engine';
import type {
  Level3ChoiceOption,
  Level3SceneId,
  Level3StepId,
  Level3TrailItemId,
} from './systems/level3Data';
import type { Level3Status } from './systems/level3Engine';
import type { Level4BinId, Level4ItemId, Level4RoomId } from './systems/level4Data';
import type { Level4EndReason, Level4Status } from './systems/level4Engine';
import type { Level5ActionId, Level5ItemId, Level5WaveId } from './systems/level5Data';
import type { Level5EndReason, Level5Status } from './systems/level5Engine';
import type { StarRating } from './systems/scoring';
import type { BinId, WasteItemId } from './systems/wasteData';

export interface Level1HudSnapshot {
  status: Level1Status;
  score: number;
  lives: number;
  timeRemaining: number;
  sortedCount: number;
  totalItems: number;
  activeItemIds: WasteItemId[];
}

export interface Level2HudSnapshot {
  status: Level2Status;
  currentStopIndex: number;
  completedStops: number;
  totalStops: number;
  score: number;
  energy: number;
  leadDelta: number;
  routeProgress: number;
  correctCount: number;
  mistakes: number;
  activeStop?: {
    stopId: Level2StopId;
    stopIndex: number;
    landmark: Level2LandmarkId;
    choices: [Level2Choice, Level2Choice];
  };
}

export interface Level3HudSnapshot {
  status: Level3Status;
  sceneId: Level3SceneId;
  score: number;
  mistakes: number;
  completedMilestones: number;
  totalMilestones: number;
  progressRatio: number;
  remainingTrailItems: readonly Level3TrailItemId[];
  sortedCount: number;
  totalTrailItems: number;
  selectedTrailItemId: Level3TrailItemId | null;
  hasPocketedWrapper: boolean;
  wrapperDisposed: boolean;
  compostReady: boolean;
  grapesEarned: boolean;
  activeStep?: {
    stepId: Level3StepId;
    sceneId: 2 | 3;
    promptKey: TranslationKey;
    choices: readonly [Level3ChoiceOption, Level3ChoiceOption, Level3ChoiceOption];
  };
}

export interface Level4HudSnapshot {
  status: Level4Status;
  endReason: Level4EndReason;
  currentRoomIndex: number;
  currentRoomId: Level4RoomId;
  cleanedRooms: readonly Level4RoomId[];
  remainingRoomItems: readonly Level4ItemId[];
  sortedCount: number;
  totalItems: number;
  selectedItemId: Level4ItemId | null;
  score: number;
  mistakes: number;
  helpUsedCount: number;
  timeRemaining: number;
  totalDuration: number;
  houseCleanRatio: number;
  roomCleanRatio: number;
}

export interface Level5HudSnapshot {
  status: Level5Status;
  endReason: Level5EndReason;
  currentWaveIndex: number;
  currentWaveId: Level5WaveId;
  clearedWaves: readonly Level5WaveId[];
  remainingWaveItems: readonly Level5ItemId[];
  resolvedCount: number;
  totalItems: number;
  selectedItemId: Level5ItemId | null;
  monsterStrength: number;
  cleanupPower: number;
  score: number;
  mistakes: number;
  recoveries: number;
  helpUsedCount: number;
  villageCleanRatio: number;
}

export interface GameEventMap {
  // React -> Phaser
  'navigate-scene': { mode: 'menu' | 'level1' | 'level2' | 'level3' | 'level4' | 'level5' };
  'level1-start': { seed?: number };
  'level1-pause': { paused: boolean };
  'level2-start': { seed?: number };
  'level2-pause': { paused: boolean };
  'level2-choice': { stopId: Level2StopId; choiceIndex: 0 | 1 };
  'level2-continue': Record<string, never>;
  'level3-start': { seed?: number };
  'level3-pause': { paused: boolean };
  'level3-select-item': { itemId: Level3TrailItemId };
  'level3-sort-item': { itemId: Level3TrailItemId; binId: BinId };
  'level3-choice': { stepId: Level3StepId; choiceIndex: 0 | 1 | 2 };
  'level4-start': { durationSec?: number };
  'level4-pause': { paused: boolean };
  'level4-select-item': { itemId: Level4ItemId };
  'level4-sort-item': { itemId: Level4ItemId; binId: Level4BinId };
  'level4-help': { itemId?: Level4ItemId };
  'level5-start': Record<string, never>;
  'level5-pause': { paused: boolean };
  'level5-select-item': { itemId: Level5ItemId };
  'level5-action': { itemId: Level5ItemId; actionId: Level5ActionId };
  'level5-help': { itemId?: Level5ItemId };
  'audio-mute-set': { muted: boolean };

  // Phaser -> React
  'scene-ready': { sceneKey: string };
  'level1-state': Level1HudSnapshot;
  'level1-feedback': {
    kind: 'correct' | 'wrong';
    itemId: WasteItemId;
    binId: BinId;
    messageKey: TranslationKey;
    pointsDelta: number;
  };
  'level1-complete': {
    won: boolean;
    reason: Level1EndReason;
    score: number;
    stars: StarRating;
    timeRemaining: number;
    sortedCount: number;
  };
  'level2-state': Level2HudSnapshot;
  'level2-feedback': {
    kind: 'correct' | 'wrong';
    stopId: Level2StopId;
    tipKey: TranslationKey;
    pointsDelta: number;
    energyDelta: number;
  };
  'level2-complete': {
    won: boolean;
    score: number;
    stars: StarRating;
    correctCount: number;
    totalStops: number;
    mistakes: number;
    finalEnergy: number;
  };
  'level3-state': Level3HudSnapshot;
  'level3-feedback': {
    kind: 'correct' | 'wrong';
    messageKey: TranslationKey;
    pointsDelta: number;
    wrongBinId?: BinId;
  };
  'level3-complete': {
    won: boolean;
    score: number;
    stars: StarRating;
    mistakes: number;
    scenesCleared: number;
  };
  'level4-state': Level4HudSnapshot;
  'level4-feedback': {
    kind: 'correct' | 'wrong' | 'help';
    itemId: Level4ItemId;
    messageKey: TranslationKey;
    pointsDelta: number;
    wrongBinId?: Level4BinId;
    roomCleared?: boolean;
    clearedRoomId?: Level4RoomId;
  };
  'level4-complete': {
    won: boolean;
    reason: Level4EndReason;
    score: number;
    stars: StarRating;
    timeRemaining: number;
    roomsCleared: number;
    totalRooms: number;
    sortedCount: number;
    totalItems: number;
    mistakes: number;
    superHeroBadge: boolean;
  };
  'level5-state': Level5HudSnapshot;
  'level5-feedback': {
    kind: 'correct' | 'wrong' | 'help';
    itemId: Level5ItemId;
    messageKey: TranslationKey;
    pointsDelta: number;
    monsterDelta: number;
    powerDelta: number;
    wrongActionId?: Level5ActionId;
    recoveredFromMistake?: boolean;
    waveCleared?: boolean;
    clearedWaveId?: Level5WaveId;
  };
  'level5-complete': {
    won: boolean;
    reason: Level5EndReason;
    score: number;
    stars: StarRating;
    wavesCleared: number;
    totalWaves: number;
    resolvedCount: number;
    totalItems: number;
    mistakes: number;
    recoveries: number;
    villageCleanRatio: number;
    hksBadge: boolean;
  };
}

type EventKey = keyof GameEventMap;
type Listener<K extends EventKey> = (payload: GameEventMap[K]) => void;

export class TypedEventBus {
  private readonly listeners = new Map<EventKey, Set<Listener<EventKey>>>();

  on<K extends EventKey>(event: K, listener: Listener<K>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(listener as Listener<EventKey>);
    return () => this.off(event, listener);
  }

  off<K extends EventKey>(event: K, listener: Listener<K>): void {
    const set = this.listeners.get(event);
    if (!set) return;
    set.delete(listener as Listener<EventKey>);
    if (set.size === 0) {
      this.listeners.delete(event);
    }
  }

  emit<K extends EventKey>(event: K, payload: GameEventMap[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const listener of [...set]) {
      listener(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}

export const EventBus = new TypedEventBus();
