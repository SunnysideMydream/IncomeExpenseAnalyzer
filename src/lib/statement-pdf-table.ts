import {
  statementColumn,
  statementDate,
  statementIdentity,
  statementMoney,
  statementRowLimit,
  statementText,
  type Column,
  type StatementFile,
} from "./statement-import";
import { firstChoicePdfTable } from "./statement-pdf-first-choice";
import type { StatementKind } from "./statement-source";

export interface PdfMark {
  text: string;
  left: number;
  right: number;
  y: number;
}
type Slot = { center: number; role?: Column; text: string };
const fields = {
  date: "Date",
  posted: "Posting Date",
  note: "Description",
  expense: "Withdrawal",
  income: "Deposit",
  amount: "Amount",
  direction: "Direction",
  balance: "Balance",
  reference: "Reference",
  currency: "Currency",
} satisfies Record<Column, string>;
const moneyRoles: Column[] = ["expense", "income", "amount", "balance"];
const balanceLine =
  /(?:opening balance|beginning balance|balance (?:forward|brought forward|carried forward)|ending balance|closing balance|ยอดยกมา|ยอดยกไป)/i;

function pdfLines(marks: PdfMark[]) {
  const lines: PdfMark[][] = [];
  for (const mark of marks
    .slice()
    .sort((a, b) => b.y - a.y || a.left - b.left)) {
    const line = lines.at(-1);
    if (line && Math.abs(line[0].y - mark.y) <= 2.1) line.push(mark);
    else lines.push([mark]);
  }
  return lines.map((line) => {
    const joined: PdfMark[] = [];
    for (const cell of line.sort((a, b) => a.left - b.left)) {
      const last = joined.at(-1);
      const gap = last ? cell.left - last.right : Infinity;
      if (last && gap >= -2 && gap <= 3.5) {
        last.text += (gap > 0.8 ? " " : "") + cell.text;
        last.right = Math.max(last.right, cell.right);
      } else joined.push({ ...cell });
    }
    return joined;
  });
}

function findPdfHeader(lines: PdfMark[][]) {
  let best:
    { index: number; span: number; slots: Slot[]; score: number } | undefined;
  for (let index = 0; index < Math.min(lines.length, 65); index++) {
    for (const span of [1, 2]) {
      const band = lines.slice(index, index + span);
      if (band.length !== span || band[0][0].y - band.at(-1)![0].y > 19)
        continue;
      const slots: Slot[] = [];
      for (const line of band)
        for (const { text, left, right } of line) {
          const center = (left + right) / 2;
          const role = statementColumn(text);
          const nearby = slots.find(
            (slot) => Math.abs(slot.center - center) < 10,
          );
          if (nearby && !nearby.role)
            Object.assign(nearby, { role, center, text });
          else if (!nearby) slots.push({ role, center, text });
        }
      const roles = new Set(slots.flatMap(({ role }) => (role ? [role] : [])));
      if (
        (!roles.has("date") && !roles.has("posted")) ||
        (!roles.has("income") && !roles.has("expense") && !roles.has("amount"))
      )
        continue;
      const score =
        (roles.has("income") && roles.has("expense") ? 6 : 1) +
        (roles.has("balance") ? 3 : 0) +
        roles.size -
        span * 0.4;
      if (!best || score > best.score)
        best = {
          index,
          span,
          score,
          slots: slots.sort((a, b) => a.center - b.center),
        };
    }
  }
  if (!best) return;
  // A bilingual heading may call a code column "รายการ". The final
  // Description heading identifies the narrative on those statements.
  for (const role of ["note", "date", "posted", ...moneyRoles] as const) {
    const candidates = best.slots.filter((slot) => slot.role === role);
    if (candidates.length < 2) continue;
    const favored = candidates.find((slot) =>
      /\b(?:THB|local|baht)\b|บาท/i.test(slot.text),
    );
    const keep =
      favored ||
      (role === "date" || role === "posted" ? candidates[0] : candidates.at(-1));
    candidates.forEach((slot) => {
      if (slot !== keep) slot.role = undefined;
    });
  }
  if (!best.slots.some((slot) => slot.role === "date")) {
    const posted = best.slots.find((slot) => slot.role === "posted");
    if (posted) posted.role = "date";
  }
  return best;
}

function pdfTableRow(line: PdfMark[], slots: Slot[]) {
  const row: Partial<Record<Column, string>> = {};
  for (const item of line) {
    const numeric = statementMoney(item.text) !== null;
    const position = numeric ? item.right - 2 : item.left + 2;
    let index = 0;
    while (
      index < slots.length - 1 &&
      position > (slots[index].center + slots[index + 1].center) / 2
    )
      index++;
    const role = slots[index].role;
    if (!role || (moneyRoles.includes(role) && !numeric)) continue;
    row[role] = row[role] ? row[role] + " " + item.text : item.text;
  }
  const first = line.slice(0, 3);
  // Date/time can extend into the transaction-code column by a few points.
  for (
    let count = first.length;
    !statementDate(row.date) && count > 0;
    count--
  ) {
    const candidate = first
      .slice(0, count)
      .map(({ text }) => text)
      .join(" ");
    if (statementDate(candidate)) {
      row.date = candidate;
      break;
    }
  }
  return row;
}

