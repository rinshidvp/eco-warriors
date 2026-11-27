import { en } from './en';

export type Locale = 'en' | 'ml';
export type TranslationKey = keyof typeof en;
export type TranslationParams = Record<string, string | number>;

const dictionaries: Partial<Record<Locale, Partial<Record<TranslationKey, string>>>> = {
  en,
};

export function t(
  key: TranslationKey,
  params?: TranslationParams,
  locale: Locale = 'en',
): string {
  const localized = dictionaries[locale]?.[key];
  const template: string = localized ?? en[key];

  if (!params) {
    return template;
  }

  return template.replace(/\{(\w+)\}/g, (_match, paramName: string) => {
    const value = params[paramName];
    return value !== undefined ? String(value) : `{${paramName}}`;
  });
}
