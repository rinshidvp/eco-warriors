import { describe, expect, it } from 'vitest';
import { t } from '../i18n';
import { en } from '../i18n/en';
import {
  LEVEL3_BINS,
  LEVEL3_CHOICE_STEPS,
  LEVEL3_TRAIL_ITEMS,
  getLevel3Bin,
  getLevel3ChoiceStep,
  getLevel3TrailItem,
  type Level3StepId,
  type Level3TrailItemId,
} from '../level3Data';
import type { BinId } from '../wasteData';

describe('level3Data catalog', () => {
  it('defines 4 named Kerala bins and 4 trail litter items covering all streams', () => {
    expect(LEVEL3_BINS).toHaveLength(4);
    expect(LEVEL3_BINS.map((b) => b.id)).toEqual([
      'biodegradable',
      'plastic',
      'ewaste_hazardous',
      'glass_metal',
    ]);

    expect(LEVEL3_TRAIL_ITEMS).toHaveLength(4);
    const coveredBins = new Set(LEVEL3_TRAIL_ITEMS.map((item) => item.correctBin));
    expect(coveredBins.size).toBe(4);

    for (const item of LEVEL3_TRAIL_ITEMS) {
      expect(getLevel3TrailItem(item.id)).toBe(item);
      expect(getLevel3Bin(item.correctBin).id).toBe(item.correctBin);
    }
  });

  it('defines 4 choice steps across Scenes 2 and 3, each with 1 correct and 2 wrong options', () => {
    expect(LEVEL3_CHOICE_STEPS.map((s) => s.id)).toEqual([
      'pocket_trail',
      'pocket_bin',
      'compost_mix',
      'compost_harvest',
    ]);

    for (const step of LEVEL3_CHOICE_STEPS) {
      expect(getLevel3ChoiceStep(step.id)).toBe(step);
      const correctCount = step.choices.filter((c) => c.isCorrect).length;
      const wrongCount = step.choices.filter((c) => !c.isCorrect).length;
      expect(correctCount).toBe(1);
      expect(wrongCount).toBe(2);
    }
  });

  it('resolves every Level 3 TranslationKey in en.ts and preserves child-safety rules', () => {
    for (const item of LEVEL3_TRAIL_ITEMS) {
      expect(en[item.nameKey]).toBeTruthy();
      expect(en[item.praiseKey]).toBeTruthy();
      expect(en[item.wrongKey]).toBeTruthy();
    }

    for (const step of LEVEL3_CHOICE_STEPS) {
      expect(t(step.promptKey).trim().length).toBeGreaterThan(0);
      for (const choice of step.choices) {
        expect(t(choice.labelKey).trim().length).toBeGreaterThan(0);
        expect(t(choice.feedbackKey).trim().length).toBeGreaterThan(0);
      }
    }

    // Child-safety check: battery warnings direct children to ask an adult
    const batteryItem = getLevel3TrailItem('aa_battery');
    expect(t(batteryItem.wrongKey, { bin: 'Plastic' }).toLowerCase()).toContain('adult');

    const compostStep = getLevel3ChoiceStep('compost_mix');
    const batteryChoice = compostStep.choices.find((c) => c.id === 'battery_mix');
    expect(batteryChoice).toBeDefined();
    expect(t(batteryChoice!.feedbackKey).toLowerCase()).toContain('adult');
  });

  it('throws on unknown trail item, step, or bin lookups', () => {
    expect(() => getLevel3TrailItem('unknown' as Level3TrailItemId)).toThrow();
    expect(() => getLevel3ChoiceStep('unknown' as Level3StepId)).toThrow();
    expect(() => getLevel3Bin('unknown' as BinId)).toThrow();
  });
});
