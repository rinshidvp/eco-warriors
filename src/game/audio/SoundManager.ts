export type SfxName =
  | 'pickup'
  | 'correct'
  | 'wrong'
  | 'tick'
  | 'win'
  | 'lose'
  | 'click'
  | 'boost'
  | 'sputter';

export interface AudioParamLike {
  setValueAtTime(value: number, startTime: number): void;
  exponentialRampToValueAtTime(value: number, endTime: number): void;
}

export interface OscillatorNodeLike {
  type: OscillatorType;
  frequency: AudioParamLike;
  connect(destination: unknown): void;
  start(when?: number): void;
  stop(when?: number): void;
}

export interface GainNodeLike {
  gain: AudioParamLike;
  connect(destination: unknown): void;
}

export interface AudioContextLike {
  state: string;
  currentTime: number;
  destination: unknown;
  resume(): Promise<void>;
  createOscillator(): OscillatorNodeLike;
  createGain(): GainNodeLike;
}

export type AudioContextFactory = () => AudioContextLike | null;

function defaultAudioContextFactory(): AudioContextLike | null {
  if (typeof globalThis === 'undefined') {
    return null;
  }
  const win = globalThis as unknown as {
    AudioContext?: new () => AudioContextLike;
    webkitAudioContext?: new () => AudioContextLike;
  };
  const Ctor = win.AudioContext ?? win.webkitAudioContext;
  if (!Ctor) {
    return null;
  }
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

export class SoundManager {
  private readonly factory: AudioContextFactory;
  private ctx: AudioContextLike | null = null;
  private unlocked = false;
  private muted = false;

  constructor(factory: AudioContextFactory = defaultAudioContextFactory) {
    this.factory = factory;
  }

  unlock(): void {
    if (!this.ctx) {
      this.ctx = this.factory();
    }
    if (!this.ctx) {
      return;
    }
    this.unlocked = true;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Ignore browser autoplay rejection gracefully
      });
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  play(sfx: SfxName): void {
    if (this.muted || !this.unlocked || !this.ctx) {
      return;
    }

    try {
      const now = this.ctx.currentTime;
      switch (sfx) {
        case 'pickup':
          this.tone(420, 560, 0.08, 'sine', 0.14, now);
          break;
        case 'click':
          this.tone(520, 440, 0.05, 'triangle', 0.1, now);
          break;
        case 'tick':
          this.tone(760, 680, 0.06, 'sine', 0.08, now);
          break;
        case 'correct':
          this.tone(523.25, 659.25, 0.12, 'triangle', 0.18, now);
          this.tone(659.25, 783.99, 0.16, 'triangle', 0.18, now + 0.09);
          break;
        case 'wrong':
          this.tone(240, 170, 0.2, 'sawtooth', 0.12, now);
          break;
        case 'win':
          this.tone(523.25, 523.25, 0.12, 'triangle', 0.18, now);
          this.tone(659.25, 659.25, 0.12, 'triangle', 0.18, now + 0.11);
          this.tone(783.99, 1046.5, 0.28, 'triangle', 0.2, now + 0.22);
          break;
        case 'lose':
          this.tone(392, 330, 0.16, 'sine', 0.14, now);
          this.tone(330, 246.94, 0.26, 'sine', 0.14, now + 0.15);
          break;
        case 'boost':
          this.tone(440, 740, 0.14, 'triangle', 0.16, now);
          this.tone(660, 1046.5, 0.18, 'sine', 0.16, now + 0.08);
          break;
        case 'sputter':
          this.tone(190, 115, 0.11, 'sawtooth', 0.1, now);
          this.tone(155, 95, 0.14, 'sawtooth', 0.09, now + 0.12);
          break;
      }
    } catch {
      // Never crash gameplay if audio synthesis fails
    }
  }

  private tone(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    startTime: number,
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);

    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
}

export const sharedSoundManager = new SoundManager();
