import Phaser from 'phaser';
import { EventBus, type Level2HudSnapshot } from '../EventBus';
import { LEVEL2_TEXTURE_KEYS, toLevel2SvgDataUri } from '../assets/level2SvgTextures';
import { sharedSoundManager } from '../audio/SoundManager';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { Level2LandmarkId, Level2StopId } from '../systems/level2Data';
import {
  advanceRaceSegment,
  computeRacerVisualPositions,
  createLevel2State,
  pauseLevel2,
  resumeAfterFeedback,
  resumeLevel2,
  submitLevel2Choice,
  type Level2State,
} from '../systems/level2Engine';
import { createSeededRng } from '../systems/rng';
import type { PlayfieldCameraLayout } from '../systems/viewportLayout';
import { attachViewportSync } from './viewportSync';

const ROAD_BASE_SPEED_PX_PER_SEC = 420;
const ROAD_BOOST_MULTIPLIER = 1.38;
const ROAD_SLOW_MULTIPLIER = 0.72;
const CORRECT_FEEDBACK_MS = 1600;
const HUD_THROTTLE_MS = 100;

const RIVAL_Y = 532;
const UNNI_Y = 578;
const LANDMARK_Y = 395;
const FINISH_ARCH_Y = 472;

const UNNI_RUN_ANIM_KEY = 'l2_unni_run';
const RIVAL_SCOOTER_ANIM_KEY = 'l2_rival_scooter';
const SMOKE_PUFF_TEX_KEY = 'l2_smoke_puff';

const LANDMARK_TEXTURE_MAP: Readonly<Record<Level2LandmarkId, string>> = {
  home: 'l2_stop_home',
  bus: 'l2_stop_bus',
  school: 'l2_stop_school',
  swap_shop: 'l2_stop_swap_shop',
};

export class Level2Scene extends Phaser.Scene {
  static readonly KEY = 'Level2Scene';

  private state: Level2State | null = null;
  private completeEmitted = false;
  private roadSpeedFactor = 0;
  private hudEmitAccumulatorMs = 0;
  private landmarkExiting = false;

  // 5-layer Kerala road parallax
  private skyLayer: Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle | null = null;
  private cloudsLayer: Phaser.GameObjects.TileSprite | null = null;
  private hillsLayer: Phaser.GameObjects.TileSprite | null = null;
  private roadsideLayer: Phaser.GameObjects.TileSprite | null = null;
  private roadLayer: Phaser.GameObjects.TileSprite | null = null;

  // Racers & landmarks
  private unniSprite: Phaser.GameObjects.Sprite | null = null;
  private rivalSprite: Phaser.GameObjects.Sprite | null = null;
  private landmarkSprite: Phaser.GameObjects.Image | null = null;
  private finishArchSprite: Phaser.GameObjects.Image | null = null;

  // Timers & cleanup handles
  private feedbackTimer: Phaser.Time.TimerEvent | null = null;
  private detachViewportSync: (() => void) | null = null;
  private removeWindowUnlockListener: (() => void) | null = null;
  private unsubscribes: Array<() => void> = [];
  private isMounted = false;

  constructor() {
    super(Level2Scene.KEY);
  }

  preload(): void {
    for (const key of LEVEL2_TEXTURE_KEYS) {
      if (!this.textures.exists(key)) {
        this.load.image(key, toLevel2SvgDataUri(key));
      }
    }
  }

  create(): void {
    this.isMounted = true;
    this.ensureLevel2FallbackTextures();
    this.registerAnimations();
    this.createParallaxLayers();
    this.createLandmarksAndRacers();

    this.detachViewportSync = attachViewportSync(this, (layout) => {
      this.applyViewportLayout(layout);
    });

    this.bindBusEvents();

    this.input.on('pointerdown', () => {
      sharedSoundManager.unlock();
    });
    if (typeof window !== 'undefined') {
      const unlockOnce = () => {
        sharedSoundManager.unlock();
      };
      window.addEventListener('pointerdown', unlockOnce, { once: true, passive: true });
      this.removeWindowUnlockListener = () => {
        window.removeEventListener('pointerdown', unlockOnce);
      };
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanup();
    });

