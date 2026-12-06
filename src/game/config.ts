import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { Level1Scene } from './scenes/Level1Scene';
import { Level2Scene } from './scenes/Level2Scene';
import { Level3Scene } from './scenes/Level3Scene';
import { Level4Scene } from './scenes/Level4Scene';
import { Level5Scene } from './scenes/Level5Scene';
import { clampDpr } from './systems/viewportLayout';

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export function getRenderDpr(): number {
  if (typeof window === 'undefined') {
    return 1;
  }
  return clampDpr(window.devicePixelRatio);
}

export function createGameConfig(parent: HTMLElement): Phaser.Types.Core.GameConfig {
  const dpr = getRenderDpr();
  const cssWidth = parent.clientWidth > 0 ? parent.clientWidth : GAME_WIDTH;
  const cssHeight = parent.clientHeight > 0 ? parent.clientHeight : GAME_HEIGHT;

  return {
    type: Phaser.AUTO,
    parent,
    width: Math.round(cssWidth * dpr),
    height: Math.round(cssHeight * dpr),
    backgroundColor: '#87d3f8',
    scale: {
      mode: Phaser.Scale.NONE,
      zoom: 1 / dpr,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    input: {
      activePointers: 3,
    },
    render: {
      antialias: true,
      pixelArt: false,
      roundPixels: false,
    },
    scene: [BootScene, Level1Scene, Level2Scene, Level3Scene, Level4Scene, Level5Scene],
  };
}
