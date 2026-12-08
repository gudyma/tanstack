import type { Dictionary } from "intlayer";

import { insert, t } from "intlayer";

const tankPageContent = {
  content: {
    meta: {
      description: t({
        en: "MIRA Web - Tanks",
        uk: "MIRA Web - Резервуари",
      }),
    },
    title: t({
      en: "MIRA Web - Tanks",
      uk: "MIRA Web - Резервуари",
    }),
    VaporPhase: t({ en: "Vapour", uk: "ПФ" }),
    LiquidPhase: t({ en: "Liquid", uk: "РФ" }),
    Total: t({ en: "Total", uk: "Загалом" }),
    MassVacuum: t({ en: "Mass in vacuum, t", uk: "Маса вакуум, т" }),
    MassAir: t({ en: "Mass in air, t", uk: "Маса повітря, т" }),
    Volume: t({ en: "Volume", uk: "Об'єм" }),
    VolumeOf: insert(
      t({
        en: "{{value}} of {{max}} m³",
        uk: "{{value}} з {{max}} м³",
      }),
    ),
    FreeSubscript: t({ en: "free", uk: "віл" }),
    Filling: insert(
      t({
        en: "Filling: {{value}} m³/h",
        uk: "Наповн.: {{value}} м³/год",
      }),
    ),
  },
  key: "tankContent",
} satisfies Dictionary;

export default tankPageContent;
