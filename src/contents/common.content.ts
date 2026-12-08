import { type Dictionary, t } from "intlayer";

/** Strings shared by several components (UI primitives included). */
const commonContent = {
  content: {
    CloseButton: t({
      en: "Close",
      uk: "Закрити",
    }),
  },
  key: "common",
} satisfies Dictionary;

export default commonContent;
