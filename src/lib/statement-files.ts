import {
  statementHeader,
  statementIdentity,
  statementRowLimit,
  type StatementFile,
  type StatementSheet,
} from "./statement-import";

const maxStatementSize = 20 * 1024 * 1024;

function decodeCsv(data: ArrayBuffer) {
  const bytes = new Uint8Array(data);
  if (bytes[0] === 255 && bytes[1] === 254)
    return new TextDecoder("utf-16le").decode(data);
  if (bytes[0] === 254 && bytes[1] === 255)
    return new TextDecoder("utf-16be").decode(data);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(data);
  } catch {
    return new TextDecoder("windows-874").decode(data);
  }
}

export async function readStatementFile(
  file: File,
  password: string,
  signal: AbortSignal,
): Promise<StatementFile> {
  if (file.size === 0 || file.size > maxStatementSize)
    throw Error("Choose a non-empty statement file up to 20 MB.");
  const extension = file.name.split(".").at(-1)?.toLowerCase();
  const inferred = statementIdentity(file.name.replace(/\.[a-z0-9]+$/i, ""));
  if (extension === "pdf") {
    const { readStatementPdf } = await import("./statement-pdf");
    const pdf = await readStatementPdf(file, password, signal);
    return { ...pdf, bank: pdf.bank || inferred.bank };
  }
  let sheets: StatementSheet[];
  let kind: "csv" | "xlsx";
  if (extension === "csv" || extension === "tsv") {
    const { default: Papa } = await import("papaparse");
    const csv = Papa.parse<string[]>(decodeCsv(await file.arrayBuffer()), {
      delimitersToGuess: [",", ";", "\t", "|"],
    });
    if (csv.errors.some((error) => error.type === "Quotes"))
      throw Error("Some CSV fields have broken quotes. Export the file again.");
    sheets = [{ name: "Transactions", rows: csv.data }];
    kind = "csv";
  } else if (extension === "xlsx") {
    const { default: readXlsxFile } = await import("read-excel-file/browser");
    const workbook = await readXlsxFile(file);
    sheets = workbook.map((sheet) => ({ name: sheet.sheet, rows: sheet.data }));
    kind = "xlsx";
  } else {
    throw Error("Choose a PDF, CSV, TSV, or XLSX statement.");
  }
  signal.throwIfAborted();
  const usable = sheets.filter((sheet) =>
    sheet.rows.some((row) =>
      row.some((cell) => cell !== null && String(cell).trim()),
    ),
  );
  if (!usable.length) throw Error("The statement file is empty.");
  if (usable.some((sheet) => sheet.rows.length > statementRowLimit))
    throw Error(
      "Choose a statement with up to " +
        statementRowLimit.toLocaleString() +
        " rows per sheet.",
    );
  const first = usable[0];
  const preamble = first.rows
    .slice(0, Math.max(0, statementHeader(first.rows).index))
    .map((row) => row.join(" "))
    .join("\n");
  const identity = statementIdentity(preamble);
  return {
    kind,
    sheets: usable,
    bank: identity.bank || inferred.bank,
    verifiedBank: identity.bank,
    accountLast4: identity.accountLast4,
    statementKind: identity.statementKind,
  };
}
