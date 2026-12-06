import { describe, expect, it } from 'vitest';
import { t } from '../i18n';
import {
  LEVEL4_BINS,
  LEVEL4_ITEMS,
  LEVEL4_ROOMS,
  getLevel4Bin,
  getLevel4Item,
  getLevel4ItemsForRoom,
  getLevel4Room,
} from '../level4Data';

describe('level4Data', () => {
  it('defines 3 Kerala house rooms (kitchen, bedroom, bathroom), 5 named bins, and 9 items', () => {
    expect(LEVEL4_ROOMS.map((r) => r.id)).toEqual(['kitchen', 'bedroom', 'bathroom']);
    expect(LEVEL4_BINS).toHaveLength(5);
    expect(LEVEL4_ITEMS).toHaveLength(9);

    for (const room of LEVEL4_ROOMS) {
      expect(getLevel4Room(room.id)).toBe(room);
      expect(getLevel4ItemsForRoom(room.id)).toHaveLength(3);
      expect(t(room.nameKey).length).toBeGreaterThan(0);
      expect(t(room.promptKey, { item: 'Test' }).length).toBeGreaterThan(0);
    }

    for (const bin of LEVEL4_BINS) {
      expect(getLevel4Bin(bin.id)).toBe(bin);
      expect(t(bin.labelKey).length).toBeGreaterThan(0);
      expect(t(bin.shortKey).length).toBeGreaterThan(0);
    }
  });

  it('covers kitchen organics/dry recyclables, bedroom e-waste, separate bathroom sanitary stream, and child-safe adult/sealed handling', () => {
    const kitchenItems = getLevel4ItemsForRoom('kitchen');
    expect(kitchenItems.some((i) => i.correctBin === 'biodegradable')).toBe(true);
    expect(kitchenItems.some((i) => i.correctBin === 'dry_recyclable')).toBe(true);
    expect(kitchenItems.some((i) => i.correctBin === 'ask_adult')).toBe(true);

    const bedroomItems = getLevel4ItemsForRoom('bedroom');
    expect(bedroomItems.some((i) => i.correctBin === 'ewaste_safe')).toBe(true);
    expect(bedroomItems.some((i) => i.correctBin === 'ask_adult')).toBe(true);

    const bathroomItems = getLevel4ItemsForRoom('bathroom');
    expect(bathroomItems.some((i) => i.correctBin === 'sanitary_sealed')).toBe(true);
    expect(bathroomItems.some((i) => i.correctBin === 'ask_adult')).toBe(true);

    // Every item's i18n copy must resolve cleanly and never advise bare-hand handling of dangerous/sanitary items
    for (const item of LEVEL4_ITEMS) {
      expect(getLevel4Item(item.id)).toBe(item);
      const name = t(item.nameKey);
      const help = t(item.helpKey);
      const praise = t(item.praiseKey);
      const wrong = t(item.wrongKey, { bin: 'Biodegradable' });

      expect(name.length).toBeGreaterThan(0);
      expect(help.length).toBeGreaterThan(0);
      expect(praise.length).toBeGreaterThan(0);
      expect(wrong.length).toBeGreaterThan(0);

      if (item.requiresSafeHandling) {
        const combined = `${help} ${praise} ${wrong}`.toLowerCase();
        expect(combined).not.toContain('pick up with bare hands');
        expect(combined).not.toContain('touch with bare hands to');
        expect(
          combined.includes('adult') || combined.includes('sealed') || combined.includes('wrapped'),
        ).toBe(true);
      }
    }
  });
});
