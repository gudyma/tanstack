import { type Dictionary, t } from "intlayer";

const tankDrawerContent = {
  content: {
    TankTitle: t({ en: "Tank:", uk: "Резервуар:" }),
    MaxAllowedLevel: t({
      en: "Max. alarm level, mm",
      uk: "Макс. аварійний рівень, мм",
    }),
    MinAllowedLevel: t({
      en: "Min. alarm level, mm",
      uk: "Мін. аварійний рівень, мм",
    }),
    VolumeThreshold: t({ en: "Volume threshold, m³", uk: "Поріг об'єму, м³" }),
    EnableVolumeThreshold: t({
      en: "Enable volume threshold",
      uk: "Увімкнути поріг об'єму",
    }),
    MassThreshold: t({ en: "Mass threshold, t", uk: "Поріг маси, т" }),
    EnableMassThreshold: t({
      en: "Enable mass threshold",
      uk: "Увімкнути поріг маси",
    }),
    Save: t({ en: "Save", uk: "Зберегти" }),
    Cancel: t({ en: "Cancel", uk: "Скасувати" }),
    UnknownTank: t({
      en: "Could not determine the tank to save the settings for.",
      uk: "Не вдалося визначити резервуар для збереження налаштувань.",
    }),
    SaveSuccess: t({
      en: "Tank settings saved successfully.",
      uk: "Налаштування резервуару збережено успішно.",
    }),
    SaveError: t({
      en: "Error while saving the tank settings.",
      uk: "Помилка під час збереження налаштувань резервуару.",
    }),
    Volume15: t({ en: "Volume at 15 °C", uk: "Об'єм при 15 С" }),
    ProductDensity: t({ en: "Product density", uk: "Густина продукту" }),
    ProductMassVacuum: t({
      en: "Mass (liquid) in vacuum",
      uk: "Маса (РФ) у вакуумі",
    }),
    ProductMass: t({ en: "Mass (liquid)", uk: "Маса (РФ)" }),
    VaporMassVacuum: t({
      en: "Mass (vapour) in vacuum",
      uk: "Маса (ПФ) у вакуумі",
    }),
    VaporMass: t({ en: "Mass (vapour)", uk: "Маса (ПФ)" }),
    TotalProductMass: t({
      en: "Total product mass",
      uk: "Загальна маса продукту",
    }),
    MolarMass: t({ en: "Molar mass", uk: "Молярна маса" }),
    ProductLevel: t({ en: "Product level", uk: "Рівень продукту" }),
    SedimentLevel: t({ en: "Sediment level", uk: "Рівень осаду" }),
    VaporTemperature: t({ en: "Vapour temperature", uk: "Температура ПФ" }),
    ProductTemperature: t({ en: "Liquid temperature", uk: "Температура РФ" }),
    Pressure: t({ en: "Pressure", uk: "Тиск" }),
    TotalObservedVolume: t({ en: "Occupied volume", uk: "Зайнятий об'єм" }),
    GrossObservedVolume: t({ en: "Gross volume", uk: "Нормований об'єм" }),
    FreeVolume: t({ en: "Free volume", uk: "Вільний об'єм" }),
    SedimentVolume: t({ en: "Sediment volume", uk: "Об'єм осаду" }),
  },
  key: "tank-drawer",
} satisfies Dictionary;

export default tankDrawerContent;
