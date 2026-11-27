import type { TranslationKey } from './i18n';

export type BinId = 'biodegradable' | 'plastic' | 'ewaste_hazardous' | 'glass_metal';

export type WasteItemId =
  | 'banana_peel'
  | 'veg_scraps'
  | 'dry_leaves'
  | 'pet_bottle'
  | 'chip_wrapper'
  | 'milk_packet'
  | 'aa_battery'
  | 'medicine_strip'
  | 'glass_jar'
  | 'tin_can';

export interface BinDefinition {
  readonly id: BinId;
  readonly labelKey: TranslationKey;
  readonly textureKey: string;
  readonly accentHex: string;
}

export interface WasteItemDefinition {
  readonly id: WasteItemId;
  readonly correctBin: BinId;
  readonly nameKey: TranslationKey;
  readonly hintKey: TranslationKey;
  readonly textureKey: string;
  readonly isChildSafetySensitive: boolean;
}

export const BINS: readonly BinDefinition[] = [
  {
    id: 'biodegradable',
    labelKey: 'bin.biodegradable.label',
    textureKey: 'bin_biodegradable',
    accentHex: '#2e8b57',
  },
  {
    id: 'plastic',
    labelKey: 'bin.plastic.label',
    textureKey: 'bin_plastic',
    accentHex: '#1e88e5',
  },
  {
    id: 'ewaste_hazardous',
    labelKey: 'bin.ewaste_hazardous.label',
    textureKey: 'bin_ewaste_hazardous',
    accentHex: '#d93829',
  },
  {
    id: 'glass_metal',
    labelKey: 'bin.glass_metal.label',
    textureKey: 'bin_glass_metal',
    accentHex: '#e0a800',
  },
] as const;

export const WASTE_ITEMS: readonly WasteItemDefinition[] = [
  {
    id: 'banana_peel',
    correctBin: 'biodegradable',
    nameKey: 'item.banana_peel.name',
    hintKey: 'item.banana_peel.hint',
    textureKey: 'item_banana_peel',
    isChildSafetySensitive: false,
  },
  {
    id: 'veg_scraps',
    correctBin: 'biodegradable',
    nameKey: 'item.veg_scraps.name',
    hintKey: 'item.veg_scraps.hint',
    textureKey: 'item_veg_scraps',
    isChildSafetySensitive: false,
  },
  {
    id: 'dry_leaves',
    correctBin: 'biodegradable',
    nameKey: 'item.dry_leaves.name',
    hintKey: 'item.dry_leaves.hint',
    textureKey: 'item_dry_leaves',
    isChildSafetySensitive: false,
  },
  {
    id: 'pet_bottle',
    correctBin: 'plastic',
    nameKey: 'item.pet_bottle.name',
    hintKey: 'item.pet_bottle.hint',
    textureKey: 'item_pet_bottle',
    isChildSafetySensitive: false,
  },
  {
    id: 'chip_wrapper',
    correctBin: 'plastic',
    nameKey: 'item.chip_wrapper.name',
    hintKey: 'item.chip_wrapper.hint',
    textureKey: 'item_chip_wrapper',
    isChildSafetySensitive: false,
  },
  {
    id: 'milk_packet',
    correctBin: 'plastic',
    nameKey: 'item.milk_packet.name',
    hintKey: 'item.milk_packet.hint',
    textureKey: 'item_milk_packet',
    isChildSafetySensitive: false,
  },
  {
    id: 'aa_battery',
    correctBin: 'ewaste_hazardous',
    nameKey: 'item.aa_battery.name',
    hintKey: 'item.aa_battery.hint',
    textureKey: 'item_aa_battery',
    isChildSafetySensitive: true,
  },
  {
    id: 'medicine_strip',
    correctBin: 'ewaste_hazardous',
    nameKey: 'item.medicine_strip.name',
    hintKey: 'item.medicine_strip.hint',
    textureKey: 'item_medicine_strip',
    isChildSafetySensitive: true,
  },
  {
    id: 'glass_jar',
    correctBin: 'glass_metal',
    nameKey: 'item.glass_jar.name',
    hintKey: 'item.glass_jar.hint',
    textureKey: 'item_glass_jar',
    isChildSafetySensitive: true,
  },
  {
    id: 'tin_can',
    correctBin: 'glass_metal',
    nameKey: 'item.tin_can.name',
    hintKey: 'item.tin_can.hint',
    textureKey: 'item_tin_can',
    isChildSafetySensitive: false,
  },
] as const;

const BIN_BY_ID: Readonly<Record<BinId, BinDefinition>> = Object.fromEntries(
  BINS.map((bin) => [bin.id, bin]),
) as Record<BinId, BinDefinition>;

const ITEM_BY_ID: Readonly<Record<WasteItemId, WasteItemDefinition>> = Object.fromEntries(
  WASTE_ITEMS.map((item) => [item.id, item]),
) as Record<WasteItemId, WasteItemDefinition>;

export function getBin(binId: BinId): BinDefinition {
  return BIN_BY_ID[binId];
}

export function getWasteItem(itemId: WasteItemId): WasteItemDefinition {
  return ITEM_BY_ID[itemId];
}

export function classifyWaste(itemId: WasteItemId, targetBinId: BinId): boolean {
  return ITEM_BY_ID[itemId].correctBin === targetBinId;
}
