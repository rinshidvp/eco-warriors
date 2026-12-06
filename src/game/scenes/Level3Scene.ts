import Phaser from 'phaser';
import { EventBus, type Level3HudSnapshot } from '../EventBus';
import { LEVEL3_TEXTURE_KEYS, toLevel3SvgDataUri } from '../assets/level3SvgTextures';
import { sharedSoundManager } from '../audio/SoundManager';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import {
  LEVEL3_BINS,
  LEVEL3_TRAIL_ITEMS,
  getLevel3ChoiceStep,
  getLevel3TrailItem,
  type Level3StepId,
  type Level3TrailItemId,
} from '../systems/level3Data';
import {
  LEVEL3_TOTAL_MILESTONES,
  LEVEL3_TOTAL_SCENES,
  LEVEL3_TRAIL_TOTAL_ITEMS,
  createLevel3State,
  pauseLevel3,
  resumeLevel3,
  selectLevel3TrailItem,
  submitLevel3Choice,
  submitLevel3TrailSort,
  type Level3State,
} from '../systems/level3Engine';
import { createSeededRng } from '../systems/rng';
import type { PlayfieldCameraLayout } from '../systems/viewportLayout';
import type { BinId } from '../systems/wasteData';
import { attachViewportSync } from './viewportSync';

const FOX_X_LEFT = 220;
const FOX_Y_TRAIL = 410;
const BIN_Y = 365;
const BIN_XS: readonly number[] = [560, 740, 920, 1100];
const BIN_HIT_W = 156;
const BIN_HIT_H = 196;
const ITEM_HIT_SIZE = 104;
const ITEM_SLOTS: readonly { x: number; y: number }[] = [
  { x: 380, y: 465 },
  { x: 525, y: 495 },
  { x: 670, y: 465 },
  { x: 815, y: 495 },
];

const BIN_TEXTURE_MAP: Readonly<Record<BinId, string>> = {
  biodegradable: 'l3_bin_biodegradable',
  plastic: 'l3_bin_plastic',
  ewaste_hazardous: 'l3_bin_ewaste_hazardous',
  glass_metal: 'l3_bin_glass_metal',
};

interface BinVisual {
  readonly binId: BinId;
  readonly container: Phaser.GameObjects.Container;
  readonly sprite: Phaser.GameObjects.Image;
  readonly dropZone: Phaser.GameObjects.Zone;
}

interface TrailItemVisual {
  readonly itemId: Level3TrailItemId;
  readonly slotIndex: number;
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

export class Level3Scene extends Phaser.Scene {
  static readonly KEY = 'Level3Scene';

  private state: Level3State | null = null;
  private completeEmitted = false;
  private isMounted = false;

  // Parallax & orchard layers
  private skyLayer: Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle | null = null;
  private cloudsLayer: Phaser.GameObjects.TileSprite | null = null;
  private hillsLayer: Phaser.GameObjects.TileSprite | null = null;
  private orchardLayer: Phaser.GameObjects.TileSprite | null = null;
  private trailLayer: Phaser.GameObjects.TileSprite | null = null;

  // Fox & scene props
  private foxSprite: Phaser.GameObjects.Image | null = null;
  private trailSignSprite: Phaser.GameObjects.Image | null = null;
  private scene2WrapperSprite: Phaser.GameObjects.Image | null = null;
  private pergolaSprite: Phaser.GameObjects.Image | null = null;
  private grapesSprite: Phaser.GameObjects.Image | null = null;
  private compostSprite: Phaser.GameObjects.Image | null = null;

  // Scene 1 interactive bins & trail items
  private readonly bins = new Map<BinId, BinVisual>();
  private readonly trailItems = new Map<Level3TrailItemId, TrailItemVisual>();
  private activeDragPointerId: number | null = null;
  private activeDragItemId: Level3TrailItemId | null = null;

  // Timers & cleanup
  private foxPoseTimer: Phaser.Time.TimerEvent | null = null;
  private detachViewportSync: (() => void) | null = null;
  private removeWindowUnlockListener: (() => void) | null = null;
  private unsubscribes: Array<() => void> = [];

  constructor() {
    super(Level3Scene.KEY);
  }

  preload(): void {
    for (const key of LEVEL3_TEXTURE_KEYS) {
      if (!this.textures.exists(key)) {
        this.load.image(key, toLevel3SvgDataUri(key));
      }
    }
  }

