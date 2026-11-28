import { describe, expect, it } from 'vitest';
import {
  BLEED_MARGIN_PX,
  MAX_RENDER_DPR,
  clampDpr,
  computePlayfieldCamera,
  projectLogicalToViewport,
} from '../viewportLayout';

describe('viewportLayout', () => {
  describe('clampDpr', () => {
    it('defaults to 1 for missing, non-positive, or non-finite values', () => {
      expect(clampDpr(undefined)).toBe(1);
      expect(clampDpr(0)).toBe(1);
      expect(clampDpr(-2)).toBe(1);
      expect(clampDpr(Number.NaN)).toBe(1);
      expect(clampDpr(Number.POSITIVE_INFINITY)).toBe(1);
    });

    it('preserves valid DPR values between 1 and MAX_RENDER_DPR, floors < 1 to 1, and caps above 2', () => {
      expect(MAX_RENDER_DPR).toBe(2);
      expect(clampDpr(0.5)).toBe(1);
      expect(clampDpr(1)).toBe(1);
      expect(clampDpr(1.5)).toBe(1.5);
      expect(clampDpr(2)).toBe(2);
      expect(clampDpr(3)).toBe(2);
      expect(clampDpr(4)).toBe(2);
    });
  });

  describe('computePlayfieldCamera', () => {
    it('centers 1280x720 at zoom 1 with bleed margin on exact 16:9 desktop viewport', () => {
      const layout = computePlayfieldCamera(1280, 720);

      expect(layout.zoom).toBeCloseTo(1, 5);
      expect(layout.centerX).toBe(640);
      expect(layout.centerY).toBe(360);
      expect(layout.viewWidth).toBeGreaterThanOrEqual(1280 + BLEED_MARGIN_PX);
      expect(layout.viewHeight).toBeGreaterThanOrEqual(720 + BLEED_MARGIN_PX);
    });

    it('computes wide mobile 19.5:9 (844x390) zoom and expanded horizontal world view', () => {
      const layout = computePlayfieldCamera(844, 390);

      expect(layout.zoom).toBeCloseTo(390 / 720, 5);
      expect(layout.centerX).toBe(640);
      expect(layout.centerY).toBe(360);
      // 844 / (390/720) ≈ 1558.15 logical px wide + bleed margin
      expect(layout.viewWidth).toBeGreaterThanOrEqual(1558 + BLEED_MARGIN_PX);
      expect(layout.viewHeight).toBeGreaterThanOrEqual(720 + BLEED_MARGIN_PX);
    });

    it('computes ultra-wide mobile 20:9 (915x412) zoom and expanded horizontal world view', () => {
      const layout = computePlayfieldCamera(915, 412);

      expect(layout.zoom).toBeCloseTo(412 / 720, 5);
      expect(layout.centerX).toBe(640);
      expect(layout.centerY).toBe(360);
      // 915 / (412/720) ≈ 1599.03 logical px wide + bleed margin
      expect(layout.viewWidth).toBeGreaterThanOrEqual(1599 + BLEED_MARGIN_PX);
      expect(layout.viewHeight).toBeGreaterThanOrEqual(720 + BLEED_MARGIN_PX);
    });

    it('computes taller 4:3 (1024x768) zoom and expanded vertical world view', () => {
      const layout = computePlayfieldCamera(1024, 768);

      expect(layout.zoom).toBeCloseTo(1024 / 1280, 5);
      expect(layout.centerX).toBe(640);
      expect(layout.centerY).toBe(360);
      // 768 / 0.8 = 960 logical px tall + bleed margin
      expect(layout.viewWidth).toBeGreaterThanOrEqual(1280 + BLEED_MARGIN_PX);
      expect(layout.viewHeight).toBeGreaterThanOrEqual(960 + BLEED_MARGIN_PX);
    });

    it('falls back safely when transient resize reports zero or invalid dimensions', () => {
      const layout = computePlayfieldCamera(0, -10);

      expect(layout.zoom).toBe(1);
      expect(layout.centerX).toBe(640);
      expect(layout.centerY).toBe(360);
      expect(layout.viewWidth).toBeGreaterThanOrEqual(1280);
      expect(layout.viewHeight).toBeGreaterThanOrEqual(720);
    });
  });

  describe('projectLogicalToViewport', () => {
    it('maps logical coordinates 1:1 with zero bleed offset on exact 16:9 viewport', () => {
      expect(projectLogicalToViewport(0, 0, 1280, 720)).toEqual({ x: 0, y: 0 });
      expect(projectLogicalToViewport(640, 360, 1280, 720)).toEqual({ x: 640, y: 360 });
      expect(projectLogicalToViewport(1280, 720, 1280, 720)).toEqual({ x: 1280, y: 720 });
    });

    it('projects symmetrically into centered safe playfield on 844x390 and 915x412', () => {
      const center844 = projectLogicalToViewport(640, 360, 844, 390);
      expect(center844.x).toBeCloseTo(422, 3);
      expect(center844.y).toBeCloseTo(195, 3);

      const left844 = projectLogicalToViewport(0, 0, 844, 390);
      const right844 = projectLogicalToViewport(1280, 720, 844, 390);
      expect(left844.y).toBeCloseTo(0, 3);
      expect(right844.y).toBeCloseTo(390, 3);
      expect(left844.x).toBeCloseTo(844 - right844.x, 3);
      expect(left844.x).toBeCloseTo(75.333, 2);

      const left915 = projectLogicalToViewport(0, 0, 915, 412);
      const right915 = projectLogicalToViewport(1280, 720, 915, 412);
      expect(left915.x).toBeCloseTo(915 - right915.x, 3);
      expect(left915.x).toBeCloseTo(91.278, 2);
    });
  });
});
