import Phaser from 'phaser';
import { EventBus, type Level5HudSnapshot } from '../EventBus';
import {
  LEVEL5_TEXTURE_KEYS,
  toLevel5SvgDataUri,
} from '../assets/level5SvgTextures';
import { sharedSoundManager } from '../audio/SoundManager';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import {
  getLevel5Item,
  getLevel5ItemsForWave,
  type Level5ActionId,
  type Level5ItemId,
  type Level5WaveId,
} from '../systems/level5Data';
import {
  LEVEL5_TOTAL_ITEMS,
  LEVEL5_TOTAL_WAVES,
  createLevel5State,
  pauseLevel5,
  requestLevel5Help,
  resumeLevel5,
  selectLevel5Item,
  submitLevel5Action,
  type Level5State,
} from '../systems/level5Engine';
import type { PlayfieldCameraLayout } from '../systems/viewportLayout';
import { attachViewportSync } from './viewportSync';

const HERO_X = 185;
const HERO_Y = 345;
const MONSTER_X = 1045;
const MONSTER_Y = 315;
const ITEM_HIT_SIZE = 108;

const WAVE_ITEM_SLOTS: readonly { x: number; y: number }[] = [
  { x: 435, y: 315 },
  { x: 625, y: 342 },
  { x: 815, y: 315 },
];

const SPARKLE_POSITIONS: readonly { x: number; y: number }[] = [
  { x: 340, y: 185 },
  { x: 640, y: 170 },
  { x: 960, y: 195 },
  { x: 1055, y: 315 },
];

interface WaveItemVisual {
  readonly itemId: Level5ItemId;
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

function monsterScaleForStrength(strength: number): number {
  if (strength <= 0) return 0;
  return 0.42 + (Math.min(100, Math.max(0, strength)) / 100) * 0.78;
}

export class Level5Scene extends Phaser.Scene {
  static readonly KEY = 'Level5Scene';

  private state: Level5State | null = null;
  private completeEmitted = false;
  private isMounted = false;

  // Village & characters
  private villageBg: Phaser.GameObjects.Image | null = null;
  private litterOverlay: Phaser.GameObjects.Image | null = null;
  private cleanGlowOverlay: Phaser.GameObjects.Image | null = null;
  private sparkleSprites: Phaser.GameObjects.Image[] = [];
  private heroSprite: Phaser.GameObjects.Image | null = null;
  private monsterSprite: Phaser.GameObjects.Image | null = null;
  private cleanupPulseSprite: Phaser.GameObjects.Image | null = null;

  // Wave item sprites
  private readonly waveItems = new Map<Level5ItemId, WaveItemVisual>();

  // Timers & cleanup
  private reactionTimer: Phaser.Time.TimerEvent | null = null;
  private detachViewportSync: (() => void) | null = null;
  private removeWindowUnlockListener: (() => void) | null = null;
  private unsubscribes: Array<() => void> = [];

  constructor() {
    super(Level5Scene.KEY);
  }

  preload(): void {
    for (const key of LEVEL5_TEXTURE_KEYS) {
      if (!this.textures.exists(key)) {
        this.load.image(key, toLevel5SvgDataUri(key));
      }
    }
  }

  create(): void {
    this.isMounted = true;
    this.ensureFallbackTextures();
    this.createVillageVisuals();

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

    EventBus.emit('scene-ready', { sceneKey: Level5Scene.KEY });
  }

  private ensureFallbackTextures(): void {
    for (const key of LEVEL5_TEXTURE_KEYS) {
      if (this.textures.exists(key)) continue;
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0x2e8b57, 1);
      g.fillRoundedRect(0, 0, 112, 112, 16);
      g.generateTexture(key, 112, 112);
      g.destroy();
    }
  }

  private createVillageVisuals(): void {
    this.villageBg = this.add
      .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'l5_village_bg')
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
      .setDepth(0);

