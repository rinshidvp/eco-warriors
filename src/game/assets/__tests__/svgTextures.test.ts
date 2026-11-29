import { describe, expect, it } from 'vitest';
import {
  LEVEL2_SVG_TEXTURES,
  LEVEL2_TEXTURE_KEYS,
  toLevel2SvgDataUri,
  type Level2TextureKey,
} from '../level2SvgTextures';
import { SVG_TEXTURES, toSvgDataUri, type TextureKey } from '../svgTextures';
import { BINS, WASTE_ITEMS } from '../../systems/wasteData';

describe('svgTextures', () => {
  it('registers valid SVG markup for every bin, waste item, Unni Kuttan pose, and star particle', () => {
    const requiredKeys: TextureKey[] = [
      ...(BINS.map((b) => b.textureKey) as TextureKey[]),
      ...(WASTE_ITEMS.map((i) => i.textureKey) as TextureKey[]),
      'unni_idle',
      'unni_happy',
      'unni_thinking',
      'unni_oops',
      'particle_star',
    ];

    for (const key of requiredKeys) {
      const svg = SVG_TEXTURES[key];
      expect(svg, `Missing SVG for ${key}`).toBeTruthy();
      expect(svg.trim().startsWith('<svg')).toBe(true);
      expect(svg.trim().endsWith('</svg>')).toBe(true);
    }
  });

  it('encodes SVG markup into a valid data URI', () => {
    const uri = toSvgDataUri('particle_star');
    expect(uri.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);
    expect(uri).toContain('%3Csvg');
  });

  it('registers all 18 Level 2 SVG frames, parallax layers, landmarks, and finish arch', () => {
    const expectedKeys: Level2TextureKey[] = [
      'l2_unni_run_0',
      'l2_unni_run_1',
      'l2_unni_run_2',
      'l2_unni_run_3',
      'l2_unni_run_4',
      'l2_unni_run_5',
      'l2_rival_scooter_0',
      'l2_rival_scooter_1',
      'l2_rival_scooter_2',
      'l2_rival_scooter_3',
      'l2_bg_hills',
      'l2_bg_roadside',
      'l2_road_tile',
      'l2_stop_home',
      'l2_stop_bus',
      'l2_stop_school',
      'l2_stop_swap_shop',
      'l2_finish_arch',
    ];

    expect(LEVEL2_TEXTURE_KEYS).toHaveLength(18);
    for (const key of expectedKeys) {
      const svg = LEVEL2_SVG_TEXTURES[key];
      expect(svg, `Missing Level 2 SVG for ${key}`).toBeTruthy();
      expect(svg.trim().startsWith('<svg')).toBe(true);
      expect(svg.trim().endsWith('</svg>')).toBe(true);
      expect(toLevel2SvgDataUri(key).startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);
    }
  });
});