  create(): void {
    this.isMounted = true;
    this.ensureFallbackTextures();
    this.createOrchardLayers();
    this.createSceneProps();
    this.createBins();
    this.setupDragHandlers();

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

    EventBus.emit('scene-ready', { sceneKey: Level3Scene.KEY });
  }

  update(_time: number, delta: number): void {
    if (this.state?.status === 'paused' || isReducedMotionPreferred()) {
      return;
    }
    const dtSec = Math.min(delta, 50) / 1000;
    if (this.cloudsLayer) {
      this.cloudsLayer.tilePositionX += dtSec * 12;
    }
  }

  private ensureFallbackTextures(): void {
    for (const key of LEVEL3_TEXTURE_KEYS) {
      if (this.textures.exists(key)) continue;
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0x4caf50, 1);
      g.fillRoundedRect(0, 0, 120, 120, 14);
      g.generateTexture(key, 120, 120);
      g.destroy();
    }
  }

  private createOrchardLayers(): void {
    if (this.textures.exists('l3_bg_sky')) {
      this.skyLayer = this.add
        .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'l3_bg_sky')
        .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
        .setDepth(0);
    } else {
      this.skyLayer = this.add
        .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x87d3f8)
        .setDepth(0);
    }

    if (this.textures.exists('bg_clouds')) {
      this.cloudsLayer = this.add
        .tileSprite(GAME_WIDTH / 2, 130, GAME_WIDTH, 220, 'bg_clouds')
        .setDepth(1);
    }

    this.hillsLayer = this.add
      .tileSprite(GAME_WIDTH / 2, 260, GAME_WIDTH, 280, 'l3_bg_hills')
      .setDepth(2);

    this.orchardLayer = this.add
      .tileSprite(GAME_WIDTH / 2, 310, GAME_WIDTH, 300, 'l3_bg_orchard')
      .setDepth(3);

    this.trailLayer = this.add
      .tileSprite(GAME_WIDTH / 2, 580, GAME_WIDTH, 280, 'l3_trail_ground')
      .setDepth(4);
  }

  private createSceneProps(): void {
    this.foxSprite = this.add
      .image(FOX_X_LEFT, FOX_Y_TRAIL, 'l3_fox_idle')
      .setDepth(10)
      .setScale(0.95);

    this.trailSignSprite = this.add
      .image(490, 360, 'l3_trail_sign')
      .setDepth(6)
      .setVisible(false);

    this.scene2WrapperSprite = this.add
      .image(350, 452, 'l3_item_chip_wrapper')
      .setDepth(11)
      .setScale(0.76)
      .setVisible(false);

    this.pergolaSprite = this.add
      .image(880, 290, 'l3_grape_pergola')
      .setDepth(5)
      .setVisible(false);

    this.grapesSprite = this.add
      .image(880, 228, 'l3_grapes_bunch')
      .setDepth(11)
      .setScale(0.95)
      .setVisible(false);

    this.compostSprite = this.add
      .image(560, 425, 'l3_compost_pit')
      .setDepth(7)
      .setVisible(false);
  }

  private createBins(): void {
    LEVEL3_BINS.forEach((bin, idx) => {
      const x = BIN_XS[idx] ?? 560 + idx * 180;
      const container = this.add.container(x, BIN_Y).setDepth(6);
      const sprite = this.add.image(0, 0, BIN_TEXTURE_MAP[bin.id]).setScale(0.9);
      container.add(sprite);

      const dropZone = this.add
        .zone(x, BIN_Y, BIN_HIT_W, BIN_HIT_H)
        .setDepth(7)
        .setInteractive({
          hitArea: new Phaser.Geom.Rectangle(0, 0, BIN_HIT_W, BIN_HIT_H),
          hitAreaCallback: Phaser.Geom.Rectangle.Contains,
          dropZone: true,
          useHandCursor: true,
        });
      dropZone.setData('binId', bin.id);

      dropZone.on('pointerdown', () => {
        if (!this.state || this.state.status !== 'playing' || this.state.sceneId !== 1) return;
        const selected = this.state.selectedTrailItemId;
        if (selected) {
          this.handleTrailSort(selected, bin.id);
        }
      });

      this.bins.set(bin.id, { binId: bin.id, container, sprite, dropZone });
    });
  }

  private setupDragHandlers(): void {
    this.input.on(
      'dragstart',
      (pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.GameObject) => {
        if (!this.state || this.state.status !== 'playing' || this.state.sceneId !== 1) return;
        if (this.activeDragPointerId !== null && this.activeDragPointerId !== pointer.id) return;

        const itemId = gameObject.getData('itemId') as Level3TrailItemId | undefined;
        if (!itemId) return;

        const entry = this.trailItems.get(itemId);
        if (!entry) return;

        this.activeDragPointerId = pointer.id;
        this.activeDragItemId = itemId;
        this.state = selectLevel3TrailItem(this.state, itemId);
        this.updateItemSelectionRings();
        this.emitHudState();

        sharedSoundManager.play('pickup');
        this.tweens.killTweensOf(entry.container);
        entry.container.setDepth(20);
        entry.container.setScale(1.12);
        entry.container.setPosition(pointer.worldX, pointer.worldY - 24);
      },
    );

    this.input.on(
      'drag',
      (
        pointer: Phaser.Input.Pointer,
        gameObject: Phaser.GameObjects.GameObject,
        dragX: number,
        dragY: number,
      ) => {
        if (this.activeDragPointerId !== pointer.id) return;
        const itemId = gameObject.getData('itemId') as Level3TrailItemId | undefined;
        if (!itemId || itemId !== this.activeDragItemId) return;
        const entry = this.trailItems.get(itemId);
        if (!entry) return;
        entry.container.setPosition(dragX, dragY - 24);
      },
    );

    this.input.on(
      'dragenter',
      (
        _pointer: Phaser.Input.Pointer,
        _gameObject: Phaser.GameObjects.GameObject,
        dropZone: Phaser.GameObjects.Zone,
      ) => {
        const binId = dropZone.getData('binId') as BinId | undefined;
        if (binId) {
          this.setBinHighlight(binId, true);
        }
      },
    );

    this.input.on(
      'dragleave',
      (
        _pointer: Phaser.Input.Pointer,
        _gameObject: Phaser.GameObjects.GameObject,
        dropZone: Phaser.GameObjects.Zone,
      ) => {
        const binId = dropZone.getData('binId') as BinId | undefined;
        if (binId) {
          this.setBinHighlight(binId, false);
        }
      },
    );

    this.input.on(
      'drop',
      (
        pointer: Phaser.Input.Pointer,
        gameObject: Phaser.GameObjects.GameObject,
        dropZone: Phaser.GameObjects.Zone,
      ) => {
        if (this.activeDragPointerId !== null && this.activeDragPointerId !== pointer.id) return;
        this.activeDragPointerId = null;
        this.activeDragItemId = null;
        this.clearAllBinHighlights();

        const itemId = gameObject.getData('itemId') as Level3TrailItemId | undefined;
        const binId = dropZone.getData('binId') as BinId | undefined;
        if (!itemId || !binId) return;
        this.handleTrailSort(itemId, binId);
      },
    );

    this.input.on(
      'dragend',
      (
        pointer: Phaser.Input.Pointer,
        gameObject: Phaser.GameObjects.GameObject,
        dropped: boolean,
      ) => {
        if (dropped) return;
        if (this.activeDragPointerId !== null && this.activeDragPointerId !== pointer.id) return;
        this.activeDragPointerId = null;
        this.activeDragItemId = null;
        this.clearAllBinHighlights();

        const itemId = gameObject.getData('itemId') as Level3TrailItemId | undefined;
        if (!itemId) return;
        const entry = this.trailItems.get(itemId);
        if (!entry) return;

        // Visual-position fallback so lifted items near a bin never falsely bounce back
        const visualBin = this.findBinAtPoint(entry.container.x, entry.container.y);
        if (visualBin && this.state?.status === 'playing' && this.state.sceneId === 1) {
          this.handleTrailSort(itemId, visualBin);
          return;
        }
        this.returnItemToHome(entry);
      },
    );

    this.input.on('gameout', () => {
      this.cancelActiveDrag();
    });
  }

  private applyViewportLayout(layout: PlayfieldCameraLayout): void {
    const { viewWidth, viewHeight, centerX, centerY } = layout;

    if (this.skyLayer) {
      this.skyLayer.setPosition(centerX, centerY);
      this.skyLayer.setDisplaySize(viewWidth, viewHeight);
    }
    if (this.cloudsLayer) {
      this.cloudsLayer.setPosition(centerX, 130);
      this.cloudsLayer.setSize(viewWidth, 220);
    }
    if (this.hillsLayer) {
      this.hillsLayer.setPosition(centerX, 260);
      this.hillsLayer.setSize(viewWidth, 280);
    }
    if (this.orchardLayer) {
      this.orchardLayer.setPosition(centerX, 310);
      this.orchardLayer.setSize(viewWidth, 300);
    }
    if (this.trailLayer) {
      const viewBottom = centerY + viewHeight / 2;
      const trailHeight = Math.max(280, Math.ceil(viewBottom - 440) + 12);
      this.trailLayer.setPosition(centerX, 440 + trailHeight / 2);
      this.trailLayer.setSize(viewWidth, trailHeight);
      this.trailLayer.tileScaleY = trailHeight / 280;
    }
  }

  private bindBusEvents(): void {
    this.unsubscribes.push(
      EventBus.on('navigate-scene', ({ mode }) => {
        if (!this.isMounted) return;
        if (mode === 'menu' || mode === 'level1') {
          this.cancelActiveDrag();
          this.cancelFoxPoseTimer();
          this.scene.start('Level1Scene');
          return;
        }
        if (mode === 'level2') {
          this.cancelActiveDrag();
          this.cancelFoxPoseTimer();
          this.scene.start('Level2Scene');
          return;
        }
        if (mode === 'level4') {
          this.cancelActiveDrag();
          this.cancelFoxPoseTimer();
          this.scene.start('Level4Scene');
          return;
        }
        if (mode === 'level5') {
          this.cancelActiveDrag();
          this.cancelFoxPoseTimer();
          this.scene.start('Level5Scene');
        }
      }),
      EventBus.on('audio-mute-set', ({ muted }) => {
        if (!this.isMounted) return;
        sharedSoundManager.setMuted(muted);
      }),
      EventBus.on('level3-start', ({ seed }) => {
        if (!this.isMounted) return;
        this.startMission(seed);
      }),
      EventBus.on('level3-pause', ({ paused }) => {
        if (!this.isMounted) return;
        this.handlePauseToggle(paused);
      }),
      EventBus.on('level3-select-item', ({ itemId }) => {
        if (!this.isMounted || !this.state) return;
        this.state = selectLevel3TrailItem(this.state, itemId);
        this.updateItemSelectionRings();
        this.emitHudState();
      }),
      EventBus.on('level3-sort-item', ({ itemId, binId }) => {
        if (!this.isMounted) return;
        this.handleTrailSort(itemId, binId);
      }),
      EventBus.on('level3-choice', ({ stepId, choiceIndex }) => {
        if (!this.isMounted) return;
        this.handleChoice(stepId, choiceIndex);
      }),
    );
  }

  private startMission(seed?: number): void {
    this.tweens.resumeAll();
    this.cancelActiveDrag();
    this.cancelFoxPoseTimer();
    this.clearTrailItems();
    this.completeEmitted = false;

    const rng = seed !== undefined ? createSeededRng(seed) : Math.random;
    this.state = createLevel3State(rng);

    this.configureSceneVisuals(1);
    this.spawnTrailItems();
    this.setFoxIdlePose(FOX_X_LEFT, FOX_Y_TRAIL, 'l3_fox_idle');
    this.emitHudState();
  }

  private spawnTrailItems(): void {
    this.clearTrailItems();
    LEVEL3_TRAIL_ITEMS.forEach((itemDef, slotIndex) => {
      const slot = ITEM_SLOTS[slotIndex] ?? { x: 420 + slotIndex * 140, y: 480 };
      const container = this.add.container(slot.x, slot.y).setDepth(12);
      const ring = this.add
        .circle(0, 0, 46, 0xffd54f, 0.28)
        .setStrokeStyle(4, 0xffd54f, 1)
        .setVisible(false);
      const sprite = this.add.image(0, 0, itemDef.textureKey).setScale(0.78);
      container.add([ring, sprite]);

      container.setSize(ITEM_HIT_SIZE, ITEM_HIT_SIZE);
      container.setInteractive({
        hitArea: new Phaser.Geom.Rectangle(0, 0, ITEM_HIT_SIZE, ITEM_HIT_SIZE),
        hitAreaCallback: Phaser.Geom.Rectangle.Contains,
        draggable: true,
        useHandCursor: true,
      });
      container.setData('itemId', itemDef.id);
      this.input.setDraggable(container);

      container.on('pointerdown', () => {
        if (!this.state || this.state.status !== 'playing' || this.state.sceneId !== 1) return;
        this.state = selectLevel3TrailItem(this.state, itemDef.id);
        this.updateItemSelectionRings();
        this.emitHudState();
      });

      this.trailItems.set(itemDef.id, {
        itemId: itemDef.id,
        slotIndex,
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
    const selected = this.state?.selectedTrailItemId ?? null;
    for (const entry of this.trailItems.values()) {
      entry.ring.setVisible(entry.itemId === selected);
    }
  }

  private configureSceneVisuals(sceneId: 1 | 2 | 3): void {
    const showAllBins = sceneId === 1;
    for (const bin of this.bins.values()) {
      const showGateBins =
        sceneId === 2 &&
        this.state?.activeStepId === 'pocket_bin' &&
        (bin.binId === 'biodegradable' || bin.binId === 'plastic');

      const visible = showAllBins || showGateBins;
      bin.container.setVisible(visible);
      bin.dropZone.setActive(showAllBins);
      if (showAllBins) {
        bin.container.setPosition(
          BIN_XS[LEVEL3_BINS.findIndex((b) => b.id === bin.binId)] ?? 740,
          BIN_Y,
        );
        bin.dropZone.setInteractive({
          hitArea: new Phaser.Geom.Rectangle(0, 0, BIN_HIT_W, BIN_HIT_H),
          hitAreaCallback: Phaser.Geom.Rectangle.Contains,
          dropZone: true,
          useHandCursor: true,
        });
      } else {
        bin.dropZone.disableInteractive();
        if (showGateBins) {
          const gateX = bin.binId === 'plastic' ? 920 : 720;
          bin.container.setPosition(gateX, BIN_Y);
        }
      }
    }

    // Scene 2 props
    const isScene2Trail = sceneId === 2 && this.state?.activeStepId === 'pocket_trail';
    this.trailSignSprite?.setVisible(isScene2Trail);
    this.scene2WrapperSprite
      ?.setVisible(isScene2Trail)
      .setPosition(350, 452)
      .setScale(0.76)
      .setAlpha(1);

    // Scene 3 props
    const isScene3 = sceneId === 3;
    this.pergolaSprite?.setVisible(isScene3);
    this.grapesSprite
      ?.setVisible(isScene3)
      .setPosition(880, this.state?.grapesEarned ? 345 : 228)
      .setScale(this.state?.grapesEarned ? 1.12 : 0.95);
    this.compostSprite
      ?.setVisible(isScene3)
      .setTexture(this.state?.compostReady ? 'l3_compost_rich' : 'l3_compost_pit');
  }

  private handleTrailSort(itemId: Level3TrailItemId, binId: BinId): void {
    if (!this.state) return;
    const result = submitLevel3TrailSort(this.state, itemId, binId);
    if (result.outcome === 'ignored' || !result.messageKey) {
      return;
    }

    this.state = result.state;
    const itemVisual = this.trailItems.get(itemId);
    const binVisual = this.bins.get(binId);

    EventBus.emit('level3-feedback', {
      kind: result.outcome,
      messageKey: result.messageKey,
      pointsDelta: result.pointsDelta,
      ...(result.wrongBinId ? { wrongBinId: result.wrongBinId } : {}),
    });

    if (result.outcome === 'correct') {
      sharedSoundManager.play('correct');
      if (itemVisual && binVisual) {
        this.animateItemIntoBin(itemVisual, binVisual);
      }
      this.playFoxReaction('happy');
      if (binVisual) {
        this.pulseBin(binVisual);
        this.spawnStarBurst(binVisual.container.x, binVisual.container.y - 36, 10);
      }

      if (result.sceneAdvanced) {
        this.scrollOrchardForward(180);
        this.configureSceneVisuals(2);
      } else {
        this.updateItemSelectionRings();
      }
    } else {
      sharedSoundManager.play('wrong');
      if (itemVisual) {
        this.returnItemToHome(itemVisual);
      }
      this.playFoxReaction('oops');
      this.updateItemSelectionRings();
    }

    this.emitHudState();
  }

  private handleChoice(stepId: Level3StepId, choiceIndex: 0 | 1 | 2): void {
    if (!this.state) return;
    const result = submitLevel3Choice(this.state, stepId, choiceIndex);
    if (result.outcome === 'ignored' || !result.messageKey) {
      return;
    }

    this.state = result.state;

    EventBus.emit('level3-feedback', {
      kind: result.outcome,
      messageKey: result.messageKey,
      pointsDelta: result.pointsDelta,
    });

    if (result.outcome === 'wrong') {
      sharedSoundManager.play('wrong');
      this.playFoxReaction('oops');
      this.emitHudState();
      return;
    }

    // Correct choice visual choreography per step
    if (stepId === 'pocket_trail') {
      sharedSoundManager.play('boost');
      this.configureSceneVisuals(2);
      this.scene2WrapperSprite?.setVisible(true);
      this.animateWrapperIntoPocket();
      this.scrollOrchardForward(240);
      this.setFoxIdlePose(FOX_X_LEFT + 70, FOX_Y_TRAIL, 'l3_fox_pocket');
      this.spawnStarBurst(FOX_X_LEFT + 90, FOX_Y_TRAIL - 40, 10);
    } else if (stepId === 'pocket_bin') {
      sharedSoundManager.play('correct');
      const plasticBin = this.bins.get('plastic');
      if (plasticBin) {
        this.pulseBin(plasticBin);
        this.spawnStarBurst(plasticBin.container.x, plasticBin.container.y - 36, 12);
      }
      this.scrollOrchardForward(240);
      this.configureSceneVisuals(3);
      this.playFoxReaction('happy');
    } else if (stepId === 'compost_mix') {
      sharedSoundManager.play('correct');
      this.compostSprite?.setTexture('l3_compost_rich');
      this.playFoxReaction('happy');
      this.spawnStarBurst(560, 390, 12);
    } else if (stepId === 'compost_harvest') {
      sharedSoundManager.play('win');
      this.playGrapeHarvestCelebration();
      this.emitLevelComplete();
    }

    this.emitHudState();
  }

  private animateItemIntoBin(itemVisual: TrailItemVisual, binVisual: BinVisual): void {
    this.trailItems.delete(itemVisual.itemId);
    itemVisual.container.disableInteractive();
    this.tweens.killTweensOf(itemVisual.container);

    if (isReducedMotionPreferred()) {
      itemVisual.container.destroy();
      return;
    }

    this.tweens.add({
      targets: itemVisual.container,
      x: binVisual.container.x,
      y: binVisual.container.y - 26,
      scale: 0.25,
      alpha: 0,
      duration: 240,
      ease: 'Quad.easeIn',
      onComplete: () => {
        itemVisual.container.destroy();
      },
    });
  }

  private animateWrapperIntoPocket(): void {
    if (!this.scene2WrapperSprite || !this.foxSprite) return;
    if (isReducedMotionPreferred()) {
      this.scene2WrapperSprite.setVisible(false);
      return;
    }

    const wrapper = this.scene2WrapperSprite;
    this.tweens.killTweensOf(wrapper);
    this.tweens.add({
      targets: wrapper,
      x: this.foxSprite.x + 20,
      y: this.foxSprite.y + 10,
      scale: 0.2,
      alpha: 0,
      duration: 280,
      ease: 'Quad.easeIn',
      onComplete: () => {
        wrapper.setVisible(false);
      },
    });
  }

  private playGrapeHarvestCelebration(): void {
    if (!this.foxSprite || !this.grapesSprite) return;
    this.cancelFoxPoseTimer();
    this.tweens.killTweensOf(this.foxSprite);
    this.tweens.killTweensOf(this.grapesSprite);

    this.foxSprite.setTexture('l3_fox_happy').setAngle(0);

    if (isReducedMotionPreferred()) {
      this.foxSprite.setPosition(760, FOX_Y_TRAIL).setScale(0.98);
      this.grapesSprite.setPosition(860, 345).setScale(1.1);
      return;
    }

    this.tweens.add({
      targets: this.foxSprite,
      x: 760,
      y: FOX_Y_TRAIL - 24,
      duration: 340,
      ease: 'Quad.easeOut',
      yoyo: true,
      onComplete: () => {
        this.foxSprite?.setPosition(760, FOX_Y_TRAIL);
      },
    });

    this.tweens.add({
      targets: this.grapesSprite,
      x: 840,
      y: 345,
      scale: 1.12,
      duration: 420,
      ease: 'Back.easeOut',
    });

    this.spawnStarBurst(820, 330, 18);
  }

  private scrollOrchardForward(distancePx: number): void {
    if (isReducedMotionPreferred()) {
      if (this.hillsLayer) this.hillsLayer.tilePositionX += distancePx * 0.2;
      if (this.orchardLayer) this.orchardLayer.tilePositionX += distancePx * 0.5;
      if (this.trailLayer) this.trailLayer.tilePositionX += distancePx;
      return;
    }

    const targets = { progress: 0 };
    let last = 0;
    this.tweens.add({
      targets,
      progress: 1,
      duration: 420,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        const step = (targets.progress - last) * distancePx;
        last = targets.progress;
        if (this.hillsLayer) this.hillsLayer.tilePositionX += step * 0.2;
        if (this.orchardLayer) this.orchardLayer.tilePositionX += step * 0.5;
        if (this.trailLayer) this.trailLayer.tilePositionX += step;
      },
    });
  }

  private pulseBin(bin: BinVisual): void {
    if (isReducedMotionPreferred()) return;
    this.tweens.killTweensOf(bin.container);
    bin.container.setScale(1);
    this.tweens.add({
      targets: bin.container,
      scaleX: 1.1,
      scaleY: 0.92,
      duration: 120,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        bin.container.setScale(1);
      },
    });
  }

  private setFoxIdlePose(x: number, y: number, textureKey: 'l3_fox_idle' | 'l3_fox_pocket'): void {
    this.cancelFoxPoseTimer();
    if (!this.foxSprite) return;
    this.tweens.killTweensOf(this.foxSprite);
    this.foxSprite.setTexture(textureKey).setPosition(x, y).setAngle(0).setScale(0.95);

    if (isReducedMotionPreferred()) return;

    this.tweens.add({
      targets: this.foxSprite,
      scaleY: 0.98,
      scaleX: 0.93,
      duration: 1400,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });
  }

  private playFoxReaction(kind: 'happy' | 'oops'): void {
    if (!this.foxSprite) return;
    this.cancelFoxPoseTimer();
    this.tweens.killTweensOf(this.foxSprite);

    const restTexture = this.state?.hasPocketedWrapper ? 'l3_fox_pocket' : 'l3_fox_idle';
    const currentX = this.foxSprite.x;
    this.foxSprite.setTexture(kind === 'happy' ? 'l3_fox_happy' : 'l3_fox_oops');
    this.foxSprite.setScale(0.95).setAngle(0).setY(FOX_Y_TRAIL);

    if (!isReducedMotionPreferred()) {
      if (kind === 'happy') {
        this.tweens.add({
          targets: this.foxSprite,
          y: FOX_Y_TRAIL - 22,
          scaleX: 1.05,
          scaleY: 0.9,
          duration: 170,
          yoyo: true,
          ease: 'Quad.easeOut',
        });
      } else {
        this.tweens.add({
          targets: this.foxSprite,
          x: currentX + 8,
          duration: 65,
          yoyo: true,
          repeat: 2,
          ease: 'Sine.easeInOut',
          onComplete: () => {
            this.foxSprite?.setX(currentX);
          },
        });
      }
    }

    this.foxPoseTimer = this.time.delayedCall(950, () => {
      this.foxPoseTimer = null;
      if (!this.state || this.state.status === 'won') return;
      this.setFoxIdlePose(currentX, FOX_Y_TRAIL, restTexture);
    });
  }

  private spawnStarBurst(x: number, y: number, count: number): void {
    if (isReducedMotionPreferred() || !this.textures.exists('particle_star')) return;
    const emitter = this.add.particles(x, y, 'particle_star', {
      speed: { min: 80, max: 210 },
      angle: { min: 180, max: 360 },
      scale: { start: 0.85, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: 580,
      quantity: count,
      emitting: false,
    });
    emitter.setDepth(18);
    emitter.explode(count);
    this.time.delayedCall(700, () => {
      if (emitter.scene) {
        emitter.destroy();
      }
    });
  }

  private handlePauseToggle(paused: boolean): void {
    if (!this.state) return;
    const next = paused ? pauseLevel3(this.state) : resumeLevel3(this.state);
    if (next === this.state) return;

    this.state = next;
    if (paused) {
      this.cancelActiveDrag();
      this.tweens.pauseAll();
      if (this.foxPoseTimer) {
        this.foxPoseTimer.paused = true;
      }
    } else {
      this.tweens.resumeAll();
      if (this.foxPoseTimer) {
        this.foxPoseTimer.paused = false;
      }
    }
    this.emitHudState();
  }

  private emitLevelComplete(): void {
    if (!this.state || this.completeEmitted) return;
    this.completeEmitted = true;
    this.cancelActiveDrag();

    EventBus.emit('level3-complete', {
      won: true,
      score: this.state.score,
      stars: this.state.stars,
      mistakes: this.state.mistakes,
      scenesCleared: LEVEL3_TOTAL_SCENES,
    });
  }

  private emitHudState(): void {
    if (!this.state) return;
    const activeStepId = this.state.activeStepId;
    const activeStep = activeStepId
      ? {
          stepId: activeStepId,
          sceneId: this.state.shuffledSteps[activeStepId].sceneId,
          promptKey: getLevel3ChoiceStep(activeStepId).promptKey,
          choices: this.state.shuffledSteps[activeStepId].choices,
        }
      : undefined;

    const snapshot: Level3HudSnapshot = {
      status: this.state.status,
      sceneId: this.state.sceneId,
      score: this.state.score,
      mistakes: this.state.mistakes,
      completedMilestones: this.state.completedMilestones,
      totalMilestones: LEVEL3_TOTAL_MILESTONES,
      progressRatio: this.state.progressRatio,
      remainingTrailItems: this.state.remainingTrailItems,
      sortedCount: this.state.sortedTrailItems.length,
      totalTrailItems: LEVEL3_TRAIL_TOTAL_ITEMS,
      selectedTrailItemId: this.state.selectedTrailItemId,
      hasPocketedWrapper: this.state.hasPocketedWrapper,
      wrapperDisposed: this.state.wrapperDisposed,
      compostReady: this.state.compostReady,
      grapesEarned: this.state.grapesEarned,
      ...(activeStep ? { activeStep } : {}),
    };
    EventBus.emit('level3-state', snapshot);
  }

  private setBinHighlight(binId: BinId, highlighted: boolean): void {
    const bin = this.bins.get(binId);
    if (!bin) return;
    bin.container.setScale(highlighted ? 1.07 : 1);
  }

  private clearAllBinHighlights(): void {
    for (const bin of this.bins.values()) {
      bin.container.setScale(1);
    }
  }

  private findBinAtPoint(x: number, y: number): BinId | null {
    for (const bin of this.bins.values()) {
      if (!bin.container.visible) continue;
      const halfW = BIN_HIT_W / 2;
      const halfH = BIN_HIT_H / 2;
      if (
        x >= bin.container.x - halfW &&
        x <= bin.container.x + halfW &&
        y >= bin.container.y - halfH &&
        y <= bin.container.y + halfH
      ) {
        return bin.binId;
      }
    }
    return null;
  }

  private returnItemToHome(entry: TrailItemVisual): void {
    this.tweens.killTweensOf(entry.container);
    entry.container.setDepth(12);
    if (isReducedMotionPreferred()) {
      entry.container.setPosition(entry.homeX, entry.homeY).setScale(1);
      return;
    }
    this.tweens.add({
      targets: entry.container,
      x: entry.homeX,
      y: entry.homeY,
      scale: 1,
      duration: 220,
      ease: 'Back.easeOut',
    });
  }

  private cancelActiveDrag(): void {
    if (this.activeDragItemId) {
      const entry = this.trailItems.get(this.activeDragItemId);
      if (entry) {
        this.returnItemToHome(entry);
      }
    }
    this.activeDragPointerId = null;
    this.activeDragItemId = null;
    this.clearAllBinHighlights();
  }

  private clearTrailItems(): void {
    for (const entry of this.trailItems.values()) {
      this.tweens.killTweensOf(entry.container);
      entry.container.destroy();
    }
    this.trailItems.clear();
  }

  private cancelFoxPoseTimer(): void {
    if (this.foxPoseTimer) {
      this.foxPoseTimer.remove(false);
      this.foxPoseTimer = null;
    }
  }

  private cleanup(): void {
    this.isMounted = false;
    this.tweens.resumeAll();
    this.cancelActiveDrag();
    this.cancelFoxPoseTimer();
    this.clearTrailItems();
    this.bins.clear();
    this.detachViewportSync?.();
    this.detachViewportSync = null;
    this.removeWindowUnlockListener?.();
    this.removeWindowUnlockListener = null;
    this.skyLayer = null;
    this.cloudsLayer = null;
    this.hillsLayer = null;
    this.orchardLayer = null;
    this.trailLayer = null;
    this.foxSprite = null;
    this.trailSignSprite = null;
    this.scene2WrapperSprite = null;
    this.pergolaSprite = null;
    this.grapesSprite = null;
    this.compostSprite = null;
    this.state = null;
    this.completeEmitted = false;
    for (const off of this.unsubscribes) {
      off();
    }
    this.unsubscribes = [];
  }
}

// Re-export helper so TypeScript verifies item lookup alignment
export { getLevel3TrailItem };
