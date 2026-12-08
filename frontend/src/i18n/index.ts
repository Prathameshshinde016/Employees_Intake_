import en from './en.json';
import hi from './hi.json';
import ta from './ta.json';
import te from './te.json';
import bn from './bn.json';
import mr from './mr.json';
import gu from './gu.json';
import kn from './kn.json';

export type TranslationSchema = typeof en;

const translationsMap: Record<string, TranslationSchema> = {
  en,
  hi: hi as TranslationSchema,
  ta: ta as TranslationSchema,
  te: te as TranslationSchema,
  bn: bn as TranslationSchema,
  mr: mr as TranslationSchema,
  gu: gu as TranslationSchema,
  kn: kn as TranslationSchema,
};

export const SUPPORTED_LANGUAGES = ['en', 'hi', 'ta', 'te', 'bn', 'mr', 'gu', 'kn'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

function deepMerge<T extends Record<string, any>>(base: T, override: Partial<T>): T {
  const result: any = { ...base };
  for (const key of Object.keys(override)) {
    const val = override[key];
    if (val && typeof val === 'object' && !Array.isArray(val) && base[key] && typeof base[key] === 'object') {
      result[key] = deepMerge(base[key], val);
    } else if (val !== undefined) {
      result[key] = val;
    }
  }
  return result;
}

export function getTranslations(lang?: string | null): TranslationSchema {
  if (!lang || !translationsMap[lang]) {
    return en;
  }
  return deepMerge(en, translationsMap[lang]);
}

export default translationsMap;
