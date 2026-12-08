import { useEffect, useState } from "react";
import type { Locale } from "date-fns";
import { enGB, uk } from "date-fns/locale";

/**
 * Calendar locales of the AI-translated languages, loaded on demand so they
 * stay out of the main bundle. date-fns has no Kyrgyz, Tajik or Turkmen
 * locale: those use the English (GB) calendar.
 */
const LOADERS: Record<string, () => Promise<Locale>> = {
  bg: () => import("date-fns/locale/bg").then((m) => m.bg),
  hu: () => import("date-fns/locale/hu").then((m) => m.hu),
  el: () => import("date-fns/locale/el").then((m) => m.el),
  da: () => import("date-fns/locale/da").then((m) => m.da),
  es: () => import("date-fns/locale/es").then((m) => m.es),
  it: () => import("date-fns/locale/it").then((m) => m.it),
  lv: () => import("date-fns/locale/lv").then((m) => m.lv),
  lt: () => import("date-fns/locale/lt").then((m) => m.lt),
  de: () => import("date-fns/locale/de").then((m) => m.de),
  nl: () => import("date-fns/locale/nl").then((m) => m.nl),
  pl: () => import("date-fns/locale/pl").then((m) => m.pl),
  pt: () => import("date-fns/locale/pt").then((m) => m.pt),
  ro: () => import("date-fns/locale/ro").then((m) => m.ro),
  sk: () => import("date-fns/locale/sk").then((m) => m.sk),
  sl: () => import("date-fns/locale/sl").then((m) => m.sl),
  fi: () => import("date-fns/locale/fi").then((m) => m.fi),
  fr: () => import("date-fns/locale/fr").then((m) => m.fr),
  hr: () => import("date-fns/locale/hr").then((m) => m.hr),
  cs: () => import("date-fns/locale/cs").then((m) => m.cs),
  sv: () => import("date-fns/locale/sv").then((m) => m.sv),
  et: () => import("date-fns/locale/et").then((m) => m.et),
  kk: () => import("date-fns/locale/kk").then((m) => m.kk),
  uz: () => import("date-fns/locale/uz").then((m) => m.uz),
};

const staticLocale = (locale: string): Locale =>
  locale === "uk" ? uk : enGB;

/** date-fns locale for an app locale; English (GB) while a chunk loads. */
export function useDateFnsLocale(locale: string): Locale {
  const [loaded, setLoaded] = useState<{ key: string; value: Locale }>();

  useEffect(() => {
    const load = LOADERS[locale];
    if (!load) return;
    let active = true;
    load()
      .then((value) => {
        if (active) setLoaded({ key: locale, value });
      })
      .catch(() => {
        // Keep the English calendar if the chunk cannot be loaded.
      });
    return () => {
      active = false;
    };
  }, [locale]);

  return loaded?.key === locale ? loaded.value : staticLocale(locale);
}
