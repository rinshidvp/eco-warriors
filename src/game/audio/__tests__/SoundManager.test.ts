import { describe, expect, it, vi } from 'vitest';
import { SoundManager, sharedSoundManager, type AudioContextLike } from '../SoundManager';

function createMockAudioContext() {
  const start = vi.fn();
  const stop = vi.fn();
  const connectOsc = vi.fn();
  const connectGain = vi.fn();
  const setValueAtTime = vi.fn();
  const exponentialRampToValueAtTime = vi.fn();
  const resume = vi.fn().mockResolvedValue(undefined);

  const ctx: AudioContextLike = {
    state: 'running',
    currentTime: 0,
    destination: {},
    resume,
    createOscillator: vi.fn(() => ({
      type: 'sine' as OscillatorType,
      frequency: {
        setValueAtTime,
        exponentialRampToValueAtTime,
      },
      connect: connectOsc,
      start,
      stop,
    })),
    createGain: vi.fn(() => ({
      gain: {
        setValueAtTime,
        exponentialRampToValueAtTime,
      },
      connect: connectGain,
    })),
  };

  return { ctx, start, stop, resume };
}

describe('SoundManager', () => {
  it('safely no-ops when AudioContext is absent', () => {
    const manager = new SoundManager(() => null);
    expect(() => manager.unlock()).not.toThrow();
    expect(() => manager.play('correct')).not.toThrow();
    expect(manager.isMuted()).toBe(false);
  });

  it('does not play before unlock or while muted, and synthesizes tones once unlocked', () => {
    const { ctx, start, resume } = createMockAudioContext();
    ctx.state = 'suspended';
    const factory = vi.fn(() => ctx);

    const manager = new SoundManager(factory);

    // Locked before user gesture -> no-op
    manager.play('correct');
    expect(factory).not.toHaveBeenCalled();

    // Unlock on user gesture
    manager.unlock();
    expect(factory).toHaveBeenCalledTimes(1);
    expect(resume).toHaveBeenCalledTimes(1);

    // Muted -> no-op
    manager.setMuted(true);
    expect(manager.isMuted()).toBe(true);
    manager.play('correct');
    expect(start).not.toHaveBeenCalled();

    // Unmuted + unlocked -> plays synthesized sound
    manager.setMuted(false);
    manager.play('correct');
    expect(start).toHaveBeenCalled();

    // Level 2 boost & sputter SFX synthesize tones
    const callsBefore = start.mock.calls.length;
    manager.play('boost');
    expect(start.mock.calls.length).toBeGreaterThan(callsBefore);
    const callsAfterBoost = start.mock.calls.length;
    manager.play('sputter');
    expect(start.mock.calls.length).toBeGreaterThan(callsAfterBoost);
  });

  it('exports a sharedSoundManager singleton', () => {
    expect(sharedSoundManager).toBeInstanceOf(SoundManager);
  });
});
