import { describe, expect, it } from 'vitest';
import { BINS, WASTE_ITEMS, classifyWaste, getBin, getWasteItem, type BinId } from '../wasteData';
import { en } from '../i18n/en';

describe('wasteData', () => {
  it('defines exactly 4 Kerala gameplay bins', () => {
    expect(BINS).toHaveLength(4);
    expect(BINS.map((b) => b.id)).toEqual([
      'biodegradable',
      'plastic',
      'ewaste_hazardous',
      'glass_metal',
    ]);
  });

  it('defines exactly 10 waste items mapped to valid bins', () => {
    expect(WASTE_ITEMS).toHaveLength(10);
    const validBinIds = new Set(BINS.map((b) => b.id));
    for (const item of WASTE_ITEMS) {
      expect(validBinIds.has(item.correctBin)).toBe(true);
      expect(getWasteItem(item.id)).toEqual(item);
      expect(getBin(item.correctBin).id).toBe(item.correctBin);
    }
  });

  it('references only valid TranslationKeys present in en.ts', () => {
    for (const bin of BINS) {
      expect(en[bin.labelKey]).toBeTruthy();
    }
    for (const item of WASTE_ITEMS) {
      expect(en[item.nameKey]).toBeTruthy();
      expect(en[item.hintKey]).toBeTruthy();
    }
  });

  it('flags exactly aa_battery, medicine_strip, and glass_jar as child-safety sensitive', () => {
    const sensitiveIds = WASTE_ITEMS.filter((i) => i.isChildSafetySensitive).map((i) => i.id);
    expect(sensitiveIds.sort()).toEqual(['aa_battery', 'glass_jar', 'medicine_strip']);
  });

  it('classifies every item as true only for its matching bin', () => {
    const allBins: BinId[] = ['biodegradable', 'plastic', 'ewaste_hazardous', 'glass_metal'];
    for (const item of WASTE_ITEMS) {
      for (const binId of allBins) {
        expect(classifyWaste(item.id, binId)).toBe(binId === item.correctBin);
      }
    }
  });
});
