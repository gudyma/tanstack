import { type Dictionary, t } from "intlayer";

const tablePaginationContent = {
  content: {
    FirstPage: t({ en: "First page", uk: "Перша сторінка" }),
    PreviousPage: t({ en: "Previous page", uk: "Попередня сторінка" }),
    PageNumber: t({ en: "Page number", uk: "Номер сторінки" }),
    NextPage: t({ en: "Next page", uk: "Наступна сторінка" }),
    LastPage: t({ en: "Last page", uk: "Остання сторінка" }),
    RowsPerPage: t({ en: "Rows per page", uk: "Рядків на сторінці" }),
  },
  key: "table-pagination",
} satisfies Dictionary;

export default tablePaginationContent;
