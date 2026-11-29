import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, getRenderDpr } from '../config';
import { computePlayfieldCamera, type PlayfieldCameraLayout } from '../systems/viewportLayout';

/**
 * Attaches HiDPI DPR scaling, ResizeObserver, orientationchange, and visualViewport sync
 * to a Phaser Scene. Returns an idempotent detach() callback for SHUTDOWN cleanup.
 */
export function attachViewportSync(
  scene: Phaser.Scene,
  onLayout: (layout: PlayfieldCameraLayout, dpr: number) => void,
): () => void {
  let detached = false;
  let orientationTimer: number | null = null;
  let resizeObserver: ResizeObserver | null = null;

  const applyCameraAndLayout = (width: number, height: number, dpr: number) => {
    if (detached) return;
    const layout = computePlayfieldCamera(width, height, GAME_WIDTH, GAME_HEIGHT);
    const cam = scene.cameras?.main;
    if (cam) {
      cam.setZoom(layout.zoom);
      cam.centerOn(layout.centerX, layout.centerY);
    }
    onLayout(layout, dpr);
  };

  const syncScaleToParent = () => {
    if (detached) return;
    const parent = scene.scale.parent;
    const cssWidth =
      parent && parent.clientWidth > 0
        ? parent.clientWidth
        : typeof window !== 'undefined' && window.innerWidth > 0
          ? window.innerWidth
          : GAME_WIDTH;
    const cssHeight =
      parent && parent.clientHeight > 0
        ? parent.clientHeight
        : typeof window !== 'undefined' && window.innerHeight > 0
          ? window.innerHeight
          : GAME_HEIGHT;

    const dpr = getRenderDpr();
    const targetWidth = Math.round(cssWidth * dpr);
    const targetHeight = Math.round(cssHeight * dpr);
    const targetZoom = 1 / dpr;

    if (Math.abs(scene.scale.zoom - targetZoom) > 1e-4) {
      scene.scale.setZoom(targetZoom);
    }
    if (scene.scale.width !== targetWidth || scene.scale.height !== targetHeight) {
      scene.scale.resize(targetWidth, targetHeight);
    }
    if (scene.game.canvas) {
      scene.game.canvas.style.width = `${cssWidth}px`;
      scene.game.canvas.style.height = `${cssHeight}px`;
    }
    scene.scale.updateBounds();
    applyCameraAndLayout(scene.scale.width, scene.scale.height, dpr);
  };

  const handleScaleResize = (gameSize: Phaser.Structs.Size) => {
    applyCameraAndLayout(gameSize.width, gameSize.height, getRenderDpr());
  };

  // Initial sync
  syncScaleToParent();

  scene.scale.on('resize', handleScaleResize);

  if (typeof ResizeObserver !== 'undefined' && scene.scale.parent) {
    resizeObserver = new ResizeObserver(() => {
      syncScaleToParent();
    });
    resizeObserver.observe(scene.scale.parent);
  }

  let removeWindowListeners: (() => void) | null = null;
  if (typeof window !== 'undefined') {
    const onWindowResize = () => {
      syncScaleToParent();
    };
    const onOrientationChange = () => {
      syncScaleToParent();
      if (orientationTimer !== null) {
        window.clearTimeout(orientationTimer);
      }
      orientationTimer = window.setTimeout(() => {
        orientationTimer = null;
        syncScaleToParent();
      }, 150);
    };
    window.addEventListener('resize', onWindowResize, { passive: true });
    window.addEventListener('orientationchange', onOrientationChange, { passive: true });
    window.visualViewport?.addEventListener('resize', onWindowResize, { passive: true });

    removeWindowListeners = () => {
      window.removeEventListener('resize', onWindowResize);
      window.removeEventListener('orientationchange', onOrientationChange);
      window.visualViewport?.removeEventListener('resize', onWindowResize);
    };
  }

  return () => {
    if (detached) return;
    detached = true;
    scene.scale.off('resize', handleScaleResize);
    resizeObserver?.disconnect();
    resizeObserver = null;
    removeWindowListeners?.();
    removeWindowListeners = null;
    if (orientationTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(orientationTimer);
      orientationTimer = null;
    }
  };
}
