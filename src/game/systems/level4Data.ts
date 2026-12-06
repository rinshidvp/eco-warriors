import type { TranslationKey } from './i18n';

export type Level4RoomId = 'kitchen' | 'bedroom' | 'bathroom';

export type Level4BinId =
  | 'biodegradable'
  | 'dry_recyclable'
  | 'ewaste_safe'
  | 'sanitary_sealed'
  | 'ask_adult';

export type Level4ItemId =
  | 'veg_peels'
  | 'rinsed_milk_packet'
  | 'broken_glass_cup'
  | 'old_phone_charger'
  | 'leaking_battery'
  | 'scrap_notebooks'
  | 'used_sanitary_pad'
  | 'expired_medicine_strip'
  | 'rinsed_shampoo_bottle';

export interface Level4RoomDefinition {
  readonly id: Level4RoomId;
  readonly order: 1 | 2 | 3;
  readonly nameKey: TranslationKey;
  readonly promptKey: TranslationKey;
  readonly icon: string;
}

export interface Level4BinDefinition {
  readonly id: Level4BinId;
  readonly labelKey: TranslationKey;
  readonly shortKey: TranslationKey;
  readonly accentHex: string;
  readonly icon: string;
}

export interface Level4ItemDefinition {
  readonly id: Level4ItemId;
  readonly roomId: Level4RoomId;
  readonly nameKey: TranslationKey;
  readonly correctBin: Level4BinId;
  readonly helpKey: TranslationKey;
  readonly praiseKey: TranslationKey;
  readonly wrongKey: TranslationKey;
  readonly textureKey: string;
  readonly icon: string;
  readonly requiresSafeHandling: boolean;
}

export const LEVEL4_ROOMS: readonly Level4RoomDefinition[] = [
  {
    id: 'kitchen',
    order: 1,
    nameKey: 'level4.room.kitchen.name',
    promptKey: 'level4.room.kitchen.prompt',
    icon: '🍳',
  },
  {
    id: 'bedroom',
    order: 2,
    nameKey: 'level4.room.bedroom.name',
    promptKey: 'level4.room.bedroom.prompt',
    icon: '🛏️',
  },
  {
    id: 'bathroom',
    order: 3,
    nameKey: 'level4.room.bathroom.name',
    promptKey: 'level4.room.bathroom.prompt',
    icon: '🚿',
  },
] as const;

export const LEVEL4_BINS: readonly Level4BinDefinition[] = [
  {
    id: 'biodegradable',
    labelKey: 'level4.bin.biodegradable.label',
    shortKey: 'level4.bin.biodegradable.short',
    accentHex: '#2e8b57',
    icon: '🌿',
  },
  {
    id: 'dry_recyclable',
    labelKey: 'level4.bin.dry_recyclable.label',
    shortKey: 'level4.bin.dry_recyclable.short',
    accentHex: '#1e88e5',
    icon: '♻️',
  },
  {
    id: 'ewaste_safe',
    labelKey: 'level4.bin.ewaste_safe.label',
    shortKey: 'level4.bin.ewaste_safe.short',
    accentHex: '#ef6c00',
    icon: '🔌',
  },
  {
    id: 'sanitary_sealed',
    labelKey: 'level4.bin.sanitary_sealed.label',
    shortKey: 'level4.bin.sanitary_sealed.short',
    accentHex: '#8e24aa',
    icon: '📦',
  },
  {
    id: 'ask_adult',
    labelKey: 'level4.bin.ask_adult.label',
    shortKey: 'level4.bin.ask_adult.short',
    accentHex: '#d84315',
    icon: '🛡️',
  },
] as const;

