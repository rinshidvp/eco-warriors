import type { TranslationKey } from './i18n';

export type Level2StopId =
  | 'brushing_tap'
  | 'breakfast_waste'
  | 'bus_wrapper'
  | 'midday_meal'
  | 'paper_boats'
  | 'faded_dress'
  | 'swap_shop_donate';

export type Level2LandmarkId = 'home' | 'bus' | 'school' | 'swap_shop';

export interface Level2Choice {
  readonly id: 'eco' | 'wasteful';
  readonly isCorrect: boolean;
  readonly labelKey: TranslationKey;
  readonly icon: string;
}

export interface Level2StopDefinition {
  readonly id: Level2StopId;
  readonly order: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  readonly landmark: Level2LandmarkId;
  readonly settingKey: TranslationKey;
  readonly promptKey: TranslationKey;
  readonly ecoChoice: Level2Choice;
  readonly wastefulChoice: Level2Choice;
  readonly praiseKey: TranslationKey;
  readonly ecoTipKey: TranslationKey;
}

export const LEVEL2_STOPS: readonly Level2StopDefinition[] = [
  {
    id: 'brushing_tap',
    order: 1,
    landmark: 'home',
    settingKey: 'level2.stop.brushing_tap.setting',
    promptKey: 'level2.stop.brushing_tap.prompt',
    ecoChoice: {
      id: 'eco',
      isCorrect: true,
      labelKey: 'level2.stop.brushing_tap.eco',
      icon: '💧',
    },
    wastefulChoice: {
      id: 'wasteful',
      isCorrect: false,
      labelKey: 'level2.stop.brushing_tap.wasteful',
      icon: '🚰',
    },
    praiseKey: 'level2.stop.brushing_tap.praise',
    ecoTipKey: 'level2.stop.brushing_tap.tip',
  },
  {
    id: 'breakfast_waste',
    order: 2,
    landmark: 'home',
    settingKey: 'level2.stop.breakfast_waste.setting',
    promptKey: 'level2.stop.breakfast_waste.prompt',
    ecoChoice: {
      id: 'eco',
      isCorrect: true,
      labelKey: 'level2.stop.breakfast_waste.eco',
      icon: '🌱',
    },
    wastefulChoice: {
      id: 'wasteful',
      isCorrect: false,
      labelKey: 'level2.stop.breakfast_waste.wasteful',
      icon: '🗑️',
    },
    praiseKey: 'level2.stop.breakfast_waste.praise',
    ecoTipKey: 'level2.stop.breakfast_waste.tip',
  },
  {
    id: 'bus_wrapper',
    order: 3,
    landmark: 'bus',
    settingKey: 'level2.stop.bus_wrapper.setting',
    promptKey: 'level2.stop.bus_wrapper.prompt',
    ecoChoice: {
      id: 'eco',
      isCorrect: true,
      labelKey: 'level2.stop.bus_wrapper.eco',
      icon: '🎒',
    },
    wastefulChoice: {
      id: 'wasteful',
      isCorrect: false,
      labelKey: 'level2.stop.bus_wrapper.wasteful',
      icon: '🪟',
    },
    praiseKey: 'level2.stop.bus_wrapper.praise',
    ecoTipKey: 'level2.stop.bus_wrapper.tip',
  },
  {
    id: 'midday_meal',
    order: 4,
    landmark: 'school',
    settingKey: 'level2.stop.midday_meal.setting',
    promptKey: 'level2.stop.midday_meal.prompt',
    ecoChoice: {
      id: 'eco',
      isCorrect: true,
      labelKey: 'level2.stop.midday_meal.eco',
      icon: '🍛',
    },
    wastefulChoice: {
      id: 'wasteful',
      isCorrect: false,
      labelKey: 'level2.stop.midday_meal.wasteful',
      icon: '🍽️',
    },
    praiseKey: 'level2.stop.midday_meal.praise',
    ecoTipKey: 'level2.stop.midday_meal.tip',
  },
  {
    id: 'paper_boats',
    order: 5,
    landmark: 'school',
    settingKey: 'level2.stop.paper_boats.setting',
    promptKey: 'level2.stop.paper_boats.prompt',
    ecoChoice: {
      id: 'eco',
      isCorrect: true,
      labelKey: 'level2.stop.paper_boats.eco',
      icon: '⛵',
    },
    wastefulChoice: {
      id: 'wasteful',
      isCorrect: false,
      labelKey: 'level2.stop.paper_boats.wasteful',
      icon: '📓',
    },
    praiseKey: 'level2.stop.paper_boats.praise',
    ecoTipKey: 'level2.stop.paper_boats.tip',
  },
  {
    id: 'faded_dress',
    order: 6,
    landmark: 'home',
    settingKey: 'level2.stop.faded_dress.setting',
    promptKey: 'level2.stop.faded_dress.prompt',
    ecoChoice: {
      id: 'eco',
      isCorrect: true,
      labelKey: 'level2.stop.faded_dress.eco',
      icon: '👕',
    },
    wastefulChoice: {
      id: 'wasteful',
      isCorrect: false,
      labelKey: 'level2.stop.faded_dress.wasteful',
      icon: '🛍️',
    },
    praiseKey: 'level2.stop.faded_dress.praise',
    ecoTipKey: 'level2.stop.faded_dress.tip',
  },
  {
    id: 'swap_shop_donate',
    order: 7,
    landmark: 'swap_shop',
    settingKey: 'level2.stop.swap_shop_donate.setting',
    promptKey: 'level2.stop.swap_shop_donate.prompt',
    ecoChoice: {
      id: 'eco',
      isCorrect: true,
      labelKey: 'level2.stop.swap_shop_donate.eco',
      icon: '♻️',
    },
    wastefulChoice: {
      id: 'wasteful',
      isCorrect: false,
      labelKey: 'level2.stop.swap_shop_donate.wasteful',
      icon: '🛍️',
    },
    praiseKey: 'level2.stop.swap_shop_donate.praise',
    ecoTipKey: 'level2.stop.swap_shop_donate.tip',
  },
] as const;

const STOP_BY_ID: ReadonlyMap<Level2StopId, Level2StopDefinition> = new Map(
  LEVEL2_STOPS.map((stop) => [stop.id, stop]),
);

export function getLevel2Stop(stopId: Level2StopId): Level2StopDefinition {
  const found = STOP_BY_ID.get(stopId);
  if (!found) {
    throw new Error(`Unknown Level 2 stop id: ${String(stopId)}`);
  }
  return found;
}
