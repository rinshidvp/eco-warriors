import type { TranslationKey } from './systems/i18n';
import type { Level1EndReason, Level1Status } from './systems/level1Engine';
import type { Level2Choice, Level2LandmarkId, Level2StopId } from './systems/level2Data';
import type { Level2Status } from './systems/level2Engine';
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

export interface GameEventMap {
  // React -> Phaser
  'navigate-scene': { mode: 'menu' | 'level1' | 'level2' };
  'level1-start': { seed?: number };
  'level1-pause': { paused: boolean };
  'level2-start': { seed?: number };
  'level2-pause': { paused: boolean };
  'level2-choice': { stopId: Level2StopId; choiceIndex: 0 | 1 };
  'level2-continue': Record<string, never>;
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
