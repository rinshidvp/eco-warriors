import type { TranslationKey } from './i18n';
import type { BinId } from './wasteData';

export type Level3SceneId = 1 | 2 | 3;

export type Level3TrailItemId = 'banana_peel' | 'chip_wrapper' | 'tin_can' | 'aa_battery';

export interface Level3TrailItemDefinition {
  readonly id: Level3TrailItemId;
  readonly nameKey: TranslationKey;
  readonly correctBin: BinId;
  readonly praiseKey: TranslationKey;
  readonly wrongKey: TranslationKey;
  readonly textureKey: string;
  readonly icon: string;
}

export interface Level3BinOption {
  readonly id: BinId;
  readonly labelKey: TranslationKey;
  readonly accentHex: string;
  readonly icon: string;
}

export type Level3StepId =
  | 'pocket_trail'
  | 'pocket_bin'
  | 'compost_mix'
  | 'compost_harvest';

export interface Level3ChoiceOption {
  readonly id: string;
  readonly isCorrect: boolean;
  readonly labelKey: TranslationKey;
  readonly feedbackKey: TranslationKey;
  readonly icon: string;
}

export interface Level3ChoiceStepDefinition {
  readonly id: Level3StepId;
  readonly sceneId: 2 | 3;
  readonly promptKey: TranslationKey;
  readonly choices: readonly [Level3ChoiceOption, Level3ChoiceOption, Level3ChoiceOption];
}

export const LEVEL3_BINS: readonly Level3BinOption[] = [
  {
    id: 'biodegradable',
    labelKey: 'bin.biodegradable.label',
    accentHex: '#2e8b57',
    icon: '🌿',
  },
  {
    id: 'plastic',
    labelKey: 'bin.plastic.label',
    accentHex: '#1e88e5',
    icon: '♻️',
  },
  {
    id: 'ewaste_hazardous',
    labelKey: 'bin.ewaste_hazardous.label',
    accentHex: '#d84315',
    icon: '⚠️',
  },
  {
    id: 'glass_metal',
    labelKey: 'bin.glass_metal.label',
    accentHex: '#f9a825',
    icon: '🥫',
  },
] as const;

export const LEVEL3_TRAIL_ITEMS: readonly Level3TrailItemDefinition[] = [
  {
    id: 'banana_peel',
    nameKey: 'level3.scene1.item.banana_peel.name',
    correctBin: 'biodegradable',
    praiseKey: 'level3.scene1.item.banana_peel.praise',
    wrongKey: 'level3.scene1.item.banana_peel.wrong',
    textureKey: 'l3_item_banana_peel',
    icon: '🍌',
  },
  {
    id: 'chip_wrapper',
    nameKey: 'level3.scene1.item.chip_wrapper.name',
    correctBin: 'plastic',
    praiseKey: 'level3.scene1.item.chip_wrapper.praise',
    wrongKey: 'level3.scene1.item.chip_wrapper.wrong',
    textureKey: 'l3_item_chip_wrapper',
    icon: '🥨',
  },
  {
    id: 'tin_can',
    nameKey: 'level3.scene1.item.tin_can.name',
    correctBin: 'glass_metal',
    praiseKey: 'level3.scene1.item.tin_can.praise',
    wrongKey: 'level3.scene1.item.tin_can.wrong',
    textureKey: 'l3_item_tin_can',
    icon: '🥫',
  },
  {
    id: 'aa_battery',
    nameKey: 'level3.scene1.item.aa_battery.name',
    correctBin: 'ewaste_hazardous',
    praiseKey: 'level3.scene1.item.aa_battery.praise',
    wrongKey: 'level3.scene1.item.aa_battery.wrong',
    textureKey: 'l3_item_aa_battery',
    icon: '🔋',
  },
] as const;

