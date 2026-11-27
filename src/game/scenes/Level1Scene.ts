import Phaser from 'phaser';
import { EventBus, type Level1HudSnapshot } from '../EventBus';
import { SoundManager } from '../audio/SoundManager';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { t } from '../systems/i18n';
import {
  createLevel1State,
  evaluateDrop,
  isTimerUrgent,
  pauseLevel1,
  resumeLevel1,
  tickTimer,
  type Level1State,
  type RngFn,
} from '../systems/level1Engine';
import { BINS, getWasteItem, type BinId, type WasteItemId } from '../systems/wasteData';

interface BinVisual {
  binId: BinId;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Ellipse;
  dropZone: Phaser.GameObjects.Zone;
}

interface WasteSpriteEntry {
  itemId: WasteItemId;
  slotIndex: number;
  homeX: number;
  homeY: number;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  selectionRing: Phaser.GameObjects.Arc;
  pointerDownX: number;
  pointerDownY: number;
  didDrag: boolean;
}

const SLOT_COORDS: readonly { x: number; y: number }[] = [
  { x: 360, y: 330 },
  { x: 570, y: 355 },
  { x: 790, y: 330 },
  { x: 1010, y: 355 },
];

const BIN_X_POSITIONS: readonly number[] = [260, 515, 770, 1025];
const BIN_Y = 585;
const BIN_DROP_ZONE_WIDTH = 224;
const BIN_DROP_ZONE_HEIGHT = 250;
const BIN_DROP_ZONE_OFFSET_Y = 6;
const ITEM_HIT_SIZE = 148;
const UNNI_X = 135;
const UNNI_Y = 390;
const UNNI_BASE_SCALE = 0.68;
const DRAG_LIFT_OFFSET_Y = 24;
const DRAG_DISTANCE_THRESHOLD_PX = 8;
const TAP_THRESHOLD_PX = 12;

