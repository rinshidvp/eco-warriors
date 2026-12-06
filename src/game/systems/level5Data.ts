import type { TranslationKey } from './i18n';

export type Level5WaveId = 'wave1' | 'wave2' | 'wave3';

export type Level5ActionId =
  | 'reduce_refuse'
  | 'reuse_refill'
  | 'clean_dry_plastic'
  | 'biodegradable'
  | 'ask_adult_hazard';

export type Level5ItemId =
  | 'carry_bag_offer'
  | 'rinsed_pet_bottles'
  | 'glass_pickle_jar'
  | 'dried_milk_packet'
  | 'banana_leaf_scraps'
  | 'steel_flask_refill'
  | 'single_use_cutlery'
  | 'cracked_cfl_bulb'
  | 'expired_blister_pack';

export interface Level5WaveDef {
  readonly id: Level5WaveId;
  readonly order: 1 | 2 | 3;
  readonly nameKey: TranslationKey;
  readonly promptKey: TranslationKey;
  readonly wrongBoost: number;
  readonly icon: string;
}

export interface Level5ActionDef {
  readonly id: Level5ActionId;
  readonly labelKey: TranslationKey;
  readonly shortKey: TranslationKey;
  readonly icon: string;
  readonly accentHex: string;
}

export interface Level5ItemDef {
  readonly id: Level5ItemId;
  readonly waveId: Level5WaveId;
  readonly correctAction: Level5ActionId;
  readonly nameKey: TranslationKey;
  readonly helpKey: TranslationKey;
  readonly praiseKey: TranslationKey;
  readonly wrongKey: TranslationKey;
  readonly textureKey:
    | 'l5_item_carry_bag'
    | 'l5_item_pet_bottles'
    | 'l5_item_glass_jar'
    | 'l5_item_milk_packet'
    | 'l5_item_banana_leaf'
    | 'l5_item_steel_flask'
    | 'l5_item_cutlery'
    | 'l5_item_cfl_bulb'
    | 'l5_item_blister_pack';
  readonly icon: string;
  readonly requiresAdultHazardSafety?: boolean;
}

export const LEVEL5_WAVES: readonly Level5WaveDef[] = [
  {
    id: 'wave1',
    order: 1,
    nameKey: 'level5.wave.wave1.name',
    promptKey: 'level5.wave.wave1.prompt',
    wrongBoost: 14,
    icon: '🏪',
  },
  {
    id: 'wave2',
    order: 2,
    nameKey: 'level5.wave.wave2.name',
    promptKey: 'level5.wave.wave2.prompt',
    wrongBoost: 16,
    icon: '🌴',
  },
  {
    id: 'wave3',
    order: 3,
    nameKey: 'level5.wave.wave3.name',
    promptKey: 'level5.wave.wave3.prompt',
    wrongBoost: 18,
    icon: '🏡',
  },
] as const;

export const LEVEL5_ACTIONS: readonly Level5ActionDef[] = [
  {
    id: 'reduce_refuse',
    labelKey: 'level5.action.reduce_refuse.label',
    shortKey: 'level5.action.reduce_refuse.short',
    icon: '✋',
    accentHex: '#00897b',
  },
  {
    id: 'reuse_refill',
    labelKey: 'level5.action.reuse_refill.label',
    shortKey: 'level5.action.reuse_refill.short',
    icon: '🔄',
    accentHex: '#1e88e5',
  },
  {
    id: 'clean_dry_plastic',
    labelKey: 'level5.action.clean_dry_plastic.label',
    shortKey: 'level5.action.clean_dry_plastic.short',
    icon: '♻️',
    accentHex: '#2e8b57',
  },
  {
    id: 'biodegradable',
    labelKey: 'level5.action.biodegradable.label',
    shortKey: 'level5.action.biodegradable.short',
    icon: '🌱',
    accentHex: '#689f38',
  },
  {
    id: 'ask_adult_hazard',
    labelKey: 'level5.action.ask_adult_hazard.label',
    shortKey: 'level5.action.ask_adult_hazard.short',
    icon: '🧑‍🏫',
    accentHex: '#d84315',
  },
] as const;

