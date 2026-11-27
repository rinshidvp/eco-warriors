import Phaser from 'phaser';
import { toSvgDataUri, type TextureKey } from '../assets/svgTextures';
import { BINS, WASTE_ITEMS } from '../systems/wasteData';

const PNG_ASSET_PATHS: ReadonlyArray<readonly [string, string]> = [
  ['bg_sky', 'assets/backgrounds/bg_sky.png'],
  ['bg_clouds', 'assets/backgrounds/bg_clouds.png'],
  ['bg_trees_mid', 'assets/backgrounds/bg_trees_mid.png'],
  ['bg_grass_ground', 'assets/backgrounds/bg_grass_ground.png'],
  ['unni_idle', 'assets/characters/unni_idle.png'],
  ['unni_happy', 'assets/characters/unni_happy.png'],
  ['unni_thinking', 'assets/characters/unni_thinking.png'],
  ['unni_oops', 'assets/characters/unni_oops.png'],
  ['bin_biodegradable', 'assets/bins/bin_biodegradable.png'],
  ['bin_plastic', 'assets/bins/bin_plastic.png'],
  ['bin_ewaste_hazardous', 'assets/bins/bin_ewaste_hazardous.png'],
  ['bin_glass_metal', 'assets/bins/bin_glass_metal.png'],
  ['item_banana_peel', 'assets/items/item_banana_peel.png'],
  ['item_veg_scraps', 'assets/items/item_veg_scraps.png'],
  ['item_dry_leaves', 'assets/items/item_dry_leaves.png'],
  ['item_pet_bottle', 'assets/items/item_plastic_bottle.png'],
  ['item_chip_wrapper', 'assets/items/item_chip_wrapper.png'],
  ['item_aa_battery', 'assets/items/item_aa_battery.png'],
  ['item_medicine_strip', 'assets/items/item_medicine_strip.png'],
  ['item_glass_jar', 'assets/items/item_glass_jar.png'],
  ['item_tin_can', 'assets/items/item_tin_can.png'],
];

const SVG_PRIMARY_KEYS: readonly TextureKey[] = ['item_milk_packet', 'particle_star'];

export class BootScene extends Phaser.Scene {
  static readonly KEY = 'BootScene';

  constructor() {
    super(BootScene.KEY);
  }

  preload(): void {
    for (const [key, path] of PNG_ASSET_PATHS) {
      this.load.image(key, path);
    }
    for (const key of SVG_PRIMARY_KEYS) {
      this.load.image(key, toSvgDataUri(key));
    }
  }

  create(): void {
    this.ensureFallbackTextures();
    this.scene.start('Level1Scene');
  }

  private ensureFallbackTextures(): void {
    for (const bin of BINS) {
      if (this.textures.exists(bin.textureKey)) continue;
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      const color = Phaser.Display.Color.HexStringToColor(bin.accentHex).color;
      g.fillStyle(color, 1);
      g.fillRoundedRect(10, 20, 160, 180, 18);
      g.generateTexture(bin.textureKey, 180, 220);
      g.destroy();
    }

    for (const item of WASTE_ITEMS) {
      if (this.textures.exists(item.textureKey)) continue;
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(56, 56, 44);
      g.generateTexture(item.textureKey, 112, 112);
      g.destroy();
    }

    if (!this.textures.exists('particle_star')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xffd54f, 1);
      g.fillCircle(12, 12, 10);
      g.generateTexture('particle_star', 24, 24);
      g.destroy();
    }
  }
}
