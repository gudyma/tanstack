import type { Dictionary } from "intlayer";
import { t } from "intlayer";

const journalPageContent = {
  content: {
    meta: {
      description: t({
        en: "MIRA Web - Journal",
        uk: "MIRA Web - Журнал",
      }),
    },
    title: t({
      en: "MIRA Web - Journal",
      uk: "MIRA Web - Журнал",
    }),
    GraphTab: t({
      en: "Graph",
      uk: "Графік",
    }),
    GraphParameters: {
      productLevel: t({ en: "Product level, mm", uk: "Рівень продукту, мм" }),
      sedimentLevel: t({ en: "Sediment level, mm", uk: "Рівень осаду, мм" }),
      productTemperature: t({ en: "Product temperature, °С", uk: "Температура продукту, °С" }),
      vaporTemperature: t({ en: "Vapour temperature, °С", uk: "Температура ПФ, °С" }),
      pressure: t({ en: "Pressure, bar", uk: "Тиск, бар" }),
      speed: t({ en: "Speed, mm/min", uk: "Швидкість, мм/хв" }),
      totalVolume: t({ en: "Volume, m³", uk: "Об'єм, м³" }),
      productVolume: t({ en: "Product volume, m³", uk: "Об'єм продукту, м³" }),
      vaporVolume: t({ en: "Vapour volume, m³", uk: "Об'єм ПФ, м³" }),
      sedimentVolume: t({ en: "Sediment volume, m³", uk: "Об'єм осаду, м³" }),
      volume15: t({ en: "Volume at 15 °С, m³", uk: "Об'єм 15 °С, м³" }),
      density: t({ en: "Density, kg/m³", uk: "Густина, кг/м³" }),
      density15: t({ en: "Density at 15 °С, kg/m³", uk: "Густина 15 °С, кг/м³" }),
      productMassVacuum: t({ en: "Product mass (vac.), t", uk: "Маса продукту (вак.), т" }),
      productMass: t({ en: "Product mass, t", uk: "Маса продукту, т" }),
      vaporMassVacuum: t({ en: "Vapour mass (vac.), t", uk: "Маса ПФ (вак.), т" }),
      vaporMass: t({ en: "Vapour mass, t", uk: "Маса ПФ, т" }),
      totalMass: t({ en: "Total mass", uk: "Загальна маса" }),
    },
    TankSelectHeader: t({
      en: "Tank:",
      uk: "Резервуар:",
    }),
    SelectTankPlaceholder: t({
      en: "Select tank:",
      uk: "Оберіть резервуар:",
    }),
    DatetimeStartNote: t({
      en: "Start date:",
      uk: "Початкова дата:",
    }),
    DatetimeStartPlaceholder: t({
      en: "Select start date:",
      uk: "Оберіть початкову дату:",
    }),
    DatetimeEndNote: t({
      en: "End date:",
      uk: "Кінцева дата:",
    }),
    DatetimeEndPlaceholder: t({
      en: "Select end date:",
      uk: "Оберіть кінцеву дату:",
    }),
    UpdateData: t({
      en: "Update data",
      uk: "Оновити дані",
    }),
    UpdatingData: t({
      en: "Updating…",
      uk: "Оновлення…",
    }),
    InvalidDateRange: t({
      en: "Start date must be before or equal to end date.",
      uk: "Початкова дата має бути не пізніше кінцевої.",
    }),
    DataLoadError: t({
      en: "Could not load journal data. Please try again.",
      uk: "Не вдалося завантажити дані журналу. Спробуйте ще раз.",
    }),
    ParameterDataLoadError: t({
      en: "Could not load data for these parameters:",
      uk: "Не вдалося завантажити дані для цих параметрів:",
    }),
    LeftYAxis: t({
      en: "Left Y axis",
      uk: "Ліва вісь Y",
    }),
    RightYAxis: t({
      en: "Right Y axis",
      uk: "Права вісь Y",
    }),
    SelectGraphParameters: t({
      en: "Select up to two parameters",
      uk: "Оберіть до двох параметрів",
    }),
    MaxAxisParameters: t({
      en: "You can select up to two parameters per axis.",
      uk: "Для кожної осі можна обрати до двох параметрів.",
    }),
    NoParametersFound: t({
      en: "No parameters found.",
      uk: "Параметрів не знайдено.",
    }),
  },

  key: "journalContent",
} satisfies Dictionary;

export default journalPageContent;
