import { describe, expect, it } from 'vitest';
import { t } from '../i18n';
import { en } from '../i18n/en';
import { LEVEL2_STOPS, getLevel2Stop, type Level2StopId } from '../level2Data';

describe('level2Data catalog', () => {
  it('defines exactly 7 stops in canonical daily-journey order', () => {
    expect(LEVEL2_STOPS).toHaveLength(7);
    expect(LEVEL2_STOPS.map((s) => s.id)).toEqual([
      'brushing_tap',
      'breakfast_waste',
      'bus_wrapper',
      'midday_meal',
      'paper_boats',
      'faded_dress',
      'swap_shop_donate',
    ]);
    expect(LEVEL2_STOPS.map((s) => s.order)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('gives every stop 1 eco-friendly choice and 1 wasteful choice', () => {
    for (const stop of LEVEL2_STOPS) {
      expect(stop.ecoChoice.id).toBe('eco');
      expect(stop.ecoChoice.isCorrect).toBe(true);
      expect(stop.ecoChoice.icon.trim().length).toBeGreaterThan(0);

      expect(stop.wastefulChoice.id).toBe('wasteful');
      expect(stop.wastefulChoice.isCorrect).toBe(false);
      expect(stop.wastefulChoice.icon.trim().length).toBeGreaterThan(0);

      expect(getLevel2Stop(stop.id)).toBe(stop);
    }
  });

  it('resolves every TranslationKey in en.ts to non-empty copy', () => {
    for (const stop of LEVEL2_STOPS) {
      const keys = [
        stop.settingKey,
        stop.promptKey,
        stop.ecoChoice.labelKey,
        stop.wastefulChoice.labelKey,
        stop.praiseKey,
        stop.ecoTipKey,
      ];
      for (const key of keys) {
        expect(en[key]).toBeTruthy();
        expect(t(key).trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('throws when looking up an unknown stop id', () => {
    expect(() => getLevel2Stop('unknown_stop' as Level2StopId)).toThrow();
  });
});