export const LEVEL5_ITEMS: readonly Level5ItemDef[] = [
  // Wave 1: Market Lane
  {
    id: 'carry_bag_offer',
    waveId: 'wave1',
    correctAction: 'reduce_refuse',
    nameKey: 'level5.item.carry_bag_offer.name',
    helpKey: 'level5.item.carry_bag_offer.help',
    praiseKey: 'level5.item.carry_bag_offer.praise',
    wrongKey: 'level5.item.carry_bag_offer.wrong',
    textureKey: 'l5_item_carry_bag',
    icon: '🛍️',
  },
  {
    id: 'rinsed_pet_bottles',
    waveId: 'wave1',
    correctAction: 'clean_dry_plastic',
    nameKey: 'level5.item.rinsed_pet_bottles.name',
    helpKey: 'level5.item.rinsed_pet_bottles.help',
    praiseKey: 'level5.item.rinsed_pet_bottles.praise',
    wrongKey: 'level5.item.rinsed_pet_bottles.wrong',
    textureKey: 'l5_item_pet_bottles',
    icon: '🧴',
  },
  {
    id: 'glass_pickle_jar',
    waveId: 'wave1',
    correctAction: 'reuse_refill',
    nameKey: 'level5.item.glass_pickle_jar.name',
    helpKey: 'level5.item.glass_pickle_jar.help',
    praiseKey: 'level5.item.glass_pickle_jar.praise',
    wrongKey: 'level5.item.glass_pickle_jar.wrong',
    textureKey: 'l5_item_glass_jar',
    icon: '🫙',
  },

  // Wave 2: School & Canal Road
  {
    id: 'dried_milk_packet',
    waveId: 'wave2',
    correctAction: 'clean_dry_plastic',
    nameKey: 'level5.item.dried_milk_packet.name',
    helpKey: 'level5.item.dried_milk_packet.help',
    praiseKey: 'level5.item.dried_milk_packet.praise',
    wrongKey: 'level5.item.dried_milk_packet.wrong',
    textureKey: 'l5_item_milk_packet',
    icon: '🥛',
  },
  {
    id: 'banana_leaf_scraps',
    waveId: 'wave2',
    correctAction: 'biodegradable',
    nameKey: 'level5.item.banana_leaf_scraps.name',
    helpKey: 'level5.item.banana_leaf_scraps.help',
    praiseKey: 'level5.item.banana_leaf_scraps.praise',
    wrongKey: 'level5.item.banana_leaf_scraps.wrong',
    textureKey: 'l5_item_banana_leaf',
    icon: '🍃',
  },
  {
    id: 'steel_flask_refill',
    waveId: 'wave2',
    correctAction: 'reuse_refill',
    nameKey: 'level5.item.steel_flask_refill.name',
    helpKey: 'level5.item.steel_flask_refill.help',
    praiseKey: 'level5.item.steel_flask_refill.praise',
    wrongKey: 'level5.item.steel_flask_refill.wrong',
    textureKey: 'l5_item_steel_flask',
    icon: '🧊',
  },

  // Wave 3: Ward Mini-MCF Surge
  {
    id: 'single_use_cutlery',
    waveId: 'wave3',
    correctAction: 'reduce_refuse',
    nameKey: 'level5.item.single_use_cutlery.name',
    helpKey: 'level5.item.single_use_cutlery.help',
    praiseKey: 'level5.item.single_use_cutlery.praise',
    wrongKey: 'level5.item.single_use_cutlery.wrong',
    textureKey: 'l5_item_cutlery',
    icon: '🥤',
  },
  {
    id: 'cracked_cfl_bulb',
    waveId: 'wave3',
    correctAction: 'ask_adult_hazard',
    nameKey: 'level5.item.cracked_cfl_bulb.name',
    helpKey: 'level5.item.cracked_cfl_bulb.help',
    praiseKey: 'level5.item.cracked_cfl_bulb.praise',
    wrongKey: 'level5.item.cracked_cfl_bulb.wrong',
    textureKey: 'l5_item_cfl_bulb',
    icon: '💡',
    requiresAdultHazardSafety: true,
  },
  {
    id: 'expired_blister_pack',
    waveId: 'wave3',
    correctAction: 'ask_adult_hazard',
    nameKey: 'level5.item.expired_blister_pack.name',
    helpKey: 'level5.item.expired_blister_pack.help',
    praiseKey: 'level5.item.expired_blister_pack.praise',
    wrongKey: 'level5.item.expired_blister_pack.wrong',
    textureKey: 'l5_item_blister_pack',
    icon: '💊',
    requiresAdultHazardSafety: true,
  },
] as const;

export function getLevel5Wave(waveId: Level5WaveId): Level5WaveDef {
  const found = LEVEL5_WAVES.find((w) => w.id === waveId);
  if (!found) {
    throw new Error(`Unknown Level 5 wave: ${waveId}`);
  }
  return found;
}

export function getLevel5Action(actionId: Level5ActionId): Level5ActionDef {
  const found = LEVEL5_ACTIONS.find((a) => a.id === actionId);
  if (!found) {
    throw new Error(`Unknown Level 5 action: ${actionId}`);
  }
  return found;
}

export function getLevel5Item(itemId: Level5ItemId): Level5ItemDef {
  const found = LEVEL5_ITEMS.find((i) => i.id === itemId);
  if (!found) {
    throw new Error(`Unknown Level 5 item: ${itemId}`);
  }
  return found;
}

export function getLevel5ItemsForWave(waveId: Level5WaveId): readonly Level5ItemDef[] {
  return LEVEL5_ITEMS.filter((i) => i.waveId === waveId);
}