export const LEVEL3_CHOICE_STEPS: readonly Level3ChoiceStepDefinition[] = [
  {
    id: 'pocket_trail',
    sceneId: 2,
    promptKey: 'level3.scene2.step1.prompt',
    choices: [
      {
        id: 'pocket',
        isCorrect: true,
        labelKey: 'level3.scene2.step1.choice.pocket',
        feedbackKey: 'level3.scene2.step1.praise',
        icon: '🎒',
      },
      {
        id: 'bush',
        isCorrect: false,
        labelKey: 'level3.scene2.step1.choice.bush',
        feedbackKey: 'level3.scene2.step1.wrong.bush',
        icon: '🌿',
      },
      {
        id: 'burn',
        isCorrect: false,
        labelKey: 'level3.scene2.step1.choice.burn',
        feedbackKey: 'level3.scene2.step1.wrong.burn',
        icon: '🔥',
      },
    ],
  },
  {
    id: 'pocket_bin',
    sceneId: 2,
    promptKey: 'level3.scene2.step2.prompt',
    choices: [
      {
        id: 'plastic',
        isCorrect: true,
        labelKey: 'level3.scene2.step2.choice.plastic',
        feedbackKey: 'level3.scene2.step2.praise',
        icon: '♻️',
      },
      {
        id: 'bio',
        isCorrect: false,
        labelKey: 'level3.scene2.step2.choice.bio',
        feedbackKey: 'level3.scene2.step2.wrong.bio',
        icon: '🌱',
      },
      {
        id: 'ground',
        isCorrect: false,
        labelKey: 'level3.scene2.step2.choice.ground',
        feedbackKey: 'level3.scene2.step2.wrong.ground',
        icon: '🗑️',
      },
    ],
  },
  {
    id: 'compost_mix',
    sceneId: 3,
    promptKey: 'level3.scene3.step1.prompt',
    choices: [
      {
        id: 'organic',
        isCorrect: true,
        labelKey: 'level3.scene3.step1.choice.organic',
        feedbackKey: 'level3.scene3.step1.praise',
        icon: '🍇',
      },
      {
        id: 'plastic_mix',
        isCorrect: false,
        labelKey: 'level3.scene3.step1.choice.plastic_mix',
        feedbackKey: 'level3.scene3.step1.wrong.plastic_mix',
        icon: '🧴',
      },
      {
        id: 'battery_mix',
        isCorrect: false,
        labelKey: 'level3.scene3.step1.choice.battery_mix',
        feedbackKey: 'level3.scene3.step1.wrong.battery_mix',
        icon: '🔋',
      },
    ],
  },
  {
    id: 'compost_harvest',
    sceneId: 3,
    promptKey: 'level3.scene3.step2.prompt',
    choices: [
      {
        id: 'feed_vine',
        isCorrect: true,
        labelKey: 'level3.scene3.step2.choice.feed_vine',
        feedbackKey: 'level3.scene3.step2.praise',
        icon: '🌱',
      },
      {
        id: 'drain',
        isCorrect: false,
        labelKey: 'level3.scene3.step2.choice.drain',
        feedbackKey: 'level3.scene3.step2.wrong.drain',
        icon: '💧',
      },
      {
        id: 'scatter',
        isCorrect: false,
        labelKey: 'level3.scene3.step2.choice.scatter',
        feedbackKey: 'level3.scene3.step2.wrong.scatter',
        icon: '🍂',
      },
    ],
  },
] as const;

const TRAIL_ITEM_BY_ID: ReadonlyMap<Level3TrailItemId, Level3TrailItemDefinition> = new Map(
  LEVEL3_TRAIL_ITEMS.map((item) => [item.id, item]),
);

const STEP_BY_ID: ReadonlyMap<Level3StepId, Level3ChoiceStepDefinition> = new Map(
  LEVEL3_CHOICE_STEPS.map((step) => [step.id, step]),
);

const BIN_BY_ID: ReadonlyMap<BinId, Level3BinOption> = new Map(
  LEVEL3_BINS.map((bin) => [bin.id, bin]),
);

export function getLevel3TrailItem(id: Level3TrailItemId): Level3TrailItemDefinition {
  const found = TRAIL_ITEM_BY_ID.get(id);
  if (!found) {
    throw new Error(`Unknown Level 3 trail item id: ${String(id)}`);
  }
  return found;
}

export function getLevel3ChoiceStep(id: Level3StepId): Level3ChoiceStepDefinition {
  const found = STEP_BY_ID.get(id);
  if (!found) {
    throw new Error(`Unknown Level 3 step id: ${String(id)}`);
  }
  return found;
}

export function getLevel3Bin(id: BinId): Level3BinOption {
  const found = BIN_BY_ID.get(id);
  if (!found) {
    throw new Error(`Unknown Level 3 bin id: ${String(id)}`);
  }
  return found;
}
