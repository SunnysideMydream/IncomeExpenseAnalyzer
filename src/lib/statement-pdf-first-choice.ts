import {
  statementDate,
  statementIdentity,
  statementMoney,
  statementRowLimit,
  type StatementFile,
} from "./statement-import";
import type { PdfMark } from "./statement-pdf-table";

const billingTitle = /\bbilling statement\s*\/\s*receipt\b/i;
const cardLabel = /^(?:card number|หมายเลขบัตร(?:เครดิต)?)\s*[:：]?$/i;
const dueTotal = /\btotal payment due for credit card\b/i;
const paymentTotal = /\/\s*total payments\b/i;
const purchaseTotal = /\/\s*transaction amount\b/i;
const lineText = (line: PdfMark[]) => line.map(({ text }) => text).join(" ");

function hasTransactionDates(line: PdfMark[], amountRight: number) {
  const [purchase, posted] = line;
  return (
    purchase &&
    posted &&
    posted.left > purchase.right &&
    posted.right < amountRight / 2 &&
    statementDate(purchase.text) &&
    statementDate(posted.text)
  );
}

function findTotal(lines: PdfMark[][], label: RegExp) {
  return lines.find((line) => {
    const amount = line.at(-1);
    return (
      amount &&
      label.test(lineText(line)) &&
      !statementDate(line[0].text) &&
      statementMoney(amount.text) !== null
    );
  });
}

// First Choice draws the column headings as graphics. The bilingual totals
// anchor the amount column and the transaction and posting dates sit to its left.
export function firstChoicePdfTable(
  pages: PdfMark[][][],
): StatementFile | undefined {
  const first = pages[0];
  if (!first?.some((line) => billingTitle.test(lineText(line)))) return;
  const totalDue = pages.map((lines) => findTotal(lines, dueTotal)).find(Boolean);
  const amountRight = totalDue?.at(-1)?.right;
  if (amountRight === undefined) return;

  const preambles = pages.map((lines) => {
    const index = lines.findIndex((line) =>
      hasTransactionDates(line, amountRight),
    );
    return lines.slice(0, index < 0 ? 20 : index);
  });
  const identities = preambles.map((lines) =>
    statementIdentity(lines.map(lineText).join("\n")),
  );
  if (identities[0].bank !== "Krungsri") return;

  const endings = new Set<string>();
  for (const [index, identity] of identities.entries()) {
    if (
      identity.mixed ||
      identity.statementKind === "bank" ||
      (identity.bank && identity.bank !== "Krungsri")
    )
      throw Error(
        "This PDF mixes statement types or issuers. Import one statement per file.",
      );
    if (identity.accountLast4) endings.add(identity.accountLast4);

    // The Thai and English labels straddle the baseline of the masked card number.
    const marks = preambles[index].flat();
    for (const label of marks.filter(({ text }) => cardLabel.test(text))) {
      for (const mark of marks) {
        if (
          mark.left < label.right ||
          mark.left > label.right + 110 ||
          Math.abs(mark.y - label.y) > 9
        )
          continue;
        const number = mark.text.replace(/[\s.-]/g, "");
        if (/^[\dx×*•]{12}\d{4}$/i.test(number)) endings.add(number.slice(-4));
      }
    }
  }
  if (endings.size > 1)
    throw Error(
      "This PDF contains multiple card numbers. Import one statement per file.",
    );

  const rows = [["Transaction Date", "Posting Date", "Description", "Amount"]];
  const warnings: string[] = [];
  let purchases = 0;
  let statedPurchases: number | null = null;
  for (const [page, lines] of pages.entries()) {
    if (!lines.length) {
      warnings.push(`Page ${page + 1} has no readable text.`);
      continue;
    }
    const charges = findTotal(lines, purchaseTotal);
    const paid = findTotal(lines, paymentTotal);
    const paymentEnd = paid ? lines.indexOf(paid) : -1;
    const hasPaymentSection =
      paymentEnd >= 0 && (!charges || paymentEnd < lines.indexOf(charges));
    statedPurchases ??= statementMoney(charges?.at(-1)?.text);
    for (const [index, line] of lines.entries()) {
      if (line.length < 3 || !hasTransactionDates(line, amountRight)) continue;
      const [purchase, posted] = line;
      const amount = line.at(-1)!;
      if (Math.abs(amount.right - amountRight) > 8) continue;
      const value = statementMoney(amount.text);
      const note = line.slice(2, -1).map(({ text }) => text).join(" ");
      const repayment = hasPaymentSection && index < paymentEnd;
      rows.push([
        purchase.text,
        posted.text,
        repayment ? `Card payment · ${note}` : note,
        amount.text,
      ]);
      if (!repayment && value !== null) purchases += Math.round(value * 100);
    }
  }
  if (rows.length === 1)
    throw Error("This First Choice statement has no readable dated transactions.");
  if (rows.length - 1 > statementRowLimit)
    throw Error(
      `Choose a statement with up to ${statementRowLimit.toLocaleString()} rows.`,
    );
  if (statedPurchases !== null && purchases !== Math.round(statedPurchases * 100))
    warnings.push(
      "The extracted charges differ from the statement's transaction total. Check the preview before importing.",
    );
  return {
    kind: "pdf",
    bank: "Krungsri",
    verifiedBank: "Krungsri",
    statementKind: "card",
    accountLast4: [...endings][0],
    warnings,
    sheets: [{ name: "PDF transactions", rows }],
  };
}
