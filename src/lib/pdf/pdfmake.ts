import type { TDocumentDefinitions } from "pdfmake/interfaces";

type PdfMake = typeof import("pdfmake/build/pdfmake");

let pdfMakePromise: Promise<PdfMake> | undefined;

/**
 * Lazily loads pdfmake together with our trimmed font VFS
 * (Roboto Regular + Medium, Latin + Cyrillic; see scripts/build-pdf-vfs.mjs).
 * Loaded once and cached for subsequent reports.
 */
export function loadPdfMake(): Promise<PdfMake> {
  pdfMakePromise ??= Promise.all([
    import("pdfmake/build/pdfmake"),
    import("./vfs-fonts"),
  ])
    .then(([pdfMakeModule, { default: vfs }]) => {
      const pdfMake = (pdfMakeModule.default ?? pdfMakeModule) as PdfMake;
      pdfMake.addVirtualFileSystem(vfs);
      // Only two faces are bundled: italic styles fall back to the upright ones.
      pdfMake.setFonts({
        Roboto: {
          normal: "Roboto-Regular.ttf",
          bold: "Roboto-Medium.ttf",
          italics: "Roboto-Regular.ttf",
          bolditalics: "Roboto-Medium.ttf",
        },
      });
      return pdfMake;
    })
    .catch((error) => {
      pdfMakePromise = undefined; // allow a retry after e.g. a network error
      throw error;
    });
  return pdfMakePromise;
}

export async function downloadPdf(
  definition: TDocumentDefinitions,
  fileName: string,
): Promise<void> {
  const pdfMake = await loadPdfMake();
  await pdfMake.createPdf(definition).download(fileName);
}
