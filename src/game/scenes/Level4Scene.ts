import Phaser from 'phaser';
import { EventBus, type Level4HudSnapshot } from '../EventBus';
import {
  LEVEL4_TEXTURE_KEYS,
  toLevel4SvgDataUri,
  type Level4TextureKey,
} from '../assets/level4SvgTextures';
import { sharedSoundManager } from '../audio/SoundManager';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import {
  getLevel4Item,
  getLevel4ItemsForRoom,
  type Level4BinId,
  type Level4ItemId,
  type Level4RoomId,
} from '../systems/level4Data';
import {
  LEVEL4_TOTAL_ITEMS,
  LEVEL4_TOTAL_ROOMS,
  createLevel4State,
  isLevel4TimerUrgent,
  pauseLevel4,
  requestLevel4Help,
  resumeLevel4,
  selectLevel4Item,
  submitLevel4Sort,
  tickLevel4Timer,
  type Level4State,
} from '../systems/level4Engine';
import type { PlayfieldCameraLayout } from '../systems/viewportLayout';
import { attachViewportSync } from './viewportSync';

const UNNI_X = 195;
const UNNI_Y = 345;
const ITEM_HIT_SIZE = 108;

const ROOM_TEXTURE_MAP: Readonly<Record<Level4RoomId, Level4TextureKey>> = {
  kitchen: 'l4_room_kitchen',
  bedroom: 'l4_room_bedroom',
  bathroom: 'l4_room_bathroom',
};

const ROOM_ITEM_SLOTS: readonly { x: number; y: number }[] = [
  { x: 470, y: 315 },
  { x: 705, y: 342 },
  { x: 940, y: 315 },
];

const SPARKLE_POSITIONS: readonly { x: number; y: number }[] = [
  { x: 350, y: 185 },
  { x: 640, y: 175 },
  { x: 980, y: 195 },
];

interface RoomItemVisual {
  readonly itemId: Level4ItemId;
  readonly homeX: number;
  readonly homeY: number;
  readonly container: Phaser.GameObjects.Container;
  readonly ring: Phaser.GameObjects.Arc;
  readonly sprite: Phaser.GameObjects.Image;
}

