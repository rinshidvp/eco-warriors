export const MAX_RENDER_DPR = 2;
export const BLEED_MARGIN_PX = 64;
export const DEFAULT_LOGICAL_WIDTH = 1280;
export const DEFAULT_LOGICAL_HEIGHT = 720;

export interface PlayfieldCameraLayout {
  readonly zoom: number;
  readonly viewWidth: number;
  readonly viewHeight: number;
  readonly centerX: number;
  readonly centerY: number;
}

export function clampDpr(rawDpr?: number): number {
  if (typeof rawDpr !== 'number' || !Number.isFinite(rawDpr) || rawDpr <= 0) {
    return 1;
  }
  return Math.min(MAX_RENDER_DPR, Math.max(1, rawDpr));
}

function toPositiveNumber(value: number, fallback: number): number {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export function computePlayfieldCamera(
  viewportWidth: number,
  viewportHeight: number,
  logicalWidth = DEFAULT_LOGICAL_WIDTH,
  logicalHeight = DEFAULT_LOGICAL_HEIGHT,
): PlayfieldCameraLayout {
  const safeLogicalWidth = toPositiveNumber(logicalWidth, DEFAULT_LOGICAL_WIDTH);
  const safeLogicalHeight = toPositiveNumber(logicalHeight, DEFAULT_LOGICAL_HEIGHT);

  const safeViewportWidth = toPositiveNumber(viewportWidth, safeLogicalWidth);
  const safeViewportHeight = toPositiveNumber(viewportHeight, safeLogicalHeight);

  const zoom = Math.min(
    safeViewportWidth / safeLogicalWidth,
    safeViewportHeight / safeLogicalHeight,
  );

  const visibleWorldWidth = safeViewportWidth / zoom;
  const visibleWorldHeight = safeViewportHeight / zoom;

  return {
    zoom,
    viewWidth: Math.max(safeLogicalWidth, visibleWorldWidth) + BLEED_MARGIN_PX,
    viewHeight: Math.max(safeLogicalHeight, visibleWorldHeight) + BLEED_MARGIN_PX,
    centerX: safeLogicalWidth / 2,
    centerY: safeLogicalHeight / 2,
  };
}

export function projectLogicalToViewport(
  lx: number,
  ly: number,
  viewportWidth: number,
  viewportHeight: number,
  logicalWidth = DEFAULT_LOGICAL_WIDTH,
  logicalHeight = DEFAULT_LOGICAL_HEIGHT,
): { x: number; y: number } {
  const safeLogicalWidth = toPositiveNumber(logicalWidth, DEFAULT_LOGICAL_WIDTH);
  const safeLogicalHeight = toPositiveNumber(logicalHeight, DEFAULT_LOGICAL_HEIGHT);
  const safeViewportWidth = toPositiveNumber(viewportWidth, safeLogicalWidth);
  const safeViewportHeight = toPositiveNumber(viewportHeight, safeLogicalHeight);
  const layout = computePlayfieldCamera(
    safeViewportWidth,
    safeViewportHeight,
    safeLogicalWidth,
    safeLogicalHeight,
  );

  return {
    x: safeViewportWidth / 2 + (lx - layout.centerX) * layout.zoom,
    y: safeViewportHeight / 2 + (ly - layout.centerY) * layout.zoom,
  };
}
