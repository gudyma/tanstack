import { type Dictionary, t } from "intlayer";

const reportSelectionContent = {
  content: {
    DailyTab: t({ en: "On date", uk: "На дату" }),
    PeriodTab: t({ en: "For period", uk: "За період" }),
    DailyTitle: t({
      en: "Report for the selected date and time",
      uk: "Звіт на обрану дату та час",
    }),
    DailyDescription: t({
      en: "A complete report of the tank readings on the date you select.",
      uk: "Вичерпний звіт, що документує показники резервуарів на обрану користувачем дату.",
    }),
    SelectedDate: t({ en: "Selected date", uk: "Обрана дата" }),
    SelectDate: t({ en: "Select date", uk: "Оберіть дату" }),
    PeriodTitle: t({ en: "Report for a period", uk: "Звіт за період" }),
    PeriodDescription: t({
      en: "The report compares the tank parameters between two selected dates.",
      uk: "Звіт порівнює значення параметрів резервуарів між двома обраними датами.",
    }),
    GeneratePdf: t({ en: "Generate PDF", uk: "Сформувати PDF" }),
    GeneratingPdf: t({ en: "Generating PDF…", uk: "Формування PDF…" }),
    CreateExcel: t({ en: "Create Excel", uk: "Сформувати Excel" }),
  },
  key: "report-selection",
} satisfies Dictionary;

export default reportSelectionContent;
