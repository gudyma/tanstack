import { type Dictionary, t } from "intlayer";

const moreDrawerContent = {
  content: {
    DensitySettingHeader: t({
      en: "Density settings",
      uk: "Налаштування густини продукту",
    }),

    ReportHeader: t({
      en: "Reports",
      uk: "Звіти",
    }),

    MolarMassHeader: t({
      en: "Molar mass caluclator",
      uk: "Калькулятор молярної маси",
    }),

    AdvancedSettingHeader: t({
      en: "Advanced settings",
      uk: "Додаткові налаштування",
    }),

    TankViewLabel: t({
      en: "Tank parameters view",
      uk: "Вигляд параметрів резервуара",
    }),

    TankViewGasCompact: t({
      en: "Gas compact",
      uk: "Газ компактний",
    }),

    TankViewGasExtended: t({
      en: "Gas extended",
      uk: "Газ розширений",
    }),

    TankViewOilCompact: t({
      en: "Oil compact",
      uk: "Нафтопродукт компактний",
    }),

    TankViewOilExtended: t({
      en: "Oil extended",
      uk: "Нафтопродукт розширений",
    }),

    TankViewGeneralLiquid: t({
      en: "General liquid",
      uk: "Загальна рідина",
    }),

    ChooseLanguageLabel: t({
      en: "Choose language",
      uk: "Оберіть мову",
    }),
  },
  key: "more-drawer",
} satisfies Dictionary;

export default moreDrawerContent;
