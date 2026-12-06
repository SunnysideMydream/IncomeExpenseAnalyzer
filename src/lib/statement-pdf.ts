import {
  getDocument,
  GlobalWorkerOptions,
  PasswordResponses,
} from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { StatementPasswordError } from "./statement-import";
import {
  makePdfMark,
  statementPdfTable,
  type PdfMark,
} from "./statement-pdf-table";

export async function readStatementPdf(
  file: File,
  password: string,
  signal: AbortSignal,
) {
  GlobalWorkerOptions.workerSrc = workerUrl;
  const data = await file.arrayBuffer();
  signal.throwIfAborted();
  const task = getDocument({
    data,
    password,
    useWasm: false,
    useWorkerFetch: false,
    stopAtErrors: true,
  });
  const abort = () => {
    void task.destroy().catch(() => {});
  };
  signal.addEventListener("abort", abort, { once: true });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > 120) throw Error("Choose a PDF with up to 120 pages.");
    const pages: PdfMark[][] = [];
    for (let at = 1; at <= pdf.numPages; at++) {
      signal.throwIfAborted();
      const page = await pdf.getPage(at);
      const content = await page.getTextContent();
      pages.push(
        content.items.flatMap((item) =>
          "str" in item && item.str.trim()
            ? [makePdfMark(item.str, item.transform, item.width)]
            : [],
        ),
      );
      page.cleanup();
    }
    return statementPdfTable(pages);
  } catch (error) {
    if (error instanceof Error && error.name === "PasswordException")
      throw new StatementPasswordError(
        (error as Error & { code?: number }).code ===
          PasswordResponses.INCORRECT_PASSWORD,
      );
    throw error;
  } finally {
    signal.removeEventListener("abort", abort);
    await task.destroy();
  }
}
