import { type Dictionary, t } from "intlayer";

/** Strings shared by several components (UI primitives included). */
const commonContent = {
  content: {
    CloseButton: t({
      en: "Close",
      uk: "Закрити",
      bg: "Затвори",
      hu: "Bezárás",
      el: "Κλείσιμο",
      da: "Luk",
      es: "Cerrar",
      it: "Chiudi",
      lv: "Aizvērt",
      lt: "Uždaryti",
      de: "Schließen",
      nl: "Sluiten",
      pl: "Zamknij",
      pt: "Fechar",
      ro: "Închide",
      sk: "Zavrieť",
      sl: "Zapri",
      fi: "Sulje",
      fr: "Fermer",
      hr: "Zatvori",
      cs: "Zavřít",
      sv: "Stäng",
      et: "Sulge",
      kk: "Жабу",
      ky: "Жабуу",
      tg: "Пӯшидан",
      uz: "Yopish",
      tk: "Ýap",
    }),
  },
  key: "common",
} satisfies Dictionary;

export default commonContent;