function isReducedMotionPreferred(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export class Level4Scene extends Phaser.Scene {
  static readonly KEY = 'Level4Scene';

  private state: Level4State | null = null;
  private completeEmitted = false;
  private isMounted = false;

  // Room layers & props
  private roomBg: Phaser.GameObjects.Image | null = null;
  private clutterOverlay: Phaser.GameObjects.Image | null = null;
  private sparkleSprites: Phaser.GameObjects.Image[] = [];
  private unniSprite: Phaser.GameObjects.Image | null = null;
  private heroCrestSprite: Phaser.GameObjects.Image | null = null;

  // Room items
  private readonly roomItems = new Map<Level4ItemId, RoomItemVisual>();

  // Timers & cleanup
  private countdownTimer: Phaser.Time.TimerEvent | null = null;
  private unniPoseTimer: Phaser.Time.TimerEvent | null = null;
  private detachViewportSync: (() => void) | null = null;
  private removeWindowUnlockListener: (() => void) | null = null;
  private unsubscribes: Array<() => void> = [];

  constructor() {
    super(Level4Scene.KEY);
  }

  preload(): void {
    for (const key of LEVEL4_TEXTURE_KEYS) {
      if (!this.textures.exists(key)) {
        this.load.image(key, toLevel4SvgDataUri(key));
      }
    }
  }

  create(): void {
    this.isMounted = true;
    this.ensureFallbackTextures();
    this.createHouseVisuals();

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

    EventBus.emit('scene-ready', { sceneKey: Level4Scene.KEY });
  }

  private ensureFallbackTextures(): void {
    for (const key of LEVEL4_TEXTURE_KEYS) {
      if (this.textures.exists(key)) continue;
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0x2e8b57, 1);
      g.fillRoundedRect(0, 0, 112, 112, 16);
      g.generateTexture(key, 112, 112);
      g.destroy();
    }
  }

  private createHouseVisuals(): void {
    this.roomBg = this.add
      .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'l4_room_kitchen')
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
      .setDepth(0);

    this.clutterOverlay = this.add
      .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'l4_room_clutter')
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
      .setDepth(2)
      .setAlpha(0.95);

    this.sparkleSprites = SPARKLE_POSITIONS.map((pos) =>
      this.add
        .image(pos.x, pos.y, 'l4_clean_sparkle')
        .setDepth(5)
        .setScale(0.75)
        .setAlpha(0),
    );

    const unniKey = this.textures.exists('unni_idle') ? 'unni_idle' : 'l4_superhero_crest';
    this.unniSprite = this.add.image(UNNI_X, UNNI_Y, unniKey).setDepth(10);
    this.fitUnniScale();

    this.heroCrestSprite = this.add
      .image(UNNI_X + 74, UNNI_Y - 88, 'l4_superhero_crest')
      .setDepth(15)
      .setScale(0.78)
      .setVisible(false);
  }

  private fitUnniScale(): void {
    if (!this.unniSprite) return;
    const maxDim = Math.max(this.unniSprite.width, this.unniSprite.height, 1);
    const targetHeight = 200;
    this.unniSprite.setScale(targetHeight / maxDim);
  }

  private applyViewportLayout(layout: PlayfieldCameraLayout): void {
    const { viewWidth, viewHeight, centerX, centerY } = layout;
    if (this.roomBg) {
      this.roomBg.setPosition(centerX, centerY);
      this.roomBg.setDisplaySize(viewWidth, viewHeight);
    }
    if (this.clutterOverlay) {
      this.clutterOverlay.setPosition(centerX, centerY);
      this.clutterOverlay.setDisplaySize(viewWidth, viewHeight);
    }
  }

  private bindBusEvents(): void {
    this.unsubscribes.push(
      EventBus.on('navigate-scene', ({ mode }) => {
        if (!this.isMounted) return;
        if (mode === 'menu' || mode === 'level1') {
          this.stopCountdown();
          this.cancelUnniPoseTimer();
          this.scene.start('Level1Scene');
          return;
        }
        if (mode === 'level2') {
          this.stopCountdown();
          this.cancelUnniPoseTimer();
          this.scene.start('Level2Scene');
          return;
        }
        if (mode === 'level3') {
          this.stopCountdown();
          this.cancelUnniPoseTimer();
          this.scene.start('Level3Scene');
          return;
        }
        if (mode === 'level5') {
          this.stopCountdown();
          this.cancelUnniPoseTimer();
          this.scene.start('Level5Scene');
        }
      }),
      EventBus.on('audio-mute-set', ({ muted }) => {
        if (!this.isMounted) return;
        sharedSoundManager.setMuted(muted);
      }),
      EventBus.on('level4-start', ({ durationSec }) => {
        if (!this.isMounted) return;
        this.startMission(durationSec);
      }),
      EventBus.on('level4-pause', ({ paused }) => {
        if (!this.isMounted) return;
        this.handlePauseToggle(paused);
      }),
      EventBus.on('level4-select-item', ({ itemId }) => {
        if (!this.isMounted || !this.state) return;
        this.state = selectLevel4Item(this.state, itemId);
        this.updateItemSelectionRings();
        this.emitHudState();
      }),
      EventBus.on('level4-sort-item', ({ itemId, binId }) => {
        if (!this.isMounted) return;
        this.handleItemSort(itemId, binId);
      }),
      EventBus.on('level4-help', ({ itemId }) => {
        if (!this.isMounted) return;
        this.handleHelpRequest(itemId);
      }),
    );
  }

  private startMission(durationSec?: number): void {
    this.tweens.resumeAll();
    this.stopCountdown();
    this.cancelUnniPoseTimer();
    this.clearRoomItems();
    this.completeEmitted = false;

    this.state = createLevel4State(durationSec);
    this.heroCrestSprite?.setVisible(false);

    this.applyRoomVisuals(this.state.currentRoomId, 0);
    this.spawnRoomItems(this.state.currentRoomId);
    this.setUnniIdlePose();
    this.startCountdown();
    this.emitHudState();
  }

  private startCountdown(): void {
    this.stopCountdown();
    this.countdownTimer = this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        if (!this.state || this.state.status !== 'playing') return;
        this.state = tickLevel4Timer(this.state, 1);
        if (isLevel4TimerUrgent(this.state)) {
          sharedSoundManager.play('tick');
        }
        this.emitHudState();
        if (this.state.status === 'lost') {
          this.handleTimeoutLoss();
        }
      },
    });
  }

  private stopCountdown(): void {
    if (this.countdownTimer) {
      this.countdownTimer.remove(false);
      this.countdownTimer = null;
    }
  }

  private applyRoomVisuals(roomId: Level4RoomId, roomCleanRatio: number): void {
    const texKey = ROOM_TEXTURE_MAP[roomId];
    if (this.roomBg && this.textures.exists(texKey)) {
      this.roomBg.setTexture(texKey);
    }

    const clampedClean = Math.max(0, Math.min(1, roomCleanRatio));
    const targetClutterAlpha = Math.max(0, 0.95 * (1 - clampedClean));

    if (this.clutterOverlay) {
      this.tweens.killTweensOf(this.clutterOverlay);
      if (isReducedMotionPreferred()) {
        this.clutterOverlay.setAlpha(targetClutterAlpha);
      } else {
        this.tweens.add({
          targets: this.clutterOverlay,
          alpha: targetClutterAlpha,
          duration: 320,
          ease: 'Sine.easeOut',
        });
      }
    }

    this.sparkleSprites.forEach((sparkle, idx) => {
      const threshold = (idx + 1) / this.sparkleSprites.length;
      const shouldShow = clampedClean >= threshold - 0.05;
      const targetAlpha = shouldShow ? 0.92 : 0;
      this.tweens.killTweensOf(sparkle);
      if (isReducedMotionPreferred()) {
        sparkle.setAlpha(targetAlpha).setScale(0.75);
      } else {
        this.tweens.add({
          targets: sparkle,
          alpha: targetAlpha,
          scale: shouldShow ? 0.84 : 0.55,
          duration: 300,
          ease: 'Back.easeOut',
        });
      }
    });
  }

  private spawnRoomItems(roomId: Level4RoomId): void {
    this.clearRoomItems();
    const roomItems = getLevel4ItemsForRoom(roomId);

    roomItems.forEach((itemDef, slotIndex) => {
      const slot = ROOM_ITEM_SLOTS[slotIndex] ?? { x: 470 + slotIndex * 230, y: 320 };
      const container = this.add.container(slot.x, slot.y).setDepth(12);

      const ring = this.add
        .circle(0, 0, 56, 0xffd54f, 0.28)
        .setStrokeStyle(4, 0xffd54f, 1)
        .setVisible(false);

      const sprite = this.add.image(0, 0, itemDef.textureKey).setScale(0.92);
      container.add([ring, sprite]);

      container.setSize(ITEM_HIT_SIZE, ITEM_HIT_SIZE);
      container.setInteractive({
        hitArea: new Phaser.Geom.Rectangle(0, 0, ITEM_HIT_SIZE, ITEM_HIT_SIZE),
        hitAreaCallback: Phaser.Geom.Rectangle.Contains,
        useHandCursor: true,
      });

      container.on('pointerdown', () => {
        if (!this.state || this.state.status !== 'playing') return;
        sharedSoundManager.play('click');
        this.state = selectLevel4Item(this.state, itemDef.id);
        this.updateItemSelectionRings();
        this.emitHudState();
      });

      this.roomItems.set(itemDef.id, {
        itemId: itemDef.id,
        homeX: slot.x,
        homeY: slot.y,
        container,
        ring,
        sprite,
      });
    });

    this.updateItemSelectionRings();
  }

  private updateItemSelectionRings(): void {
    const selected = this.state?.selectedItemId ?? null;
    for (const entry of this.roomItems.values()) {
      entry.ring.setVisible(entry.itemId === selected);
    }
  }

  private handleHelpRequest(itemId?: Level4ItemId): void {
    if (!this.state) return;
    const res = requestLevel4Help(this.state, itemId);
    if (res.outcome === 'ignored' || !res.itemId || !res.messageKey) {
      return;
    }

    this.state = res.state;
    sharedSoundManager.play('click');
    this.updateItemSelectionRings();
    this.playUnniReaction('thinking');

    EventBus.emit('level4-feedback', {
      kind: 'help',
      itemId: res.itemId,
      messageKey: res.messageKey,
      pointsDelta: 0,
    });
    this.emitHudState();
  }

  private handleItemSort(itemId: Level4ItemId, binId: Level4BinId): void {
    if (!this.state) return;
    const result = submitLevel4Sort(this.state, itemId, binId);
    if (result.outcome === 'ignored' || !result.messageKey) {
      return;
    }

    this.state = result.state;
    const itemVisual = this.roomItems.get(itemId);

    EventBus.emit('level4-feedback', {
      kind: result.outcome,
      itemId,
      messageKey: result.messageKey,
      pointsDelta: result.pointsDelta,
      ...(result.wrongBinId ? { wrongBinId: result.wrongBinId } : {}),
      ...(result.roomCleared ? { roomCleared: true } : {}),
      ...(result.clearedRoomId ? { clearedRoomId: result.clearedRoomId } : {}),
    });

    if (result.outcome === 'wrong') {
      sharedSoundManager.play('wrong');
      if (itemVisual) {
        this.wobbleItem(itemVisual);
      }
      this.playUnniReaction('oops');
      this.updateItemSelectionRings();
      this.emitHudState();
      return;
    }

    // Correct sort
    if (itemVisual) {
      this.animateItemCleaned(itemVisual);
    }

    if (result.levelWon) {
      sharedSoundManager.play('win');
      this.stopCountdown();
      this.applyRoomVisuals(this.state.currentRoomId, 1);
      this.playSuperHeroCelebration();
      this.emitHudState();
      this.emitLevelComplete();
      return;
    }

    if (result.roomCleared) {
      sharedSoundManager.play('boost');
      this.spawnStarBurst(GAME_WIDTH / 2, 260, 14);
      this.applyRoomVisuals(this.state.currentRoomId, 0);
      this.spawnRoomItems(this.state.currentRoomId);
      this.playUnniReaction('happy');
    } else {
      sharedSoundManager.play('correct');
      this.applyRoomVisuals(this.state.currentRoomId, this.state.roomCleanRatio);
      this.playUnniReaction('happy');
      this.updateItemSelectionRings();
    }

    this.emitHudState();
  }

  private handleTimeoutLoss(): void {
    this.stopCountdown();
    sharedSoundManager.play('lose');
    this.playUnniReaction('oops');
    this.emitLevelComplete();
  }

  private animateItemCleaned(itemVisual: RoomItemVisual): void {
    this.roomItems.delete(itemVisual.itemId);
    itemVisual.container.disableInteractive();
    this.tweens.killTweensOf(itemVisual.container);

    this.spawnStarBurst(itemVisual.homeX, itemVisual.homeY, 10);

    if (isReducedMotionPreferred()) {
      itemVisual.container.destroy();
      return;
    }

    this.tweens.add({
      targets: itemVisual.container,
      y: itemVisual.homeY - 46,
      scale: 0.2,
      alpha: 0,
      duration: 240,
      ease: 'Quad.easeIn',
      onComplete: () => {
        itemVisual.container.destroy();
      },
    });
  }

  private wobbleItem(itemVisual: RoomItemVisual): void {
    if (isReducedMotionPreferred()) return;
    this.tweens.killTweensOf(itemVisual.container);
    itemVisual.container.setX(itemVisual.homeX);
    this.tweens.add({
      targets: itemVisual.container,
      x: itemVisual.homeX + 9,
      duration: 60,
      yoyo: true,
      repeat: 2,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        itemVisual.container.setX(itemVisual.homeX);
      },
    });
  }

  private setUnniIdlePose(): void {
    this.cancelUnniPoseTimer();
    if (!this.unniSprite) return;
    this.tweens.killTweensOf(this.unniSprite);
    if (this.textures.exists('unni_idle')) {
      this.unniSprite.setTexture('unni_idle');
    }
    this.unniSprite.setPosition(UNNI_X, UNNI_Y).setAngle(0);
    this.fitUnniScale();

    if (isReducedMotionPreferred()) return;

    const baseScaleX = this.unniSprite.scaleX;
    const baseScaleY = this.unniSprite.scaleY;
    this.tweens.add({
      targets: this.unniSprite,
      scaleX: baseScaleX * 0.98,
      scaleY: baseScaleY * 1.03,
      duration: 1400,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });
  }

  private playUnniReaction(kind: 'happy' | 'thinking' | 'oops'): void {
    if (!this.unniSprite) return;
    this.cancelUnniPoseTimer();
    this.tweens.killTweensOf(this.unniSprite);

    const texKey =
      kind === 'happy'
        ? 'unni_happy'
        : kind === 'thinking'
          ? 'unni_thinking'
          : 'unni_oops';
    if (this.textures.exists(texKey)) {
      this.unniSprite.setTexture(texKey);
    }
    this.unniSprite.setPosition(UNNI_X, UNNI_Y).setAngle(0);
    this.fitUnniScale();

    if (!isReducedMotionPreferred()) {
      const baseScaleX = this.unniSprite.scaleX;
      const baseScaleY = this.unniSprite.scaleY;
      if (kind === 'happy') {
        this.tweens.add({
          targets: this.unniSprite,
          y: UNNI_Y - 18,
          scaleX: baseScaleX * 1.08,
          scaleY: baseScaleY * 0.94,
          duration: 170,
          yoyo: true,
          ease: 'Quad.easeOut',
        });
      } else if (kind === 'oops') {
        this.tweens.add({
          targets: this.unniSprite,
          x: UNNI_X + 8,
          duration: 65,
          yoyo: true,
          repeat: 2,
          ease: 'Sine.easeInOut',
          onComplete: () => {
            this.unniSprite?.setX(UNNI_X);
          },
        });
      }
    }

    this.unniPoseTimer = this.time.delayedCall(950, () => {
      this.unniPoseTimer = null;
      if (!this.state || this.state.status !== 'playing') return;
      this.setUnniIdlePose();
    });
  }

  private playSuperHeroCelebration(): void {
    this.cancelUnniPoseTimer();
    if (this.unniSprite) {
      this.tweens.killTweensOf(this.unniSprite);
      if (this.textures.exists('unni_happy')) {
        this.unniSprite.setTexture('unni_happy');
      }
      this.unniSprite.setPosition(UNNI_X, UNNI_Y).setAngle(0);
      this.fitUnniScale();
    }

    if (this.heroCrestSprite) {
      this.tweens.killTweensOf(this.heroCrestSprite);
      this.heroCrestSprite.setVisible(true).setAlpha(1).setScale(0.78);
      if (!isReducedMotionPreferred()) {
        this.heroCrestSprite.setScale(0.2);
        this.tweens.add({
          targets: this.heroCrestSprite,
          scale: 0.85,
          duration: 380,
          ease: 'Back.easeOut',
        });
      }
    }

    this.spawnStarBurst(UNNI_X + 40, UNNI_Y - 60, 16);
  }

  private spawnStarBurst(x: number, y: number, count: number): void {
    if (isReducedMotionPreferred() || !this.textures.exists('particle_star')) return;
    const emitter = this.add.particles(x, y, 'particle_star', {
      speed: { min: 70, max: 190 },
      angle: { min: 180, max: 360 },
      scale: { start: 0.82, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: 540,
      quantity: count,
      emitting: false,
    });
    emitter.setDepth(18);
    emitter.explode(count);
    this.time.delayedCall(650, () => {
      if (emitter.scene) {
        emitter.destroy();
      }
    });
  }

  private handlePauseToggle(paused: boolean): void {
    if (!this.state) return;
    const next = paused ? pauseLevel4(this.state) : resumeLevel4(this.state);
    if (next === this.state) return;

    this.state = next;
    if (this.countdownTimer) {
      this.countdownTimer.paused = paused;
    }
    if (paused) {
      this.tweens.pauseAll();
      if (this.unniPoseTimer) {
        this.unniPoseTimer.paused = true;
      }
    } else {
      this.tweens.resumeAll();
      if (this.unniPoseTimer) {
        this.unniPoseTimer.paused = false;
      }
    }
    this.emitHudState();
  }

  private emitLevelComplete(): void {
    if (!this.state || this.completeEmitted) return;
    this.completeEmitted = true;

    EventBus.emit('level4-complete', {
      won: this.state.status === 'won',
      reason: this.state.endReason,
      score: this.state.score,
      stars: this.state.stars,
      timeRemaining: this.state.timeRemaining,
      roomsCleared: this.state.cleanedRooms.length,
      totalRooms: LEVEL4_TOTAL_ROOMS,
      sortedCount: this.state.sortedItems.length,
      totalItems: LEVEL4_TOTAL_ITEMS,
      mistakes: this.state.mistakes,
      superHeroBadge: this.state.superHeroBadge,
    });
  }

  private emitHudState(): void {
    if (!this.state) return;
    const snapshot: Level4HudSnapshot = {
      status: this.state.status,
      endReason: this.state.endReason,
      currentRoomIndex: this.state.currentRoomIndex,
      currentRoomId: this.state.currentRoomId,
      cleanedRooms: this.state.cleanedRooms,
      remainingRoomItems: this.state.remainingRoomItems,
      sortedCount: this.state.sortedItems.length,
      totalItems: LEVEL4_TOTAL_ITEMS,
      selectedItemId: this.state.selectedItemId,
      score: this.state.score,
      mistakes: this.state.mistakes,
      helpUsedCount: this.state.helpUsedCount,
      timeRemaining: this.state.timeRemaining,
      totalDuration: this.state.totalDuration,
      houseCleanRatio: this.state.houseCleanRatio,
      roomCleanRatio: this.state.roomCleanRatio,
    };
    EventBus.emit('level4-state', snapshot);
  }

  private clearRoomItems(): void {
    for (const entry of this.roomItems.values()) {
      this.tweens.killTweensOf(entry.container);
      entry.container.destroy();
    }
    this.roomItems.clear();
  }

  private cancelUnniPoseTimer(): void {
    if (this.unniPoseTimer) {
      this.unniPoseTimer.remove(false);
      this.unniPoseTimer = null;
    }
  }

  private cleanup(): void {
    this.isMounted = false;
    this.tweens.resumeAll();
    this.stopCountdown();
    this.cancelUnniPoseTimer();
    this.clearRoomItems();
    this.detachViewportSync?.();
    this.detachViewportSync = null;
    this.removeWindowUnlockListener?.();
    this.removeWindowUnlockListener = null;
    this.roomBg = null;
    this.clutterOverlay = null;
    this.sparkleSprites = [];
    this.unniSprite = null;
    this.heroCrestSprite = null;
    this.state = null;
    this.completeEmitted = false;
    for (const off of this.unsubscribes) {
      off();
    }
    this.unsubscribes = [];
  }
}

export { getLevel4Item };
