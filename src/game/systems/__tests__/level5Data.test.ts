import { describe, expect, it } from 'vitest';
import { t } from '../i18n';
import {
  LEVEL5_ACTIONS,
  LEVEL5_ITEMS,
  LEVEL5_WAVES,
  getLevel5Action,
  getLevel5Item,
  getLevel5ItemsForWave,
  getLevel5Wave,
} from '../level5Data';

describe('level5Data', () => {
  it('defines 3 escalating waves, 5 named actions, and 9 village items', () => {
    expect(LEVEL5_WAVES.map((w) => w.id)).toEqual(['wave1', 'wave2', 'wave3']);
    expect(LEVEL5_WAVES[0]!.wrongBoost).toBeLessThan(LEVEL5_WAVES[1]!.wrongBoost);
    expect(LEVEL5_WAVES[1]!.wrongBoost).toBeLessThan(LEVEL5_WAVES[2]!.wrongBoost);
    expect(LEVEL5_ACTIONS).toHaveLength(5);
    expect(LEVEL5_ITEMS).toHaveLength(9);

    for (const wave of LEVEL5_WAVES) {
      expect(getLevel5Wave(wave.id)).toBe(wave);
      expect(getLevel5ItemsForWave(wave.id)).toHaveLength(3);
      expect(t(wave.nameKey).length).toBeGreaterThan(0);
      expect(t(wave.promptKey, { item: 'Test Item' }).length).toBeGreaterThan(0);
    }

    for (const action of LEVEL5_ACTIONS) {
      expect(getLevel5Action(action.id)).toBe(action);
      expect(t(action.labelKey).length).toBeGreaterThan(0);
      expect(t(action.shortKey).length).toBeGreaterThan(0);
    }
  });

  it('teaches reduce, reuse, clean & dry segregation, compost, and ask-an-adult hazardous safety without bare-handed handling or literal combat', () => {
    const actionsUsed = new Set(LEVEL5_ITEMS.map((i) => i.correctAction));
    expect(actionsUsed.has('reduce_refuse')).toBe(true);
    expect(actionsUsed.has('reuse_refill')).toBe(true);
    expect(actionsUsed.has('clean_dry_plastic')).toBe(true);
    expect(actionsUsed.has('biodegradable')).toBe(true);
    expect(actionsUsed.has('ask_adult_hazard')).toBe(true);

    for (const item of LEVEL5_ITEMS) {
      expect(getLevel5Item(item.id)).toBe(item);
      const name = t(item.nameKey);
      const help = t(item.helpKey);
      const praise = t(item.praiseKey);
      const wrong = t(item.wrongKey, { action: 'Biodegradable' });

      expect(name.length).toBeGreaterThan(0);
      expect(help.length).toBeGreaterThan(0);
      expect(praise.length).toBeGreaterThan(0);
      expect(wrong.length).toBeGreaterThan(0);

      const combined = `${name} ${help} ${praise} ${wrong}`.toLowerCase();
      // Never encourage literal combat or violence
      expect(combined).not.toMatch(/\b(punch|kick|shoot|stab|kill|weapon|sword|blast)\b/);

      // Clean dry plastic items explicitly teach rinse/clean & dry
      if (item.correctAction === 'clean_dry_plastic') {
        expect(combined).toContain('dry');
        expect(combined.includes('rinse') || combined.includes('clean')).toBe(true);
      }

      // Hazardous items explicitly teach asking an adult and never bare-handed handling
      if (item.requiresAdultHazardSafety) {
        expect(item.correctAction).toBe('ask_adult_hazard');
        expect(combined).toContain('adult');
        expect(combined).not.toContain('pick up with bare hands');
      }
    }
  });
});