    EventBus.emit('scene-ready', { sceneKey: Level2Scene.KEY });
  }

  update(_time: number, delta: number): void {
    const dtMs = Math.min(delta, 50);
    const dtSec = dtMs / 1000;

    if (!this.state) {
      if (this.cloudsLayer) {
        this.cloudsLayer.tilePositionX += dtSec * 14;
      }
      return;
    }

    if (this.state.status === 'paused') {
      return;
    }

    // Gentle cloud drift whenever unpaused
    if (this.cloudsLayer) {
      this.cloudsLayer.tilePositionX += dtSec * 18;
    }

    const isMoving =
      this.state.status === 'racing' || this.state.status === 'feedback_correct';
    const targetSpeed = isMoving ? 1 : 0;
    const rampRate = isMoving ? 4.5 : 6.5;
    this.roadSpeedFactor = Phaser.Math.Linear(
      this.roadSpeedFactor,
      targetSpeed,
      Math.min(1, dtSec * rampRate),
    );

    if (this.roadSpeedFactor > 0.01) {
      const paceMultiplier =
        this.state.paceMode === 'boost'
          ? ROAD_BOOST_MULTIPLIER
          : this.state.paceMode === 'slow'
            ? ROAD_SLOW_MULTIPLIER
            : 1;
      const roadPx = ROAD_BASE_SPEED_PX_PER_SEC * paceMultiplier * this.roadSpeedFactor * dtSec;

      if (this.hillsLayer) {
        this.hillsLayer.tilePositionX += roadPx * 0.18;
      }
      if (this.roadsideLayer) {
        this.roadsideLayer.tilePositionX += roadPx * 0.48;
      }
      if (this.roadLayer) {
        this.roadLayer.tilePositionX += roadPx;
      }
      if (
        this.landmarkExiting &&
        this.landmarkSprite?.visible &&
        !this.tweens.isTweening(this.landmarkSprite)
      ) {
        this.landmarkSprite.x -= roadPx * 1.35;
        if (this.landmarkSprite.x <= -240) {
          this.landmarkSprite.setVisible(false);
          this.landmarkExiting = false;
        }
      }
    }

    if (this.state.status === 'racing') {
      const result = advanceRaceSegment(this.state, dtMs);
      this.state = result.state;
      this.updateLandmarkAndFinishPositions();

      if (result.arrivedAtStop) {
        this.onArrivedAtStop();
      } else if (result.crossedFinish) {
        this.onCrossedFinish();
      } else {
        this.hudEmitAccumulatorMs += dtMs;
        if (this.hudEmitAccumulatorMs >= HUD_THROTTLE_MS) {
          this.hudEmitAccumulatorMs = 0;
          this.emitHudState();
        }
      }
    }

    this.updateRacerPositions(dtSec);
  }

  private ensureLevel2FallbackTextures(): void {
    for (const key of LEVEL2_TEXTURE_KEYS) {
      if (this.textures.exists(key)) continue;
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0x4caf50, 1);
      g.fillRoundedRect(0, 0, 120, 120, 14);
      g.generateTexture(key, 120, 120);
      g.destroy();
    }
    if (!this.textures.exists(SMOKE_PUFF_TEX_KEY)) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xb0bec5, 0.9);
      g.fillCircle(14, 14, 11);
      g.fillStyle(0xcfd8dc, 0.85);
      g.fillCircle(11, 11, 6);
      g.generateTexture(SMOKE_PUFF_TEX_KEY, 28, 28);
      g.destroy();
    }
  }

  private registerAnimations(): void {
    if (!this.anims.exists(UNNI_RUN_ANIM_KEY)) {
      this.anims.create({
        key: UNNI_RUN_ANIM_KEY,
        frames: [
          { key: 'l2_unni_run_0' },
          { key: 'l2_unni_run_1' },
          { key: 'l2_unni_run_2' },
          { key: 'l2_unni_run_3' },
          { key: 'l2_unni_run_4' },
          { key: 'l2_unni_run_5' },
        ],
        frameRate: 10,
        repeat: -1,
      });
    }

    if (!this.anims.exists(RIVAL_SCOOTER_ANIM_KEY)) {
      this.anims.create({
        key: RIVAL_SCOOTER_ANIM_KEY,
        frames: [
          { key: 'l2_rival_scooter_0' },
          { key: 'l2_rival_scooter_1' },
          { key: 'l2_rival_scooter_2' },
          { key: 'l2_rival_scooter_3' },
        ],
        frameRate: 12,
        repeat: -1,
      });
    }
  }

  private createParallaxLayers(): void {
    if (this.textures.exists('bg_sky')) {
      this.skyLayer = this.add
        .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'bg_sky')
        .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
        .setDepth(0);
    } else {
      this.skyLayer = this.add
        .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x87d3f8)
        .setDepth(0);
    }

    if (this.textures.exists('bg_clouds')) {
      this.cloudsLayer = this.add
        .tileSprite(GAME_WIDTH / 2, 150, GAME_WIDTH, 260, 'bg_clouds')
        .setDepth(1);
    }

    if (this.textures.exists('l2_bg_hills')) {
      this.hillsLayer = this.add
        .tileSprite(GAME_WIDTH / 2, 310, GAME_WIDTH, 280, 'l2_bg_hills')
        .setDepth(2);
    }

    if (this.textures.exists('l2_bg_roadside')) {
      this.roadsideLayer = this.add
        .tileSprite(GAME_WIDTH / 2, 355, GAME_WIDTH, 260, 'l2_bg_roadside')
        .setDepth(3);
    }

    if (this.textures.exists('l2_road_tile')) {
      this.roadLayer = this.add
        .tileSprite(GAME_WIDTH / 2, 590, GAME_WIDTH, 280, 'l2_road_tile')
        .setDepth(4);
    }
  }

  private createLandmarksAndRacers(): void {
    this.landmarkSprite = this.add
      .image(GAME_WIDTH + 220, LANDMARK_Y, 'l2_stop_home')
      .setDepth(5)
      .setVisible(false);

    this.finishArchSprite = this.add
      .image(GAME_WIDTH + 260, FINISH_ARCH_Y, 'l2_finish_arch')
      .setDepth(6)
      .setVisible(false);

    const { unniX, rivalX } = computeRacerVisualPositions(0, GAME_WIDTH);
    this.rivalSprite = this.add
      .sprite(rivalX, RIVAL_Y, 'l2_rival_scooter_0')
      .setDepth(8)
      .setScale(0.95);

    this.unniSprite = this.add
      .sprite(unniX, UNNI_Y, 'l2_unni_run_0')
      .setDepth(10)
      .setScale(0.86);
  }

  private applyViewportLayout(layout: PlayfieldCameraLayout): void {
    const { viewWidth, viewHeight, centerX, centerY } = layout;

    if (this.skyLayer) {
      this.skyLayer.setPosition(centerX, centerY);
      this.skyLayer.setDisplaySize(viewWidth, viewHeight);
    }
    if (this.cloudsLayer) {
      this.cloudsLayer.setPosition(centerX, 150);
      this.cloudsLayer.setSize(viewWidth, 260);
    }
    if (this.hillsLayer) {
      this.hillsLayer.setPosition(centerX, 310);
      this.hillsLayer.setSize(viewWidth, 280);
    }
    if (this.roadsideLayer) {
      this.roadsideLayer.setPosition(centerX, 355);
      this.roadsideLayer.setSize(viewWidth, 260);
    }
    if (this.roadLayer) {
      const viewBottom = centerY + viewHeight / 2;
      const roadHeight = Math.max(280, Math.ceil(viewBottom - 450) + 12);
      this.roadLayer.setPosition(centerX, 450 + roadHeight / 2);
      this.roadLayer.setSize(viewWidth, roadHeight);
      this.roadLayer.tileScaleY = roadHeight / 280;
    }
  }

  private bindBusEvents(): void {
    this.unsubscribes.push(
      EventBus.on('navigate-scene', ({ mode }) => {
        if (!this.isMounted) return;
        if (mode === 'menu' || mode === 'level1') {
          this.cancelFeedbackTimer();
          this.scene.start('Level1Scene');
          return;
        }
        if (mode === 'level3') {
          this.cancelFeedbackTimer();
          this.scene.start('Level3Scene');
          return;
        }
        if (mode === 'level4') {
          this.cancelFeedbackTimer();
          this.scene.start('Level4Scene');
          return;
        }
        if (mode === 'level5') {
          this.cancelFeedbackTimer();
          this.scene.start('Level5Scene');
        }
      }),
      EventBus.on('audio-mute-set', ({ muted }) => {
        if (!this.isMounted) return;
        sharedSoundManager.setMuted(muted);
      }),
      EventBus.on('level2-start', ({ seed }) => {
        if (!this.isMounted) return;
        this.startRace(seed);
      }),
      EventBus.on('level2-choice', ({ stopId, choiceIndex }) => {
        if (!this.isMounted) return;
        this.handleChoice(stopId, choiceIndex);
      }),
      EventBus.on('level2-continue', () => {
        if (!this.isMounted) return;
        this.handleContinueAfterWrong();
      }),
      EventBus.on('level2-pause', ({ paused }) => {
        if (!this.isMounted) return;
        this.handlePauseToggle(paused);
      }),
    );
  }

  private startRace(seed?: number): void {
    this.anims.resumeAll();
    this.tweens.resumeAll();
    this.cancelFeedbackTimer();
    this.completeEmitted = false;
    this.roadSpeedFactor = 0.25;
    this.hudEmitAccumulatorMs = 0;
    this.landmarkExiting = false;

    const rng = seed !== undefined ? createSeededRng(seed) : Math.random;
    this.state = createLevel2State(rng);

    const { unniX, rivalX } = computeRacerVisualPositions(0, GAME_WIDTH);
    if (this.unniSprite) {
      this.tweens.killTweensOf(this.unniSprite);
      this.unniSprite.setPosition(unniX, UNNI_Y).setScale(0.86).setAngle(0);
    }
    if (this.rivalSprite) {
      this.tweens.killTweensOf(this.rivalSprite);
      this.rivalSprite.setPosition(rivalX, RIVAL_Y).setScale(0.95).setAngle(0);
    }

    if (this.landmarkSprite) {
      this.tweens.killTweensOf(this.landmarkSprite);
      this.landmarkSprite.setVisible(false);
    }
    this.finishArchSprite?.setVisible(false);

    this.playRunningAnims('cruise');
    this.emitHudState();
  }

  private playRunningAnims(paceMode: 'cruise' | 'boost' | 'slow'): void {
    if (this.unniSprite) {
      const fps = paceMode === 'boost' ? 16 : paceMode === 'slow' ? 6 : 10;
      this.unniSprite.setScale(0.86);
      this.unniSprite.play({ key: UNNI_RUN_ANIM_KEY, frameRate: fps, repeat: -1 }, true);
    }
    if (this.rivalSprite) {
      const fps = paceMode === 'slow' ? 16 : 12;
      this.rivalSprite.play({ key: RIVAL_SCOOTER_ANIM_KEY, frameRate: fps, repeat: -1 }, true);
    }
  }

  private haltRacersAtStop(): void {
    if (this.unniSprite) {
      this.unniSprite.stop();
      if (this.textures.exists('unni_idle')) {
        this.unniSprite.setTexture('unni_idle').setScale(0.56);
      }
    }
    if (this.rivalSprite) {
      this.rivalSprite.stop();
    }
  }

  private onArrivedAtStop(): void {
    this.haltRacersAtStop();
    sharedSoundManager.play('click');
    this.emitHudState();
  }

  private handleChoice(stopId: Level2StopId, choiceIndex: 0 | 1): void {
    if (!this.state) return;
    const result = submitLevel2Choice(this.state, stopId, choiceIndex);
    if (result.outcome === 'ignored' || !result.tipKey) {
      return;
    }

    this.state = result.state;
    this.emitHudState();

    EventBus.emit('level2-feedback', {
      kind: result.outcome,
      stopId,
      tipKey: result.tipKey,
      pointsDelta: result.pointsDelta,
      energyDelta: result.energyDelta,
    });

    if (result.outcome === 'correct') {
      sharedSoundManager.play('boost');
      if (this.landmarkSprite?.visible) {
        this.landmarkExiting = true;
      }
      this.playBoostReaction();
      this.cancelFeedbackTimer();
      this.feedbackTimer = this.time.delayedCall(CORRECT_FEEDBACK_MS, () => {
        this.feedbackTimer = null;
        if (!this.state || this.state.status !== 'feedback_correct') return;
        this.state = resumeAfterFeedback(this.state);
        this.playRunningAnims(this.state.paceMode);
        this.emitHudState();
      });
    } else {
      sharedSoundManager.play('sputter');
      this.playWrongReaction();
    }
  }

  private handleContinueAfterWrong(): void {
    if (!this.state || this.state.status !== 'feedback_wrong') return;
    if (this.landmarkSprite?.visible) {
      this.landmarkExiting = true;
      this.tweens.killTweensOf(this.landmarkSprite);
      this.tweens.add({
        targets: this.landmarkSprite,
        x: -240,
        duration: 420,
        ease: 'Quad.easeIn',
        onComplete: () => {
          this.landmarkSprite?.setVisible(false);
          this.landmarkExiting = false;
        },
      });
    }
    this.state = resumeAfterFeedback(this.state);
    this.playRunningAnims(this.state.paceMode);
    this.emitHudState();
  }

  private handlePauseToggle(paused: boolean): void {
    if (!this.state) return;
    const next = paused ? pauseLevel2(this.state) : resumeLevel2(this.state);
    if (next === this.state) return;

    this.state = next;
    if (paused) {
      this.anims.pauseAll();
      this.tweens.pauseAll();
      if (this.feedbackTimer) {
        this.feedbackTimer.paused = true;
      }
    } else {
      this.anims.resumeAll();
      this.tweens.resumeAll();
      if (this.feedbackTimer) {
        this.feedbackTimer.paused = false;
      }
    }
    this.emitHudState();
  }

  private onCrossedFinish(): void {
    if (!this.state || this.completeEmitted) return;
    this.completeEmitted = true;
    this.cancelFeedbackTimer();

    const won = this.state.status === 'won';
    sharedSoundManager.play(won ? 'win' : 'lose');

    if (this.unniSprite) {
      this.unniSprite.stop();
      const poseKey = won ? 'unni_happy' : 'unni_oops';
      if (this.textures.exists(poseKey)) {
        this.unniSprite.setTexture(poseKey).setScale(0.58);
      }
    }
    if (this.rivalSprite) {
      this.rivalSprite.stop();
    }

    if (won) {
      this.spawnStarBurst(GAME_WIDTH * 0.56, 360, 18);
    }

    this.emitHudState();
    EventBus.emit('level2-complete', {
      won,
      score: this.state.score,
      stars: this.state.stars,
      correctCount: this.state.correctCount,
      totalStops: this.state.totalStops,
      mistakes: this.state.mistakes,
      finalEnergy: this.state.energy,
    });
  }

  private playBoostReaction(): void {
    if (!this.unniSprite) return;
    this.playRunningAnims('boost');
    this.tweens.killTweensOf(this.unniSprite);
    this.unniSprite.setAngle(0);
    this.tweens.add({
      targets: this.unniSprite,
      y: UNNI_Y - 16,
      duration: 160,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.unniSprite?.setY(UNNI_Y);
      },
    });
    this.spawnStarBurst(this.unniSprite.x - 24, UNNI_Y - 10, 10);
    this.spawnBoostSpeedLines(this.unniSprite.x - 36, UNNI_Y - 24);
  }

  private playWrongReaction(): void {
    if (!this.unniSprite) return;
    this.unniSprite.stop();
    if (this.textures.exists('unni_oops')) {
      this.unniSprite.setTexture('unni_oops').setScale(0.56);
    }
    this.tweens.killTweensOf(this.unniSprite);
    this.unniSprite.setAngle(-6);
    this.tweens.add({
      targets: this.unniSprite,
      angle: 6,
      duration: 75,
      yoyo: true,
      repeat: 2,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.unniSprite?.setAngle(0);
      },
    });
    if (this.rivalSprite) {
      this.spawnSmokePuff(this.rivalSprite.x - 58, RIVAL_Y + 26, 7);
    }
  }

  private spawnBoostSpeedLines(x: number, y: number): void {
    const offsets = [-32, -8, 16, 36];
    offsets.forEach((dy, idx) => {
      const streak = this.add
        .rectangle(x - idx * 18, y + dy, 68 + idx * 14, 5, 0xffffff, 0.78)
        .setDepth(14);
      this.tweens.add({
        targets: streak,
        x: streak.x - 210,
        alpha: 0,
        duration: 280 + idx * 40,
        ease: 'Quad.easeOut',
        onComplete: () => {
          streak.destroy();
        },
      });
    });
  }

  private spawnSmokePuff(x: number, y: number, count: number): void {
    if (!this.textures.exists(SMOKE_PUFF_TEX_KEY)) return;
    const emitter = this.add.particles(x, y, SMOKE_PUFF_TEX_KEY, {
      speed: { min: 45, max: 135 },
      angle: { min: 150, max: 225 },
      scale: { start: 0.55, end: 1.35 },
      alpha: { start: 0.85, end: 0 },
      lifespan: 680,
      quantity: count,
      emitting: false,
    });
    emitter.setDepth(15);
    emitter.explode(count);
    this.time.delayedCall(780, () => {
      if (emitter.scene) {
        emitter.destroy();
      }
    });
  }

  private spawnStarBurst(x: number, y: number, count: number): void {
    if (!this.textures.exists('particle_star')) return;
    const emitter = this.add.particles(x, y, 'particle_star', {
      speed: { min: 90, max: 240 },
      angle: { min: 180, max: 360 },
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: 620,
      quantity: count,
      emitting: false,
    });
    emitter.setDepth(15);
    emitter.explode(count);
    this.time.delayedCall(750, () => {
      if (emitter.scene) {
        emitter.destroy();
      }
    });
  }

  private updateLandmarkAndFinishPositions(): void {
    if (!this.state) return;

    const p = this.state.segmentProgress;
    if (this.landmarkExiting) {
      if (p <= 0.22) {
        return;
      }
      if (this.landmarkSprite) {
        this.tweens.killTweensOf(this.landmarkSprite);
        this.landmarkSprite.setVisible(false);
      }
      this.landmarkExiting = false;
    }

    if (this.state.completedStops < this.state.totalStops) {
      const nextStop = this.state.shuffledStops[this.state.currentStopIndex];
      if (nextStop && this.landmarkSprite) {
        const texKey = LANDMARK_TEXTURE_MAP[nextStop.landmark];
        if (this.landmarkSprite.texture.key !== texKey && this.textures.exists(texKey)) {
          this.landmarkSprite.setTexture(texKey);
        }
        const x = Phaser.Math.Linear(GAME_WIDTH + 220, GAME_WIDTH * 0.72, p);
        this.landmarkSprite.setPosition(x, LANDMARK_Y).setVisible(p > 0.15);
      }
      this.finishArchSprite?.setVisible(false);
    } else if (this.finishArchSprite) {
      this.landmarkSprite?.setVisible(false);
      const x = Phaser.Math.Linear(GAME_WIDTH + 260, GAME_WIDTH * 0.66, p);
      this.finishArchSprite.setPosition(x, FINISH_ARCH_Y).setVisible(p > 0.1);
    }
  }

  private updateRacerPositions(dtSec: number): void {
    if (!this.state || !this.unniSprite || !this.rivalSprite) return;
    const target = computeRacerVisualPositions(this.state.leadDelta, GAME_WIDTH);
    const lerpT = Math.min(1, dtSec * 5);
    this.unniSprite.x = Phaser.Math.Linear(this.unniSprite.x, target.unniX, lerpT);
    this.rivalSprite.x = Phaser.Math.Linear(this.rivalSprite.x, target.rivalX, lerpT);
  }

  private emitHudState(): void {
    if (!this.state) return;
    const snapshot: Level2HudSnapshot = {
      status: this.state.status,
      currentStopIndex: this.state.currentStopIndex,
      completedStops: this.state.completedStops,
      totalStops: this.state.totalStops,
      score: this.state.score,
      energy: this.state.energy,
      leadDelta: this.state.leadDelta,
      routeProgress: this.state.routeProgress,
      correctCount: this.state.correctCount,
      mistakes: this.state.mistakes,
      ...(this.state.activeStop
        ? {
            activeStop: {
              stopId: this.state.activeStop.stopId,
              stopIndex: this.state.activeStop.stopIndex,
              landmark: this.state.activeStop.landmark,
              choices: [
                this.state.activeStop.choices[0],
                this.state.activeStop.choices[1],
              ],
            },
          }
        : {}),
    };
    EventBus.emit('level2-state', snapshot);
  }

  private cancelFeedbackTimer(): void {
    if (this.feedbackTimer) {
      this.feedbackTimer.remove(false);
      this.feedbackTimer = null;
    }
  }

  private cleanup(): void {
    this.isMounted = false;
    this.anims.resumeAll();
    this.tweens.resumeAll();
    this.cancelFeedbackTimer();
    this.detachViewportSync?.();
    this.detachViewportSync = null;
    this.removeWindowUnlockListener?.();
    this.removeWindowUnlockListener = null;
    this.skyLayer = null;
    this.cloudsLayer = null;
    this.hillsLayer = null;
    this.roadsideLayer = null;
    this.roadLayer = null;
    this.unniSprite = null;
    this.rivalSprite = null;
    this.landmarkSprite = null;
    this.finishArchSprite = null;
    this.state = null;
    this.completeEmitted = false;
    this.landmarkExiting = false;
    for (const off of this.unsubscribes) {
      off();
    }
    this.unsubscribes = [];
  }
}
