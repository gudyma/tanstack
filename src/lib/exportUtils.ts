export async function exportToCSV<gridType>(
  columns: string[],
  gridElement: gridType[],
  fileName: string,
) {
  const csvRows = [
    columns.join(","),
    ...gridElement.map((row: any) => row.join(",")),
  ];

  const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

type XlsxCell = string | number | boolean | Date | null;

/** Coerces arbitrary table values into something an .xlsx cell can hold. */
function toXlsxCell(value: unknown): XlsxCell {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (
    typeof value === "string" ||
    typeof value === "boolean" ||
    value instanceof Date
  ) {
    return value;
  }
  return String(value);
}

export async function exportToXlsx<gridType>(
  columns: string[],
  gridElement: gridType[],
  fileName: string,
) {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const rows = gridElement.map((row) =>
    (Array.isArray(row) ? row : Object.values(row as object)).map(toXlsxCell),
  );
  await writeXlsxFile([columns, ...rows], {
    sheet: "Sheet 1",
    dateFormat: "dd.mm.yyyy hh:mm",
  }).toFile(fileName);
  return true;
}
