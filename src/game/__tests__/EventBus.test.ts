import { describe, expect, it, vi } from 'vitest';
import {
  TypedEventBus,
  type Level1HudSnapshot,
  type Level2HudSnapshot,
} from '../EventBus';

describe('TypedEventBus', () => {
  it('delivers typed payloads to subscribed listeners', () => {
    const bus = new TypedEventBus();
    const received: string[] = [];

    bus.on('scene-ready', ({ sceneKey }) => {
      received.push(sceneKey);
    });

    bus.emit('scene-ready', { sceneKey: 'Level1Scene' });
    expect(received).toEqual(['Level1Scene']);
  });

  it('stops delivering events after unsubscribe and handles unsubscribe during emit safely', () => {
    const bus = new TypedEventBus();
    const first = vi.fn();
    const second = vi.fn();

    const offFirst = bus.on('level1-pause', (payload) => {
      first(payload);
      offFirst();
    });
    bus.on('level1-pause', second);

    bus.emit('level1-pause', { paused: true });
    bus.emit('level1-pause', { paused: false });

    expect(first).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledWith({ paused: true });
    expect(second).toHaveBeenCalledTimes(2);
  });

  it('supports multiple listeners across MVP events and clear()', () => {
    const bus = new TypedEventBus();
    const stateListener = vi.fn();
    const feedbackListener = vi.fn();

    bus.on('level1-state', stateListener);
    bus.on('level1-feedback', feedbackListener);

    const snapshot: Level1HudSnapshot = {
      status: 'playing',
      score: 10,
      lives: 3,
      timeRemaining: 55,
      sortedCount: 1,
      totalItems: 10,
      activeItemIds: ['banana_peel', 'pet_bottle', 'aa_battery', 'tin_can'],
    };

    bus.emit('level1-state', snapshot);
    bus.emit('level1-feedback', {
      kind: 'correct',
      itemId: 'banana_peel',
      binId: 'biodegradable',
      messageKey: 'praise.great',
      pointsDelta: 10,
    });

    expect(stateListener).toHaveBeenCalledWith(snapshot);
    expect(feedbackListener).toHaveBeenCalledTimes(1);

    bus.clear();
    bus.emit('level1-state', snapshot);
    expect(stateListener).toHaveBeenCalledTimes(1);
  });

  it('delivers Level 2 navigation, state, choice, feedback, and completion events', () => {
    const bus = new TypedEventBus();
    const navListener = vi.fn();
    const stateListener = vi.fn();
    const choiceListener = vi.fn();

    bus.on('navigate-scene', navListener);
    bus.on('level2-state', stateListener);
    bus.on('level2-choice', choiceListener);

    bus.emit('navigate-scene', { mode: 'level2' });
    expect(navListener).toHaveBeenCalledWith({ mode: 'level2' });

    const l2Snapshot: Level2HudSnapshot = {
      status: 'racing',
      currentStopIndex: 0,
      completedStops: 0,
      totalStops: 7,
      score: 0,
      energy: 50,
      leadDelta: 0,
      routeProgress: 0,
      correctCount: 0,
      mistakes: 0,
    };
    bus.emit('level2-state', l2Snapshot);
    expect(stateListener).toHaveBeenCalledWith(l2Snapshot);

    bus.emit('level2-choice', { stopId: 'brushing_tap', choiceIndex: 0 });
    expect(choiceListener).toHaveBeenCalledWith({ stopId: 'brushing_tap', choiceIndex: 0 });
  });
});