function createSeededRng(seed: number): RngFn {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

export class Level1Scene extends Phaser.Scene {
  static readonly KEY = 'Level1Scene';

  private readonly soundManager = new SoundManager();
  private mode: 'menu' | 'level1' = 'menu';
  private state: Level1State | null = null;
  private timerEvent: Phaser.Time.TimerEvent | null = null;
  private completeEmitted = false;

  private cloudsLayer: Phaser.GameObjects.TileSprite | null = null;
  private bins = new Map<BinId, BinVisual>();
  private activeItems = new Map<WasteItemId, WasteSpriteEntry>();
  private selectedItemId: WasteItemId | null = null;
  private activeDragPointerId: number | null = null;
  private activeDragItemId: WasteItemId | null = null;
  private unniSprite: Phaser.GameObjects.Image | null = null;
  private unniPoseTimer: Phaser.Time.TimerEvent | null = null;
  private removeWindowUnlockListener: (() => void) | null = null;
  private unsubscribes: Array<() => void> = [];

  constructor() {
    super(Level1Scene.KEY);
  }

  create(): void {
    this.input.dragDistanceThreshold = DRAG_DISTANCE_THRESHOLD_PX;
    this.createParkParallax();
    this.createUnniKuttan();
    this.createBins();
    this.bindInputEvents();
    this.bindBusEvents();
    this.setMode('menu');

    // Unlock WebAudio on first user gesture anywhere (React UI buttons or canvas)
    this.input.on('pointerdown', () => {
      this.soundManager.unlock();
    });
    if (typeof window !== 'undefined') {
      const unlockOnce = () => {
        this.soundManager.unlock();
      };
      window.addEventListener('pointerdown', unlockOnce, { once: true, passive: true });
      this.removeWindowUnlockListener = () => {
        window.removeEventListener('pointerdown', unlockOnce);
      };
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanup();
    });

    EventBus.emit('scene-ready', { sceneKey: Level1Scene.KEY });
  }

  update(_time: number, delta: number): void {
    if (this.cloudsLayer) {
      this.cloudsLayer.tilePositionX += (delta / 1000) * 14;
    }
  }

  private createParkParallax(): void {
    if (this.textures.exists('bg_sky')) {
      this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'bg_sky').setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setDepth(0);
    } else {
      this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x87d3f8).setDepth(0);
    }

    if (this.textures.exists('bg_clouds')) {
      this.cloudsLayer = this.add
        .tileSprite(GAME_WIDTH / 2, 154, GAME_WIDTH, 260, 'bg_clouds')
        .setDepth(1);
    }

    if (this.textures.exists('bg_trees_mid')) {
      this.add.image(GAME_WIDTH / 2, 350, 'bg_trees_mid').setDisplaySize(GAME_WIDTH, 420).setDepth(2);
    }

    if (this.textures.exists('bg_grass_ground')) {
      this.add.image(GAME_WIDTH / 2, 560, 'bg_grass_ground').setDisplaySize(GAME_WIDTH, 320).setDepth(3);
    } else {
      this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT * 0.78, GAME_WIDTH, GAME_HEIGHT * 0.48, 0x4caf50).setDepth(3);
    }
  }

  private createUnniKuttan(): void {
    this.unniSprite = this.add.image(UNNI_X, UNNI_Y, 'unni_idle').setDepth(6).setScale(UNNI_BASE_SCALE);
    this.startUnniIdleBreathing();
  }

  private cancelUnniPoseTimer(): void {
    if (this.unniPoseTimer) {
      this.unniPoseTimer.remove(false);
      this.unniPoseTimer = null;
    }
  }

  private startUnniIdleBreathing(): void {
    this.cancelUnniPoseTimer();
    if (!this.unniSprite) return;
    this.tweens.killTweensOf(this.unniSprite);
    this.unniSprite.setTexture('unni_idle');
    this.unniSprite.setPosition(UNNI_X, UNNI_Y);
    this.unniSprite.setScale(UNNI_BASE_SCALE, UNNI_BASE_SCALE);
    this.tweens.add({
      targets: this.unniSprite,
      scaleY: UNNI_BASE_SCALE * 1.03,
      scaleX: UNNI_BASE_SCALE * 0.98,
      duration: 1400,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });
  }

  private createBins(): void {
    BINS.forEach((binDef, index) => {
      const x = BIN_X_POSITIONS[index] ?? 260;
      const glow = this.add.ellipse(0, 8, 178, 206, 0xfff59d, 0).setDepth(0);
      const sprite = this.add.image(0, -10, binDef.textureKey).setDisplaySize(148, 182);
      const labelBg = this.add.rectangle(0, 94, 180, 30, 0x103522, 0.9);
      const label = this.add
        .text(0, 94, t(binDef.labelKey), {
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#ffffff',
        })
        .setOrigin(0.5);

      const container = this.add.container(x, BIN_Y, [glow, sprite, labelBg, label]).setDepth(10);

      const dropZone = this.add
        .zone(x, BIN_Y + BIN_DROP_ZONE_OFFSET_Y, BIN_DROP_ZONE_WIDTH, BIN_DROP_ZONE_HEIGHT)
        .setInteractive({
          hitArea: new Phaser.Geom.Rectangle(0, 0, BIN_DROP_ZONE_WIDTH, BIN_DROP_ZONE_HEIGHT),
          hitAreaCallback: Phaser.Geom.Rectangle.Contains,
          dropZone: true,
          useHandCursor: true,
        })
        .setData('binId', binDef.id)
        .setDepth(11);

      dropZone.on('pointerdown', () => {
        if (this.mode !== 'level1' || this.state?.status !== 'playing') return;
        if (!this.selectedItemId) return;
        this.sortSelectedItemIntoBin(this.selectedItemId, binDef.id);
      });

      this.bins.set(binDef.id, {
        binId: binDef.id,
        container,
        sprite,
        glow,
        dropZone,
      });
    });
  }

  private bindInputEvents(): void {
    this.input.on(
      'dragstart',
      (pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.GameObject) => {
        if (this.mode !== 'level1' || this.state?.status !== 'playing') return;
        if (this.activeDragPointerId !== null && this.activeDragPointerId !== pointer.id) return;
        const itemId = gameObject.getData('itemId') as WasteItemId | undefined;
        if (!itemId) return;
        const entry = this.activeItems.get(itemId);
        if (!entry) return;

        this.activeDragPointerId = pointer.id;
        this.activeDragItemId = itemId;
        entry.didDrag = true;
        this.clearTapSelection();
        this.tweens.killTweensOf(entry.container);
        entry.container.setDepth(40);
        entry.container.setScale(1.12);
        this.setUnniThinking();
        this.soundManager.play('pickup');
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
        if (this.mode !== 'level1' || this.state?.status !== 'playing') return;
        if (this.activeDragPointerId !== null && this.activeDragPointerId !== pointer.id) return;
        const itemId = gameObject.getData('itemId') as WasteItemId | undefined;
        if (!itemId) return;
        const entry = this.activeItems.get(itemId);
        if (!entry) return;
        const clampedX = Phaser.Math.Clamp(dragX, 44, GAME_WIDTH - 44);
        const clampedY = Phaser.Math.Clamp(dragY - DRAG_LIFT_OFFSET_Y, 64, GAME_HEIGHT - 36);
        entry.container.setPosition(clampedX, clampedY);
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
          this.highlightBin(binId, true);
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
          this.highlightBin(binId, false);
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
        const itemId = gameObject.getData('itemId') as WasteItemId | undefined;
        const binId = dropZone.getData('binId') as BinId | undefined;
        this.clearAllBinHighlights();
        if (itemId && binId) {
          this.handleSortAttempt(itemId, binId);
        }
      },
    );

    this.input.on(
      'dragend',
      (
        pointer: Phaser.Input.Pointer,
        gameObject: Phaser.GameObjects.GameObject,
        dropped: boolean,
      ) => {
        const isOwnedDrag =
          this.activeDragPointerId === pointer.id || this.activeDragPointerId === null;
        if (!isOwnedDrag) return;
        this.activeDragPointerId = null;
        this.activeDragItemId = null;
        this.clearAllBinHighlights();
        const itemId = gameObject.getData('itemId') as WasteItemId | undefined;
        if (!itemId) return;
        const entry = this.activeItems.get(itemId);
        if (!entry) return;

        if (!dropped) {
          // Visual-position fallback: if the lifted item itself landed inside a bin drop zone,
          // honor the player's visual drop even if their finger sat slightly outside the zone.
          const visualBinId =
            this.mode === 'level1' && this.state?.status === 'playing'
              ? this.findBinAtPoint(entry.container.x, entry.container.y)
              : null;
          if (visualBinId) {
            this.handleSortAttempt(itemId, visualBinId);
            return;
          }
          this.returnItemToSlot(entry);
          this.startUnniIdleBreathing();
        }
      },
    );

    this.input.on('gameout', () => {
      this.cancelActiveDrag();
    });
  }

  private bindBusEvents(): void {
    this.unsubscribes.push(
      EventBus.on('navigate-scene', ({ mode }) => {
        this.setMode(mode);
      }),
      EventBus.on('level1-start', ({ seed }) => {
        this.startLevel1(seed);
      }),
      EventBus.on('level1-pause', ({ paused }) => {
        this.setPaused(paused);
      }),
      EventBus.on('audio-mute-set', ({ muted }) => {
        this.soundManager.setMuted(muted);
      }),
    );
  }

  private setMode(mode: 'menu' | 'level1'): void {
    this.mode = mode;
    const isLevel1 = mode === 'level1';
    this.clearTapSelection();

    if (!isLevel1) {
      this.stopTimer();
      this.clearAllItems();
      this.state = null;
      this.completeEmitted = false;
      this.startUnniIdleBreathing();
    }

    for (const bin of this.bins.values()) {
      bin.container.setVisible(isLevel1);
      bin.dropZone.setActive(isLevel1);
      if (isLevel1) {
        bin.dropZone.setInteractive({
          hitArea: new Phaser.Geom.Rectangle(0, 0, BIN_DROP_ZONE_WIDTH, BIN_DROP_ZONE_HEIGHT),
          hitAreaCallback: Phaser.Geom.Rectangle.Contains,
          dropZone: true,
          useHandCursor: true,
        });
      } else {
        bin.dropZone.disableInteractive();
      }
    }
  }

  private startLevel1(seed?: number): void {
    this.setMode('level1');
    this.clearAllItems();
    this.stopTimer();
    this.completeEmitted = false;
    this.startUnniIdleBreathing();

    const rng = seed !== undefined ? createSeededRng(seed) : Math.random;
    this.state = createLevel1State(rng);

    this.state.activeSlots.forEach((itemId, slotIndex) => {
      if (itemId) {
        this.spawnWasteItem(itemId, slotIndex);
      }
    });

    this.timerEvent = this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        if (!this.state || this.state.status !== 'playing') return;
        this.state = tickTimer(this.state, 1);
        if (isTimerUrgent(this.state)) {
          this.soundManager.play('tick');
        }
        this.emitHudState();
        if (this.state.status === 'lost') {
          this.handleTerminalState();
        }
      },
    });

    this.emitHudState();
  }

  private setPaused(paused: boolean): void {
    if (!this.state) return;
    if (paused) {
      this.cancelActiveDrag();
    }
    this.state = paused ? pauseLevel1(this.state) : resumeLevel1(this.state);
    if (this.timerEvent) {
      this.timerEvent.paused = this.state.status === 'paused';
    }
    this.setItemsInteractive(this.state.status === 'playing');
    this.emitHudState();
  }

  private spawnWasteItem(itemId: WasteItemId, slotIndex: number): void {
    const coords = SLOT_COORDS[slotIndex] ?? SLOT_COORDS[0]!;
    const itemDef = getWasteItem(itemId);

    const selectionRing = this.add.circle(0, 0, 56, 0xfff176, 0).setStrokeStyle(5, 0xffd54f, 0);
    const sprite = this.add.image(0, 0, itemDef.textureKey);
    const maxDim = Math.max(sprite.width, sprite.height, 1);
    sprite.setScale(94 / maxDim);

    const labelBg = this.add.rectangle(0, 56, 138, 24, 0x103522, 0.85);
    const label = this.add
      .text(0, 56, t(itemDef.nameKey), {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    const container = this.add
      .container(coords.x, coords.y, [selectionRing, sprite, labelBg, label])
      .setSize(ITEM_HIT_SIZE, ITEM_HIT_SIZE)
      .setDepth(20)
      .setScale(0.1)
      .setData('itemId', itemId);

    // Phaser Container hit-testing adds displayOrigin (width/2, height/2) before checking hitArea,
    // so Rectangle(0, 0, ITEM_HIT_SIZE, ITEM_HIT_SIZE) centers the fat-finger hitbox on the sprite.
    container.setInteractive({
      hitArea: new Phaser.Geom.Rectangle(0, 0, ITEM_HIT_SIZE, ITEM_HIT_SIZE),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      draggable: true,
      useHandCursor: true,
    });
    this.input.setDraggable(container);

    const entry: WasteSpriteEntry = {
      itemId,
      slotIndex,
      homeX: coords.x,
      homeY: coords.y,
      container,
      sprite,
      selectionRing,
      pointerDownX: 0,
      pointerDownY: 0,
      didDrag: false,
    };

    container.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      entry.pointerDownX = pointer.x;
      entry.pointerDownY = pointer.y;
      entry.didDrag = false;
    });

    container.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.mode !== 'level1' || this.state?.status !== 'playing') return;
      const dist = Phaser.Math.Distance.Between(
        entry.pointerDownX,
        entry.pointerDownY,
        pointer.x,
        pointer.y,
      );
      if (!entry.didDrag && dist < TAP_THRESHOLD_PX) {
        this.toggleTapSelection(itemId);
      }
    });

    this.activeItems.set(itemId, entry);

    this.tweens.add({
      targets: container,
      scale: 1,
      duration: 240,
      ease: 'Back.easeOut',
    });
  }

  private toggleTapSelection(itemId: WasteItemId): void {
    if (this.selectedItemId === itemId) {
      this.clearTapSelection();
      this.startUnniIdleBreathing();
      return;
    }

    this.clearTapSelection();
    this.selectedItemId = itemId;
    const entry = this.activeItems.get(itemId);
    if (!entry) return;

    entry.selectionRing.setStrokeStyle(5, 0xffd54f, 1);
    entry.selectionRing.setFillStyle(0xfff176, 0.22);
    this.tweens.add({
      targets: entry.selectionRing,
      scale: 1.08,
      duration: 420,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.setUnniThinking();
    this.soundManager.play('pickup');
  }

  private clearTapSelection(): void {
    if (!this.selectedItemId) return;
    const prev = this.activeItems.get(this.selectedItemId);
    if (prev) {
      this.tweens.killTweensOf(prev.selectionRing);
      prev.selectionRing.setScale(1);
      prev.selectionRing.setStrokeStyle(5, 0xffd54f, 0);
      prev.selectionRing.setFillStyle(0xfff176, 0);
    }
    this.selectedItemId = null;
  }

  private sortSelectedItemIntoBin(itemId: WasteItemId, binId: BinId): void {
    const entry = this.activeItems.get(itemId);
    const bin = this.bins.get(binId);
    if (!entry || !bin) return;

    this.clearTapSelection();
    this.tweens.killTweensOf(entry.container);
    entry.container.setDepth(40);

    this.tweens.add({
      targets: entry.container,
      x: bin.container.x,
      y: bin.container.y - 20,
      duration: 180,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.handleSortAttempt(itemId, binId);
      },
    });
  }

  private handleSortAttempt(itemId: WasteItemId, binId: BinId): void {
    if (!this.state) return;
    const entry = this.activeItems.get(itemId);
    const bin = this.bins.get(binId);
    if (!entry || !bin) return;

    const result = evaluateDrop(this.state, itemId, binId);
    if (result.outcome === 'ignored') {
      this.returnItemToSlot(entry);
      return;
    }

    this.state = result.state;

    if (result.outcome === 'correct') {
      this.soundManager.play('correct');
      this.activeItems.delete(itemId);
      entry.container.disableInteractive();
      this.tweens.killTweensOf(entry.container);
      this.tweens.add({
        targets: entry.container,
        x: bin.container.x,
        y: bin.container.y - 18,
        scale: 0.15,
        alpha: 0,
        duration: 160,
        ease: 'Quad.easeIn',
        onComplete: () => {
          entry.container.destroy();
        },
      });

      this.emitStarBurst(bin.container.x, bin.container.y - 68);
      this.playUnniHappy();
      if (result.spawnedItem) {
        this.spawnWasteItem(result.spawnedItem.itemId, result.spawnedItem.slotIndex);
      }
    } else {
      this.soundManager.play('wrong');
      this.returnItemToSlot(entry);
      this.playUnniOops();
    }

    if (result.feedbackKey) {
      EventBus.emit('level1-feedback', {
        kind: result.outcome,
        itemId,
        binId,
        messageKey: result.feedbackKey,
        pointsDelta: result.pointsDelta,
      });
    }

    this.emitHudState();

    if (this.state.status === 'won' || this.state.status === 'lost') {
      this.handleTerminalState();
    }
  }

  private emitStarBurst(x: number, y: number): void {
    if (!this.textures.exists('particle_star')) return;
    const emitter = this.add.particles(x, y, 'particle_star', {
      speed: { min: 90, max: 210 },
      angle: { min: 200, max: 340 },
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: 520,
      gravityY: 220,
      emitting: false,
    });
    emitter.setDepth(50);
    emitter.explode(10);
    this.time.delayedCall(600, () => {
      if (emitter.scene) {
        emitter.destroy();
      }
    });
  }

  private returnItemToSlot(entry: WasteSpriteEntry): void {
    this.tweens.killTweensOf(entry.container);
    entry.container.setDepth(20);
    this.tweens.add({
      targets: entry.container,
      x: entry.homeX,
      y: entry.homeY,
      scale: 1,
      duration: 220,
      ease: 'Back.easeOut',
    });
  }

  private highlightBin(binId: BinId, highlighted: boolean): void {
    const bin = this.bins.get(binId);
    if (!bin) return;
    this.tweens.killTweensOf(bin.container);
    bin.glow.setFillStyle(0xfff59d, highlighted ? 0.35 : 0);
    this.tweens.add({
      targets: bin.container,
      scale: highlighted ? 1.06 : 1,
      duration: 120,
      ease: 'Quad.easeOut',
    });
  }

  private clearAllBinHighlights(): void {
    for (const binId of this.bins.keys()) {
      this.highlightBin(binId, false);
    }
  }

  private findBinAtPoint(worldX: number, worldY: number): BinId | null {
    for (const bin of this.bins.values()) {
      const bounds = bin.dropZone.getBounds();
      if (bounds.contains(worldX, worldY)) {
        return bin.binId;
      }
    }
    return null;
  }

  private cancelActiveDrag(): void {
    if (this.activeDragItemId) {
      const entry = this.activeItems.get(this.activeDragItemId);
      if (entry) {
        this.returnItemToSlot(entry);
      }
    }
    this.activeDragPointerId = null;
    this.activeDragItemId = null;
    this.clearAllBinHighlights();
    if (this.state?.status === 'playing') {
      this.startUnniIdleBreathing();
    }
  }

  private setUnniThinking(): void {
    this.cancelUnniPoseTimer();
    if (!this.unniSprite) return;
    this.tweens.killTweensOf(this.unniSprite);
    this.unniSprite.setTexture('unni_thinking');
    this.unniSprite.setScale(UNNI_BASE_SCALE);
  }

  private playUnniHappy(): void {
    this.cancelUnniPoseTimer();
    if (!this.unniSprite) return;
    this.tweens.killTweensOf(this.unniSprite);
    this.unniSprite.setTexture('unni_happy');
    this.tweens.add({
      targets: this.unniSprite,
      scaleX: UNNI_BASE_SCALE * 1.15,
      scaleY: UNNI_BASE_SCALE * 0.88,
      duration: 140,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
    this.unniPoseTimer = this.time.delayedCall(900, () => {
      this.unniPoseTimer = null;
      if (this.state?.status === 'playing') {
        this.startUnniIdleBreathing();
      }
    });
  }

  private playUnniOops(): void {
    this.cancelUnniPoseTimer();
    if (!this.unniSprite) return;
    this.tweens.killTweensOf(this.unniSprite);
    this.unniSprite.setTexture('unni_oops');
    this.unniSprite.setX(UNNI_X);
    this.tweens.add({
      targets: this.unniSprite,
      x: UNNI_X + 8,
      duration: 70,
      yoyo: true,
      repeat: 2,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.unniSprite?.setX(UNNI_X);
      },
    });
    this.unniPoseTimer = this.time.delayedCall(1100, () => {
      this.unniPoseTimer = null;
      if (this.state?.status === 'playing') {
        this.startUnniIdleBreathing();
      }
    });
  }

  private handleTerminalState(): void {
    if (!this.state || this.completeEmitted) return;
    this.completeEmitted = true;
    this.stopTimer();
    this.cancelActiveDrag();
    this.clearTapSelection();
    this.setItemsInteractive(false);

    const won = this.state.status === 'won';
    this.soundManager.play(won ? 'win' : 'lose');

    EventBus.emit('level1-complete', {
      won,
      reason: this.state.endReason ?? 'timeout',
      score: this.state.score,
      stars: this.state.stars,
      timeRemaining: this.state.timeRemaining,
      sortedCount: this.state.sortedCount,
    });
  }

  private emitHudState(): void {
    if (!this.state) return;
    const snapshot: Level1HudSnapshot = {
      status: this.state.status,
      score: this.state.score,
      lives: this.state.lives,
      timeRemaining: this.state.timeRemaining,
      sortedCount: this.state.sortedCount,
      totalItems: this.state.totalItems,
      activeItemIds: this.state.activeSlots.filter((id): id is WasteItemId => id !== null),
    };
    EventBus.emit('level1-state', snapshot);
  }

  private setItemsInteractive(enabled: boolean): void {
    for (const entry of this.activeItems.values()) {
      if (enabled) {
        entry.container.setInteractive({
          hitArea: new Phaser.Geom.Rectangle(0, 0, ITEM_HIT_SIZE, ITEM_HIT_SIZE),
          hitAreaCallback: Phaser.Geom.Rectangle.Contains,
          draggable: true,
          useHandCursor: true,
        });
        this.input.setDraggable(entry.container);
      } else {
        entry.container.disableInteractive();
      }
    }
  }

  private clearAllItems(): void {
    for (const entry of this.activeItems.values()) {
      this.tweens.killTweensOf(entry.container);
      this.tweens.killTweensOf(entry.selectionRing);
      entry.container.destroy();
    }
    this.activeItems.clear();
    this.selectedItemId = null;
    this.activeDragPointerId = null;
    this.activeDragItemId = null;
  }

  private stopTimer(): void {
    if (this.timerEvent) {
      this.timerEvent.remove(false);
      this.timerEvent = null;
    }
  }

  private cleanup(): void {
    this.stopTimer();
    this.cancelUnniPoseTimer();
    this.clearAllItems();
    this.bins.clear();
    this.cloudsLayer = null;
    this.unniSprite = null;
    this.state = null;
    this.completeEmitted = false;
    this.removeWindowUnlockListener?.();
    this.removeWindowUnlockListener = null;
    for (const off of this.unsubscribes) {
      off();
    }
    this.unsubscribes = [];
  }
}
