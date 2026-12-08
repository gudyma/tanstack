import { getLocaleName, Locales, type LocalesValues } from "intlayer";

/**
 * Languages whose texts were written by people. Every other configured
 * language (see intlayer.config.ts) was translated by AI and is marked so in
 * the language list.
 */
export const ORIGINAL_LOCALES: readonly LocalesValues[] = [
  Locales.UKRAINIAN,
  Locales.ENGLISH,
];

export const isOriginalLocale = (locale: LocalesValues) =>
  ORIGINAL_LOCALES.includes(locale);

/**
 * Native names the browser's Intl data may lack (it then shows the English
 * name, e.g. "Tajik").
 */
const NATIVE_NAMES: Partial<Record<string, string>> = {
  ky: "кыргызча",
  tg: "тоҷикӣ",
  tk: "türkmen dili",
};

export const getNativeLocaleName = (locale: LocalesValues) =>
  NATIVE_NAMES[locale] ?? getLocaleName(locale);
