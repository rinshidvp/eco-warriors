import { describe, expect, it, vi } from 'vitest';
import { TypedEventBus, type Level1HudSnapshot } from '../EventBus';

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
});