export function statementPdfTable(pages: PdfMark[][]): StatementFile {
  const linePages = pages.map(pdfLines);
  const firstChoice = firstChoicePdfTable(linePages);
  if (firstChoice) return firstChoice;

  const rows: Partial<Record<Column, string>>[] = [];
  const warnings: string[] = [];
  const roles = new Set<Column>();
  let layout: Slot[] | undefined;
  let identity = {
    bank: undefined as string | undefined,
    accountLast4: undefined as string | undefined,
    statementKind: undefined as StatementKind | undefined,
  };
  for (const [index, lines] of linePages.entries()) {
    if (!lines.length) {
      warnings.push("Page " + (index + 1) + " has no readable text.");
      continue;
    }
    const header = findPdfHeader(lines);
    const preamble = lines.slice(0, header?.index ?? 12);
    const firstRecord = header
      ? -1
      : preamble.findIndex((line) => statementDate(line[0].text));
    const before = (firstRecord < 0 ? preamble : preamble.slice(0, firstRecord))
      .map((line) => line.map(({ text }) => text).join(" "))
      .join("\n");
    const found = statementIdentity(before);
    if (found.mixed)
      throw Error(
        "This PDF contains multiple statement types or numbers. Import one statement per file.",
      );
    if (
      identity.statementKind &&
      found.statementKind &&
      identity.statementKind !== found.statementKind
    )
      throw Error(
        "This PDF mixes bank and card statements. Import one statement per file.",
      );
    if (identity.bank && found.bank && identity.bank !== found.bank)
      throw Error(
        "This PDF contains statements from different issuers. Import one statement per file.",
      );
    if (
      identity.accountLast4 &&
      found.accountLast4 &&
      identity.accountLast4 !== found.accountLast4
    )
      throw Error(
        "This PDF contains multiple account or card numbers. Import one statement per file.",
      );
    identity = {
      bank: identity.bank || found.bank,
      accountLast4: identity.accountLast4 || found.accountLast4,
      statementKind: identity.statementKind || found.statementKind,
    };
    const foreignCurrency =
      /(?:\bcurrency\b|สกุลเงิน)\s*[:：]?\s*(USD|EUR|JPY|GBP|SGD|CNY|HKD|AUD|CHF|CAD|NZD)\b/i.exec(
        before,
      );
    if (foreignCurrency)
      throw Error(
        "Moneywise imports THB statements. This PDF is in " +
          foreignCurrency[1].toUpperCase() +
          ".",
      );
    if (header) {
      layout = header.slots;
      for (const slot of layout) if (slot.role) roles.add(slot.role);
    }
    if (!layout) {
      warnings.push(
        "Page " + (index + 1) + " has no recognizable transaction table.",
      );
      continue;
    }
    let previous: Partial<Record<Column, string>> | undefined;
    let previousY = 0;
    for (const line of lines.slice(
      (header?.index ?? 0) + (header?.span ?? 0),
    )) {
      const row = pdfTableRow(line, layout);
      const combined = line.map(({ text }) => text).join(" ");
      const control = balanceLine.exec(combined)?.[0];
      if (control) {
        rows.push({ ...row, note: control });
        previous = undefined;
        continue;
      }
      if (
        statementDate(row.date) ||
        (row.date &&
          /\d[/. -]\d/.test(row.date) &&
          (row.amount !== undefined ||
            row.expense !== undefined ||
            row.income !== undefined))
      ) {
        rows.push(row);
        previous = row;
        previousY = line[0].y;
      } else if (
        previous &&
        row.note &&
        !row.date &&
        !row.income &&
        !row.expense &&
        !row.amount &&
        !row.balance &&
        previousY - line[0].y <= 15
      ) {
        previous.note = [previous.note, row.note].filter(Boolean).join(" ");
        previousY = line[0].y;
      } else previous = undefined;
    }
  }

  if (!pages.some((page) => page.length))
    throw Error(
      "This PDF is a scan or photo. Use a text PDF, CSV, or XLSX statement.",
    );
  if (
    !roles.has("date") ||
    !rows.some((row) => row.date && !balanceLine.test(row.note || ""))
  )
    throw Error(
      "No transaction table could be read in this PDF. Try its CSV or XLSX export.",
    );
  if (rows.length > statementRowLimit)
    throw Error(
      "Choose a statement with up to " +
        statementRowLimit.toLocaleString() +
        " rows.",
    );
  const columns = (Object.keys(fields) as Column[]).filter((key) =>
    roles.has(key),
  );
  return {
    kind: "pdf",
    ...identity,
    verifiedBank: identity.bank,
    warnings,
    sheets: [
      {
        name: "PDF transactions",
        rows: [
          columns.map((key) => fields[key]),
          ...rows.map((row) => columns.map((key) => row[key] || "")),
        ],
      },
    ],
  };
}

export function makePdfMark(
  text: string,
  transform: number[],
  width: number,
): PdfMark {
  return {
    text: statementText(text),
    left: transform[4],
    right: transform[4] + width,
    y: transform[5],
  };
}
