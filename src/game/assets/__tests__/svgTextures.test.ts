import { describe, expect, it } from 'vitest';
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
});