    this.litterOverlay = this.add
      .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'l5_village_litter')
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
      .setDepth(2)
      .setAlpha(0.95);

    this.cleanGlowOverlay = this.add
      .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'l5_village_clean_glow')
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
      .setDepth(3)
      .setAlpha(0);

    this.sparkleSprites = SPARKLE_POSITIONS.map((pos) =>
      this.add
        .image(pos.x, pos.y, 'l5_sparkle')
        .setDepth(6)
        .setScale(0.75)
        .setAlpha(0),
    );

    this.heroSprite = this.add
      .image(HERO_X, HERO_Y, 'l5_hks_hero')
      .setDepth(10)
      .setScale(0.94);

    this.monsterSprite = this.add
      .image(MONSTER_X, MONSTER_Y, 'l5_monster_normal')
      .setDepth(10)
      .setScale(monsterScaleForStrength(72));

    this.cleanupPulseSprite = this.add
      .image(HERO_X + 70, HERO_Y - 12, 'l5_cleanup_pulse')
      .setDepth(16)
      .setScale(0.45)
      .setAlpha(0)
      .setVisible(false);
  }

  private applyViewportLayout(layout: PlayfieldCameraLayout): void {
    const { viewWidth, viewHeight, centerX, centerY } = layout;
    if (this.villageBg) {
      this.villageBg.setPosition(centerX, centerY);
      this.villageBg.setDisplaySize(viewWidth, viewHeight);
    }
    if (this.litterOverlay) {
      this.litterOverlay.setPosition(centerX, centerY);
      this.litterOverlay.setDisplaySize(viewWidth, viewHeight);
    }
    if (this.cleanGlowOverlay) {
      this.cleanGlowOverlay.setPosition(centerX, centerY);
      this.cleanGlowOverlay.setDisplaySize(viewWidth, viewHeight);
    }
  }

  private bindBusEvents(): void {
    this.unsubscribes.push(
      EventBus.on('navigate-scene', ({ mode }) => {
        if (!this.isMounted) return;
        if (mode === 'menu' || mode === 'level1') {
          this.cancelReactionTimer();
          this.scene.start('Level1Scene');
          return;
        }
        if (mode === 'level2') {
          this.cancelReactionTimer();
          this.scene.start('Level2Scene');
          return;
        }
        if (mode === 'level3') {
          this.cancelReactionTimer();
          this.scene.start('Level3Scene');
          return;
        }
        if (mode === 'level4') {
          this.cancelReactionTimer();
          this.scene.start('Level4Scene');
        }
      }),
      EventBus.on('audio-mute-set', ({ muted }) => {
        if (!this.isMounted) return;
        sharedSoundManager.setMuted(muted);
      }),
      EventBus.on('level5-start', () => {
        if (!this.isMounted) return;
        this.startMission();
      }),
      EventBus.on('level5-pause', ({ paused }) => {
        if (!this.isMounted) return;
        this.handlePauseToggle(paused);
      }),
      EventBus.on('level5-select-item', ({ itemId }) => {
        if (!this.isMounted || !this.state) return;
        this.state = selectLevel5Item(this.state, itemId);
        this.updateItemSelectionRings();
        this.emitHudState();
      }),
      EventBus.on('level5-action', ({ itemId, actionId }) => {
        if (!this.isMounted) return;
        this.handleAction(itemId, actionId);
      }),
      EventBus.on('level5-help', ({ itemId }) => {
        if (!this.isMounted) return;
        this.handleHelpRequest(itemId);
      }),
    );
  }

  private startMission(): void {
    this.cancelReactionTimer();
    this.tweens.resumeAll();
    this.completeEmitted = false;
    this.state = createLevel5State();

    this.hideSparkles();
    if (this.cleanupPulseSprite) {
      this.tweens.killTweensOf(this.cleanupPulseSprite);
      this.cleanupPulseSprite.setVisible(false).setAlpha(0);
    }

    this.applyVillageVisuals();
    this.spawnWaveItems(this.state.currentWaveId);
    this.startIdleMotion();
    this.emitHudState();
  }

  private startIdleMotion(): void {
    const reduced = isReducedMotionPreferred();
    if (this.heroSprite) {
      this.tweens.killTweensOf(this.heroSprite);
      this.heroSprite.setPosition(HERO_X, HERO_Y).setScale(0.94).setAngle(0);
      if (!reduced) {
        this.tweens.add({
          targets: this.heroSprite,
          scaleY: 0.97,
          scaleX: 0.92,
          duration: 1400,
          ease: 'Sine.easeInOut',
          yoyo: true,
          repeat: -1,
        });
      }
    }

    if (this.monsterSprite && this.state) {
      this.tweens.killTweensOf(this.monsterSprite);
      const scale = monsterScaleForStrength(this.state.monsterStrength);
      this.monsterSprite
        .setTexture('l5_monster_normal')
        .setPosition(MONSTER_X, MONSTER_Y)
        .setAlpha(scale > 0 ? 1 : 0)
        .setVisible(scale > 0)
        .setScale(scale);
      if (!reduced && scale > 0) {
        this.tweens.add({
          targets: this.monsterSprite,
          y: MONSTER_Y - 10,
          duration: 1200,
          ease: 'Sine.easeInOut',
          yoyo: true,
          repeat: -1,
        });
      }
    }
  }

  private applyVillageVisuals(): void {
    if (!this.state) return;
    const cleanRatio = this.state.villageCleanRatio;
    const targetLitterAlpha = Math.max(0, 0.95 * (1 - cleanRatio));
    const targetGlowAlpha = Math.min(1, cleanRatio);

    if (this.litterOverlay) {
      this.tweens.killTweensOf(this.litterOverlay);
      if (isReducedMotionPreferred()) {
        this.litterOverlay.setAlpha(targetLitterAlpha);
      } else {
        this.tweens.add({
          targets: this.litterOverlay,
          alpha: targetLitterAlpha,
          duration: 320,
          ease: 'Sine.easeOut',
        });
      }
    }

    if (this.cleanGlowOverlay) {
      this.tweens.killTweensOf(this.cleanGlowOverlay);
      if (isReducedMotionPreferred()) {
        this.cleanGlowOverlay.setAlpha(targetGlowAlpha);
      } else {
        this.tweens.add({
          targets: this.cleanGlowOverlay,
          alpha: targetGlowAlpha,
          duration: 320,
          ease: 'Sine.easeOut',
        });
      }
    }
  }

  private clearWaveItems(): void {
    for (const visual of this.waveItems.values()) {
      this.tweens.killTweensOf(visual.container);
      visual.container.destroy(true);
    }
    this.waveItems.clear();
  }

  private spawnWaveItems(waveId: Level5WaveId): void {
    this.clearWaveItems();
    const items = getLevel5ItemsForWave(waveId);

    items.forEach((def, idx) => {
      const slot = WAVE_ITEM_SLOTS[idx] ?? { x: 435 + idx * 190, y: 320 };
      const container = this.add.container(slot.x, slot.y).setDepth(12);
      const ring = this.add
        .circle(0, 0, 56, 0xffd54f, 0.22)
        .setStrokeStyle(4, 0xffb300, 0.95)
        .setVisible(false);
      const sprite = this.add.image(0, 0, def.textureKey).setScale(0.92);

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
        this.state = selectLevel5Item(this.state, def.id);
        this.updateItemSelectionRings();
        this.emitHudState();
      });

      this.waveItems.set(def.id, {
        itemId: def.id,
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
    const selectedId = this.state?.selectedItemId ?? null;
    for (const visual of this.waveItems.values()) {
      const isSelected = visual.itemId === selectedId;
      visual.ring.setVisible(isSelected);
      visual.container.setScale(isSelected ? 1.07 : 1);
    }
  }

  private handleAction(itemId: Level5ItemId, actionId: Level5ActionId): void {
    if (!this.state || this.state.status !== 'playing') return;

    const result = submitLevel5Action(this.state, itemId, actionId);
    if (result.outcome === 'ignored') return;

    this.state = result.state;
    const itemDef = getLevel5Item(itemId);

    if (result.outcome === 'wrong') {
      sharedSoundManager.play(result.levelLost ? 'lose' : 'wrong');
      this.animateMonsterSurge();
      this.shakeWaveItem(itemDef.id);

      if (result.messageKey) {
        EventBus.emit('level5-feedback', {
          kind: 'wrong',
          itemId,
          messageKey: result.messageKey,
          pointsDelta: result.pointsDelta,
          monsterDelta: result.monsterDelta,
          powerDelta: result.powerDelta,
          wrongActionId: result.wrongActionId,
        });
      }

      this.emitHudState();
      if (result.levelLost) {
        this.emitCompleteIfNeeded();
      }
      return;
    }

    // Correct choice!
    sharedSoundManager.play(result.levelWon ? 'win' : result.waveCleared ? 'boost' : 'correct');
    this.removeWaveItemVisual(itemId);
    this.applyVillageVisuals();
    this.animateCleanupPulseAndShrink(result.levelWon);

    if (result.waveCleared) {
      this.flashSparkles(result.levelWon);
      if (!result.levelWon) {
        this.spawnWaveItems(this.state.currentWaveId);
      }
    } else {
      this.updateItemSelectionRings();
    }

    if (result.messageKey) {
      EventBus.emit('level5-feedback', {
        kind: 'correct',
        itemId,
        messageKey: result.messageKey,
        pointsDelta: result.pointsDelta,
        monsterDelta: result.monsterDelta,
        powerDelta: result.powerDelta,
        recoveredFromMistake: result.recoveredFromMistake,
        waveCleared: result.waveCleared,
        clearedWaveId: result.clearedWaveId,
      });
    }

    this.emitHudState();
    if (result.levelWon) {
      this.emitCompleteIfNeeded();
    }
  }

  private handleHelpRequest(itemId?: Level5ItemId): void {
    if (!this.state || this.state.status !== 'playing') return;
    const res = requestLevel5Help(this.state, itemId);
    if (res.outcome !== 'help' || !res.itemId || !res.messageKey) return;

    this.state = res.state;
    sharedSoundManager.play('click');
    this.updateItemSelectionRings();

    EventBus.emit('level5-feedback', {
      kind: 'help',
      itemId: res.itemId,
      messageKey: res.messageKey,
      pointsDelta: 0,
      monsterDelta: 0,
      powerDelta: 0,
    });
    this.emitHudState();
  }

  private handlePauseToggle(paused: boolean): void {
    if (!this.state) return;
    if (paused) {
      this.state = pauseLevel5(this.state);
      this.tweens.pauseAll();
    } else {
      this.state = resumeLevel5(this.state);
      this.tweens.resumeAll();
    }
    this.emitHudState();
  }

  private removeWaveItemVisual(itemId: Level5ItemId): void {
    const visual = this.waveItems.get(itemId);
    if (!visual) return;
    this.waveItems.delete(itemId);
    visual.container.disableInteractive();
    this.tweens.killTweensOf(visual.container);

    if (isReducedMotionPreferred()) {
      visual.container.destroy(true);
      return;
    }

    this.tweens.add({
      targets: visual.container,
      y: visual.homeY - 40,
      scale: 0.2,
      alpha: 0,
      duration: 220,
      ease: 'Back.easeIn',
      onComplete: () => {
        visual.container.destroy(true);
      },
    });
  }

  private shakeWaveItem(itemId: Level5ItemId): void {
    const visual = this.waveItems.get(itemId);
    if (!visual || isReducedMotionPreferred()) return;
    this.tweens.killTweensOf(visual.container);
    visual.container.setPosition(visual.homeX, visual.homeY);
    this.tweens.add({
      targets: visual.container,
      x: visual.homeX + 10,
      duration: 60,
      yoyo: true,
      repeat: 2,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        visual.container.setPosition(visual.homeX, visual.homeY);
      },
    });
  }

  private animateCleanupPulseAndShrink(levelWon: boolean): void {
    if (!this.state) return;
    this.cancelReactionTimer();
    const reduced = isReducedMotionPreferred();
    const nextScale = monsterScaleForStrength(this.state.monsterStrength);

    if (this.heroSprite && !reduced) {
      this.tweens.killTweensOf(this.heroSprite);
      this.heroSprite.setPosition(HERO_X, HERO_Y);
      this.tweens.add({
        targets: this.heroSprite,
        y: HERO_Y - 16,
        scaleX: 1.02,
        scaleY: 0.9,
        duration: 150,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
    }

    if (this.cleanupPulseSprite && !reduced) {
      this.tweens.killTweensOf(this.cleanupPulseSprite);
      this.cleanupPulseSprite
        .setVisible(true)
        .setPosition(HERO_X + 75, HERO_Y - 10)
        .setScale(0.45)
        .setAlpha(0.95);
      this.tweens.add({
        targets: this.cleanupPulseSprite,
        x: MONSTER_X,
        y: MONSTER_Y,
        scale: 1.05,
        alpha: 0,
        duration: 360,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          this.cleanupPulseSprite?.setVisible(false);
        },
      });
    }

    if (this.monsterSprite) {
      this.tweens.killTweensOf(this.monsterSprite);
      this.monsterSprite.setTexture('l5_monster_shrinking');
      if (reduced) {
        if (levelWon || nextScale <= 0) {
          this.monsterSprite.setVisible(false).setAlpha(0).setScale(0);
        } else {
          this.monsterSprite.setVisible(true).setAlpha(1).setScale(nextScale);
        }
      } else if (levelWon || nextScale <= 0) {
        this.tweens.add({
          targets: this.monsterSprite,
          scale: 0,
          alpha: 0,
          angle: 18,
          duration: 380,
          ease: 'Back.easeIn',
          onComplete: () => {
            this.monsterSprite?.setVisible(false).setAngle(0);
          },
        });
      } else {
        this.tweens.add({
          targets: this.monsterSprite,
          scale: nextScale,
          duration: 280,
          ease: 'Back.easeOut',
        });
      }
    }

    if (!levelWon) {
      this.reactionTimer = this.time.delayedCall(650, () => {
        this.reactionTimer = null;
        if (!this.isMounted || !this.state || this.state.status !== 'playing') return;
        this.startIdleMotion();
      });
    }
  }

  private animateMonsterSurge(): void {
    if (!this.state || !this.monsterSprite) return;
    this.cancelReactionTimer();
    const reduced = isReducedMotionPreferred();
    const nextScale = monsterScaleForStrength(this.state.monsterStrength);

    this.tweens.killTweensOf(this.monsterSprite);
    this.monsterSprite.setTexture('l5_monster_surging').setVisible(true).setAlpha(1);

    if (reduced) {
      this.monsterSprite.setScale(nextScale);
    } else {
      this.tweens.add({
        targets: this.monsterSprite,
        scale: nextScale * 1.08,
        duration: 180,
        yoyo: true,
        ease: 'Back.easeOut',
        onComplete: () => {
          this.monsterSprite?.setScale(nextScale);
        },
      });
    }

    if (this.state.status === 'playing') {
      this.reactionTimer = this.time.delayedCall(700, () => {
        this.reactionTimer = null;
        if (!this.isMounted || !this.state || this.state.status !== 'playing') return;
        this.startIdleMotion();
      });
    }
  }

  private hideSparkles(): void {
    for (const sparkle of this.sparkleSprites) {
      this.tweens.killTweensOf(sparkle);
      sparkle.setAlpha(0);
    }
  }

  private flashSparkles(stayVisible: boolean): void {
    const reduced = isReducedMotionPreferred();
    for (const sparkle of this.sparkleSprites) {
      this.tweens.killTweensOf(sparkle);
      if (reduced) {
        sparkle.setAlpha(stayVisible ? 0.95 : 0);
        continue;
      }
      sparkle.setAlpha(0).setScale(0.5);
      this.tweens.add({
        targets: sparkle,
        alpha: 0.95,
        scale: 0.95,
        duration: 280,
        ease: 'Back.easeOut',
        yoyo: !stayVisible,
        hold: stayVisible ? 0 : 280,
      });
    }
  }

  private cancelReactionTimer(): void {
    if (this.reactionTimer) {
      this.reactionTimer.remove(false);
      this.reactionTimer = null;
    }
  }

  private emitHudState(): void {
    if (!this.state) return;
    const snapshot: Level5HudSnapshot = {
      status: this.state.status,
      endReason: this.state.endReason,
      currentWaveIndex: this.state.currentWaveIndex,
      currentWaveId: this.state.currentWaveId,
      clearedWaves: this.state.clearedWaves,
      remainingWaveItems: this.state.remainingWaveItems,
      resolvedCount: this.state.resolvedItems.length,
      totalItems: LEVEL5_TOTAL_ITEMS,
      selectedItemId: this.state.selectedItemId,
      monsterStrength: this.state.monsterStrength,
      cleanupPower: this.state.cleanupPower,
      score: this.state.score,
      mistakes: this.state.mistakes,
      recoveries: this.state.recoveries,
      helpUsedCount: this.state.helpUsedCount,
      villageCleanRatio: this.state.villageCleanRatio,
    };
    EventBus.emit('level5-state', snapshot);
  }

  private emitCompleteIfNeeded(): void {
    if (!this.state || this.completeEmitted) return;
    if (this.state.status !== 'won' && this.state.status !== 'lost') return;
    this.completeEmitted = true;

    EventBus.emit('level5-complete', {
      won: this.state.status === 'won',
      reason: this.state.endReason,
      score: this.state.score,
      stars: this.state.stars,
      wavesCleared: this.state.clearedWaves.length,
      totalWaves: LEVEL5_TOTAL_WAVES,
      resolvedCount: this.state.resolvedItems.length,
      totalItems: LEVEL5_TOTAL_ITEMS,
      mistakes: this.state.mistakes,
      recoveries: this.state.recoveries,
      villageCleanRatio: this.state.villageCleanRatio,
      hksBadge: this.state.hksBadge,
    });
  }

  private cleanup(): void {
    this.isMounted = false;
    this.cancelReactionTimer();
    this.clearWaveItems();

    for (const unsub of this.unsubscribes) {
      unsub();
    }
    this.unsubscribes = [];

    if (this.detachViewportSync) {
      this.detachViewportSync();
      this.detachViewportSync = null;
    }
    if (this.removeWindowUnlockListener) {
      this.removeWindowUnlockListener();
      this.removeWindowUnlockListener = null;
    }

    this.villageBg = null;
    this.litterOverlay = null;
    this.cleanGlowOverlay = null;
    this.sparkleSprites = [];
    this.heroSprite = null;
    this.monsterSprite = null;
    this.cleanupPulseSprite = null;
    this.state = null;
  }
}
