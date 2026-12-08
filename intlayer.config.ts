import type { IntlayerConfig, Locale } from "intlayer";

import { Locales } from "intlayer";

/**
 * Tajik and Turkmen are not in intlayer's built-in locale list; they are
 * standard BCP 47 codes, so the cast only widens the type.
 */
const TAJIK = "tg" as Locale;
const TURKMEN = "tk" as Locale;

const config: IntlayerConfig = {
  routing: {
    enableProxy: false, // Default: true
  },
  build: {
    // Rewrite useIntlayer() calls so each page only bundles the dictionaries
    // it uses...
    optimize: true,
  },
  dictionary: {
    // ...and loads them per locale on demand, so only the active language
    // is downloaded.
    importMode: "dynamic",
  },
  internationalization: {
    defaultLocale: Locales.UKRAINIAN,
    locales: [
      // Original translations
      Locales.UKRAINIAN,
      Locales.ENGLISH,
      // AI-generated translations (see src/lib/locale-meta.ts)
      Locales.BULGARIAN,
      Locales.HUNGARIAN,
      Locales.GREEK,
      Locales.DANISH,
      Locales.SPANISH,
      Locales.ITALIAN,
      Locales.LATVIAN,
      Locales.LITHUANIAN,
      Locales.GERMAN,
      Locales.DUTCH,
      Locales.POLISH,
      Locales.PORTUGUESE,
      Locales.ROMANIAN,
      Locales.SLOVAK,
      Locales.SLOVENIAN,
      Locales.FINNISH,
      Locales.FRENCH,
      Locales.CROATIAN,
      Locales.CZECH,
      Locales.SWEDISH,
      Locales.ESTONIAN,
      Locales.KAZAKH,
      Locales.KYRGYZ,
      TAJIK,
      Locales.UZBEK_LATIN,
      TURKMEN,
    ],
  },
};

export default config;
