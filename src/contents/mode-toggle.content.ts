import { type Dictionary, t } from "intlayer";

const modeToggleContent = {
  content: {
    ChooseTheme: t({ en: "Choose theme", uk: "Оберіть тему" }),
    Light: t({ en: "Light", uk: "Світла" }),
    Dark: t({ en: "Dark", uk: "Темна" }),
    System: t({ en: "System", uk: "Системна" }),
  },
  key: "mode-toggle",
} satisfies Dictionary;

export default modeToggleContent;