export const LEVEL4_ITEMS: readonly Level4ItemDefinition[] = [
  // Room 1: Kitchen
  {
    id: 'veg_peels',
    roomId: 'kitchen',
    nameKey: 'level4.item.veg_peels.name',
    correctBin: 'biodegradable',
    helpKey: 'level4.item.veg_peels.help',
    praiseKey: 'level4.item.veg_peels.praise',
    wrongKey: 'level4.item.veg_peels.wrong',
    textureKey: 'l4_item_veg_peels',
    icon: '🥕',
    requiresSafeHandling: false,
  },
  {
    id: 'rinsed_milk_packet',
    roomId: 'kitchen',
    nameKey: 'level4.item.rinsed_milk_packet.name',
    correctBin: 'dry_recyclable',
    helpKey: 'level4.item.rinsed_milk_packet.help',
    praiseKey: 'level4.item.rinsed_milk_packet.praise',
    wrongKey: 'level4.item.rinsed_milk_packet.wrong',
    textureKey: 'l4_item_milk_packet',
    icon: '🥛',
    requiresSafeHandling: false,
  },
  {
    id: 'broken_glass_cup',
    roomId: 'kitchen',
    nameKey: 'level4.item.broken_glass_cup.name',
    correctBin: 'ask_adult',
    helpKey: 'level4.item.broken_glass_cup.help',
    praiseKey: 'level4.item.broken_glass_cup.praise',
    wrongKey: 'level4.item.broken_glass_cup.wrong',
    textureKey: 'l4_item_broken_glass',
    icon: '🥃',
    requiresSafeHandling: true,
  },

  // Room 2: Bedroom
  {
    id: 'old_phone_charger',
    roomId: 'bedroom',
    nameKey: 'level4.item.old_phone_charger.name',
    correctBin: 'ewaste_safe',
    helpKey: 'level4.item.old_phone_charger.help',
    praiseKey: 'level4.item.old_phone_charger.praise',
    wrongKey: 'level4.item.old_phone_charger.wrong',
    textureKey: 'l4_item_phone_charger',
    icon: '🔌',
    requiresSafeHandling: false,
  },
  {
    id: 'leaking_battery',
    roomId: 'bedroom',
    nameKey: 'level4.item.leaking_battery.name',
    correctBin: 'ask_adult',
    helpKey: 'level4.item.leaking_battery.help',
    praiseKey: 'level4.item.leaking_battery.praise',
    wrongKey: 'level4.item.leaking_battery.wrong',
    textureKey: 'l4_item_leaking_battery',
    icon: '🔋',
    requiresSafeHandling: true,
  },
  {
    id: 'scrap_notebooks',
    roomId: 'bedroom',
    nameKey: 'level4.item.scrap_notebooks.name',
    correctBin: 'dry_recyclable',
    helpKey: 'level4.item.scrap_notebooks.help',
    praiseKey: 'level4.item.scrap_notebooks.praise',
    wrongKey: 'level4.item.scrap_notebooks.wrong',
    textureKey: 'l4_item_scrap_notebooks',
    icon: '📓',
    requiresSafeHandling: false,
  },

  // Room 3: Bathroom
  {
    id: 'used_sanitary_pad',
    roomId: 'bathroom',
    nameKey: 'level4.item.used_sanitary_pad.name',
    correctBin: 'sanitary_sealed',
    helpKey: 'level4.item.used_sanitary_pad.help',
    praiseKey: 'level4.item.used_sanitary_pad.praise',
    wrongKey: 'level4.item.used_sanitary_pad.wrong',
    textureKey: 'l4_item_sanitary_pouch',
    icon: '📦',
    requiresSafeHandling: true,
  },
  {
    id: 'expired_medicine_strip',
    roomId: 'bathroom',
    nameKey: 'level4.item.expired_medicine_strip.name',
    correctBin: 'ask_adult',
    helpKey: 'level4.item.expired_medicine_strip.help',
    praiseKey: 'level4.item.expired_medicine_strip.praise',
    wrongKey: 'level4.item.expired_medicine_strip.wrong',
    textureKey: 'l4_item_medicine_strip',
    icon: '💊',
    requiresSafeHandling: true,
  },
  {
    id: 'rinsed_shampoo_bottle',
    roomId: 'bathroom',
    nameKey: 'level4.item.rinsed_shampoo_bottle.name',
    correctBin: 'dry_recyclable',
    helpKey: 'level4.item.rinsed_shampoo_bottle.help',
    praiseKey: 'level4.item.rinsed_shampoo_bottle.praise',
    wrongKey: 'level4.item.rinsed_shampoo_bottle.wrong',
    textureKey: 'l4_item_shampoo_bottle',
    icon: '🧴',
    requiresSafeHandling: false,
  },
] as const;

const ROOM_BY_ID: ReadonlyMap<Level4RoomId, Level4RoomDefinition> = new Map(
  LEVEL4_ROOMS.map((room) => [room.id, room]),
);

const BIN_BY_ID: ReadonlyMap<Level4BinId, Level4BinDefinition> = new Map(
  LEVEL4_BINS.map((bin) => [bin.id, bin]),
);

const ITEM_BY_ID: ReadonlyMap<Level4ItemId, Level4ItemDefinition> = new Map(
  LEVEL4_ITEMS.map((item) => [item.id, item]),
);

export function getLevel4Room(id: Level4RoomId): Level4RoomDefinition {
  const found = ROOM_BY_ID.get(id);
  if (!found) {
    throw new Error(`Unknown Level 4 room id: ${String(id)}`);
  }
  return found;
}

export function getLevel4Bin(id: Level4BinId): Level4BinDefinition {
  const found = BIN_BY_ID.get(id);
  if (!found) {
    throw new Error(`Unknown Level 4 bin id: ${String(id)}`);
  }
  return found;
}

export function getLevel4Item(id: Level4ItemId): Level4ItemDefinition {
  const found = ITEM_BY_ID.get(id);
  if (!found) {
    throw new Error(`Unknown Level 4 item id: ${String(id)}`);
  }
  return found;
}

export function getLevel4ItemsForRoom(roomId: Level4RoomId): readonly Level4ItemDefinition[] {
  return LEVEL4_ITEMS.filter((item) => item.roomId === roomId);
}
