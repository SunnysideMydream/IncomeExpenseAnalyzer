import { Finance } from "./finance";
import {
  knownIssuer,
  type StatementKind,
  type StatementOrigin,
  type StatementTarget,
} from "./statement-source";

export type StatementCell = string | number | boolean | Date | null;
export type DateOrder = "day-first" | "month-first";
export type Column =
  | "date"
  | "posted"
  | "note"
  | "income"
  | "expense"
  | "amount"
  | "direction"
  | "balance"
  | "reference"
  | "currency";
export type ColumnMap = Partial<Record<Column, number>>;
export type StatementSheet = { name: string; rows: StatementCell[][] };
export type StatementFile = {
  kind: "csv" | "xlsx" | "pdf";
  sheets: StatementSheet[];
  bank?: string;
  verifiedBank?: string;
  statementKind?: StatementKind;
  accountLast4?: string;
  warnings?: string[];
};

export type StatementRow = {
  line: number;
  date: string;
  postedDate?: string;
  time: string;
  note: string;
  income: number;
  expense: number;
  balance?: number;
  reference: string;
  possibleTransfer: boolean;
  adjustment?: "card repayment" | "card credit or refund" | "cash advance";
};
export type StatementCandidate = StatementRow & { statement: StatementOrigin };
export const statementRowLimit = 12_000;
export class StatementPasswordError extends Error {
  constructor(public incorrect: boolean) {
    super(
      incorrect
        ? "That PDF password did not match."
        : "This PDF needs a password.",
    );
  }
}

const cellText = (value: StatementCell | undefined) =>
  value === undefined || value === null ? "" : String(value);
export const statementText = (text: string) =>
  text
    .normalize("NFKC")
    .replace(/\u0e4d\u0e32/g, "\u0e33")
    .replace(/[๐-๙]/g, (digit) => String(digit.charCodeAt(0) - 0x0e50))
    .replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, "")
    .replace(/[−﹣]/g, "-")
    .trim();

const normalizedLabel = (text: string) =>
  statementText(text)
    .toLowerCase()
    .replace(/\((?:thb|baht|บาท)\)|\b(?:thb|baht)\b|บาท/g, "")
    .replace(/[\p{P}\p{Z}\s]/gu, "");

const labels: Record<Column, string[]> = {
  date: [
    "Date",
    "Date/Time",
    "Transaction Date",
    "Transaction Date/Time",
    "วันที่",
    "วันที่/เวลา",
    "วันเวลา",
    "วันที่ทำรายการ",
    "วัน เดือน ปี",
  ],
  posted: ["Posting Date", "Posted Date", "Value Date", "วันที่ลงบัญชี"],
  note: [
    "Description",
    "Details",
    "Transaction Description",
    "Transaction Details",
    "Note",
    "Narrative",
    "Particulars",
    "Memo",
    "รายการ",
    "รายละเอียด",
    "รายละเอียดรายการ",
    "หมายเหตุ",
    "คำอธิบายรายการ",
  ],
  income: [
    "Deposit",
    "Deposit (Credit)",
    "Deposits",
    "Credit",
    "Credit Amount",
    "Payments / Credits",
    "Payments & Credits",
    "Income",
    "Money In",
    "Inflow",
    "Amount In",
    "ฝากเงิน",
    "เงินฝาก",
    "เงินเข้า",
    "ยอดเงินเข้าบัญชี",
    "รับเงิน",
    "เครดิต",
    "จำนวนเงินฝาก",
    "จำนวนเงินเข้า",
    "ยอดฝาก",
  ],
  expense: [
    "Withdrawal",
    "Withdrawal (Debit)",
    "Withdrawals",
    "Debit",
    "Debit Amount",
    "Charges",
    "Purchases",
    "Expense",
    "Money Out",
    "Outflow",
    "Amount Out",
    "ถอนเงิน",
    "เงินถอน",
    "เงินออก",
    "ยอดเงินหักบัญชี",
    "จ่ายเงิน",
    "เดบิต",
    "จำนวนเงินถอน",
    "จำนวนเงินออก",
    "ยอดถอน",
  ],
  amount: [
    "Amount",
    "Transaction Amount",
    "Local Amount",
    "Thai Baht Amount",
    "Amount in THB",
    "Net Amount",
    "Signed Amount",
    "จำนวนเงิน",
    "ยอดเงิน",
    "ยอดรายการ",
    "จำนวนเงินรายการ",
  ],
  direction: [
    "Direction",
    "DR/CR",
    "Debit/Credit",
    "Credit/Debit",
    "ประเภทเงิน",
    "ทิศทาง",
    "เดบิต/เครดิต",
    "ประเภทการเดินบัญชี",
  ],
  balance: [
    "Balance",
    "Outstanding Balance",
    "Running Balance",
    "Available Balance",
    "ยอดคงเหลือ",
    "ยอดเงินคงเหลือ",
    "คงเหลือ",
    "ยอดคงเหลือสุทธิ",
  ],
  reference: [
    "Reference",
    "Reference No",
    "Transaction Reference",
    "Ref",
    "Cheque No",
    "เลขที่เช็ค",
    "เลขอ้างอิง",
    "เลขที่อ้างอิง",
  ],
  currency: ["Currency", "CCY", "สกุลเงิน"],
};
const labelColumns = new Map(
  Object.entries(labels).flatMap(([key, entries]) =>
    entries.map((value) => [normalizedLabel(value), key as Column] as const),
  ),
);
export const statementColumn = (text: string) =>
  labelColumns.get(normalizedLabel(text));

export function statementHeader(rows: StatementCell[][]) {
  let best = { index: -1, score: 0, columns: {} as ColumnMap };
  rows.slice(0, 45).forEach((row, index) => {
    const columns: ColumnMap = {};
    for (const [i, cell] of row.entries()) {
      const role = statementColumn(cellText(cell));
      if (role === undefined) continue;
      columns[role] ??= i;
    }
    if (columns.date === undefined && columns.posted !== undefined) {
      columns.date = columns.posted;
      delete columns.posted;
    }
    if (columns.date === undefined) return;
    const split = columns.income !== undefined || columns.expense !== undefined;
    const score =
      (split ? 5 : columns.amount === undefined ? 1 : 4) +
      Object.keys(columns).length;
    if (score > best.score) best = { index, score, columns };
  });
  return best;
}

const englishMonths = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];
const thaiMonths = [
  ["มค", "มกราคม"],
  ["กพ", "กุมภาพันธ์"],
  ["มีค", "มีนาคม"],
  ["เมย", "เมษายน"],
  ["พค", "พฤษภาคม"],
  ["มิย", "มิถุนายน"],
  ["กค", "กรกฎาคม"],
  ["สค", "สิงหาคม"],
  ["กย", "กันยายน"],
  ["ตค", "ตุลาคม"],
  ["พย", "พฤศจิกายน"],
  ["ธค", "ธันวาคม"],
];

export function statementDate(
  value: StatementCell | undefined,
  order: DateOrder = "day-first",
) {
  if (value instanceof Date) {
    if (!Number.isFinite(value.valueOf())) return null;
    return { date: value.toISOString().slice(0, 10), time: "" };
  }
  const input = statementText(cellText(value));
  const timeMatch =
    /(?:[\sT,]+)(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*(?:Z|[+-]\d\d:?\d\d))?$/i.exec(
      input,
    );
  const time = timeMatch
    ? [timeMatch[1].padStart(2, "0"), timeMatch[2], timeMatch[3] || "00"].join(
        ":",
      )
    : "";
  if (time && !/^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(time)) return null;
  const text = (timeMatch ? input.slice(0, timeMatch.index) : input)
    .replace(/\s*(?:พ\.?ศ\.?|ค\.?ศ\.?|B\.?E\.?)\s*/gi, " ")
    .trim();
  let year: number, month: number, day: number;
  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(text);
  const numeric =
    /^(\d{1,2})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{4}|\d{2})$/.exec(text);
  const named =
    /^(\d{1,2})[\s/-]+([a-z\u0e00-\u0e7f.]+)[\s/-]+(\d{4}|\d{2})$/i.exec(text);
  if (iso) [, year, month, day] = iso.map(Number);
  else if (numeric) {
    const first = Number(numeric[1]),
      second = Number(numeric[2]);
    day = order === "day-first" ? first : second;
    month = order === "day-first" ? second : first;
    year = Number(numeric[3]);
    if (numeric[3].length === 2) year += year >= 50 ? 2500 : 2000;
  } else if (named) {
    const word = named[2].replaceAll(".", "").toLowerCase();
    const thai = thaiMonths.findIndex((variants) => variants.includes(word));
    month = (thai < 0 ? englishMonths.indexOf(word.slice(0, 3)) : thai) + 1;
    year = Number(named[3]);
    if (named[3].length === 2)
      year += thai >= 0 && year >= 50 ? 2500 : year >= 50 ? 1900 : 2000;
    day = Number(named[1]);
  } else return null;
  if (year >= 2400 && year < 2700) year -= 543;
  const date = [
    String(year),
    String(month).padStart(2, "0"),
    String(day).padStart(2, "0"),
  ].join("-");
  return Finance.validDate(date) ? { date, time } : null;
}

const blankMoney = (value: StatementCell | undefined) =>
  /^(?:[-–—]+)?$/.test(statementText(cellText(value)));

export function statementMoney(
  value: StatementCell | undefined,
): number | null {
  if (typeof value === "number")
    return Number.isFinite(value) && Math.abs(value) <= 1e12
      ? Finance.money(value)
      : null;
  let text = statementText(cellText(value))
    .replace(/฿|\bTHB\b|\bBaht\b|บาท/gi, "")
    .trim();
  const direction = /\s*(DR|CR)$/i.exec(text);
  if (direction) text = text.slice(0, direction.index).trim();
  if (text.startsWith("(") && text.endsWith(")"))
    text = "-" + text.slice(1, -1).trim();
  if (text.endsWith("-")) text = "-" + text.slice(0, -1).trim();
  text = text.replace(/\s+/g, "");
  if (
    !/^[+-]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?|\.\d{1,2})$/.test(text)
  )
    return null;
  const number = Number(text.replaceAll(",", ""));
  if (!Number.isFinite(number) || Math.abs(number) > 1e12) return null;
  return Finance.money(
    direction
      ? (direction[1].toUpperCase() === "DR" ? -1 : 1) * Math.abs(number)
      : number,
  );
}

const opening =
  /^(?:beginning balance|opening balance|previous balance|balance (?:brought forward|forward)|ยอดคงเหลือยกมา|ยอดยกมา)/i;
const closing =
  /^(?:ending balance|closing balance|balance carried forward|ยอดยกไป|total (?:withdrawal|deposit|debit|credit)|รวมรายการด้าน|ยอดรวม|รวมยอด)/i;
const cardRepayment =
  /\b(?:card payment|credit card repayment|payment to (?:your )?credit card)\b|ชำระ(?:เงิน)?(?:ค่า)?บัตรเครดิต|ชำระยอดบัตร/i;
const cardPaymentLabel =
  /^payment$|\b(?:payment (?:received|thank you)|thank you for your payment)\b|รับชำระ/i;
const cardRefund =
  /\b(?:refund|reversal|cashback|credit adjustment|rebate)\b|คืนเงิน|ยอดปรับปรุงเครดิต|เงินคืน/i;
const cardAdvance =
  /\b(?:cash advance|cash withdrawal)\b|เบิกเงินสด|ถอนเงินสด/i;

export function parseStatementRows(
  sheet: StatementSheet,
  headerRow: number,
  columns: ColumnMap,
  mode: "split" | "signed",
  order: DateOrder,
  positiveIsIncome: boolean,
  kind: StatementKind = "bank",
) {
  const rows: StatementRow[] = [];
  const issues: { line: number; reason: string }[] = [];
  let openingBalance: number | undefined;
  const slot = (row: StatementCell[], col: Column) => row[columns[col] ?? -1];
  for (const [at, cells] of sheet.rows.entries()) {
    if (at <= headerRow || cells.every((cell) => !cellText(cell).trim()))
      continue;
    const line = at + 1;
    const start = statementText(cells.map(cellText).join(" ")).replace(
      /^\s*(?:\d{1,4}[-/.\s][\dA-Za-z\u0e00-\u0e7f.]{1,9}[-/.\s]\d{2,4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?)?\s*/,
      "",
    );
    const note = statementText(cellText(slot(cells, "note")))
      .replace(/\s+/g, " ")
      .slice(0, 500);
    const balance = statementMoney(slot(cells, "balance")) ?? undefined;
    if (opening.test(note || start)) {
      openingBalance ??= balance;
      continue;
    }
    const dateRole = statementColumn(cellText(slot(cells, "date")));
    if (
      closing.test(note || start) ||
      dateRole === "date" ||
      dateRole === "posted"
    )
      continue;
    const day = statementDate(slot(cells, "date"), order);
    const monetary =
      mode === "signed"
        ? [slot(cells, "amount")]
        : [slot(cells, "income"), slot(cells, "expense")];
    if (!day && monetary.every(blankMoney)) continue;
    if (!day) {
      issues.push({ line, reason: "Date could not be read." });
      continue;
    }
    const currency = statementText(cellText(slot(cells, "currency")));
    if (currency && !/^(?:THB|Baht|บาท|฿)$/i.test(currency)) {
      issues.push({ line, reason: "This row uses a different currency." });
      continue;
    }
    const values = monetary.map((value) =>
      blankMoney(value) ? 0 : statementMoney(value),
    );
    if (values.some((value) => value === null)) {
      issues.push({ line, reason: "Amount could not be read." });
      continue;
    }
    let income = 0,
      expense = 0;
    if (mode === "split") {
      income = kind === "card" ? Math.abs(values[0] ?? 0) : (values[0] ?? 0);
      expense = Math.abs(values[1] ?? 0);
      if (income < 0 || (income > 0 && expense > 0)) {
        issues.push({
          line,
          reason: "Check which column contains money in or out.",
        });
        continue;
      }
    } else {
      const raw = values[0] ?? 0;
      const direction = statementText(
        cellText(slot(cells, "direction")),
      ).toLowerCase();
      const suffix = /(?:DR|CR)$/i
        .exec(cellText(monetary[0]).trim())?.[0]
        ?.toLowerCase();
      const incoming =
        /^(?:cr|c|credit|deposit|in|เงินเข้า|ฝาก|ฝากเงิน|เครดิต)$/.test(
          direction,
        ) || suffix === "cr";
      const outgoing =
        /^(?:dr|d|debit|withdrawal|out|เงินออก|ถอน|ถอนเงิน|เดบิต)$/.test(
          direction,
        ) || suffix === "dr";
      if (!suffix && direction && !incoming && !outgoing) {
        issues.push({
          line,
          reason: "Money-in or money-out indicator was unfamiliar.",
        });
        continue;
      }
      if (incoming && outgoing) {
        issues.push({
          line,
          reason: "Conflicting debit and credit indicators.",
        });
        continue;
      }
      if (incoming || (!outgoing && raw > 0 === positiveIsIncome))
        income = Math.abs(raw);
      else expense = Math.abs(raw);
    }
    if (!(income || expense)) {
      issues.push({ line, reason: "No non-zero movement was found." });
      continue;
    }
    const repayment =
      kind === "card"
        ? cardRepayment.test(note) || cardPaymentLabel.test(note)
        : expense > 0 && cardRepayment.test(note);
    const adjustment = repayment
      ? "card repayment"
      : kind === "card"
        ? cardAdvance.test(note)
          ? "cash advance"
          : income > 0 || cardRefund.test(note)
            ? "card credit or refund"
            : undefined
        : undefined;
    const posted =
      kind === "card" ? statementDate(slot(cells, "posted"), order) : null;
    rows.push({
      ...day,
      ...(posted && posted.date >= day.date ? { postedDate: posted.date } : {}),
      line,
      note,
      income,
      expense,
      balance,
      reference: statementText(cellText(slot(cells, "reference"))).slice(
        0,
        160,
      ),
      possibleTransfer:
        /\b(?:transfer|promptpay|card payment|payment received|payment thank you)\b|โอน(?:เงิน|เข้า|ออก)|รับโอน|พร้อมเพย์|ชำระบัตร/.test(
          note.toLowerCase(),
        ),
      adjustment,
    });
  }
  const descending = rows.length > 1 && rows[0].date > rows.at(-1)!.date;
  const chronological = descending ? rows.slice().reverse() : rows;
  const balanceIssues = new Set<number>();
  let previous = openingBalance;
  let reconciled = 0;
  for (const row of chronological) {
    if (
      kind === "bank" &&
      previous !== undefined &&
      row.balance !== undefined
    ) {
      if (
        Math.abs(
          Finance.money(previous + row.income - row.expense - row.balance),
        ) >= 0.01
      )
        balanceIssues.add(row.line);
      else reconciled++;
    }
    previous = row.balance;
  }
  return { rows, issues, balanceIssues, reconciled };
}

export function statementIdentity(text: string) {
  const clean = statementText(text);
  const issuerText = clean.replace(/[_-]+/g, " ");
  const bank =
    knownIssuer(issuerText) ||
    (/\bk (?:deposit|email statement)\b/i.test(issuerText)
      ? "KBank"
      : undefined);
  const accounts = [
    ...clean.matchAll(
      /(?:\baccount\s*(?:no\.?|number)|เลขที่บัญชี(?:เงินฝาก)?)[ :：#]*\s*([x×*•\d][\dx×*• .-]{3,30})/gi,
    ),
  ];
  const cards = [
    ...clean.matchAll(
      /(?:\b(?:(?:credit|cash)\s+)?card\s*(?:no\.?|number|ending(?:\s+in)?)|(?:หมายเลข|เลขที่)บัตร(?:เครดิต|กดเงินสด)?)[ :：#]*\s*([x×*•\d][\dx×*• .-]{3,32})/gi,
    ),
  ];
  const cardTitle =
    /\b(?:credit\s+card\s+(?:billing\s+)?statement|cash\s+card\s+statement|statement\s+of\s+credit\s+card|minimum payment(?: due)?)\b|ใบแจ้ง(?:ยอด|รายการ)บัตร(?:เครดิต|กดเงินสด)|ยอดชำระขั้นต่ำ|จำนวนเงินที่ต้องชำระขั้นต่ำ/i.test(
      clean,
    );
  const bankTitle =
    /\b(?:(?:bank|deposit account|historical)\s+statement|statement of account)\b|รายการเดินบัญชี|รายการบัญชีเงินฝาก|รายการเคลื่อนไหวบัญชี/i.test(
      clean,
    );
  let statementKind: StatementKind | undefined;
  if (cardTitle && !bankTitle) statementKind = "card";
  else if (!cardTitle && bankTitle && (!cards.length || accounts.length))
    statementKind = "bank";
  else if (
    !cardTitle &&
    !bankTitle &&
    Boolean(cards.length) !== Boolean(accounts.length)
  )
    statementKind = cards.length ? "card" : "bank";
  const numbers =
    statementKind === "card" ? cards : statementKind === "bank" ? accounts : [];
  const endings = [
    ...new Set(
      numbers.flatMap((item) => {
        const ending = item[1].replace(/[ .-]/g, "").match(/\d{4}$/)?.[0];
        return ending ? [ending] : [];
      }),
    ),
  ];
  const mixed = (bankTitle && cardTitle) || endings.length > 1;
  return {
    bank,
    accountLast4: mixed ? undefined : endings[0],
    statementKind,
    ...(mixed ? { mixed } : {}),
  };
}

const encoder = new TextEncoder();
async function statementHash(value: string) {
  const hash = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export async function fingerprintStatement(
  rows: StatementRow[],
  bank: string,
  accountLast4?: string,
  target?: StatementTarget,
) {
  const occurrences = new Map<string, number>();
  return Promise.all(
    rows.map(async (row): Promise<StatementCandidate> => {
      const record = [
        row.date,
        row.time,
        Math.round(row.income * 100),
        Math.round(row.expense * 100),
        row.note.toLowerCase(),
        row.reference.toLowerCase(),
        row.balance ?? null,
      ];
      const signature = JSON.stringify(record);
      const at = (occurrences.get(signature) || 0) + 1;
      occurrences.set(signature, at);
      const legacy = () =>
        statementHash(
          JSON.stringify([bank.toLowerCase(), accountLast4 || "", ...record]) +
            "#" +
            at,
        );
      const [key, legacyKey] = target?.id
        ? await Promise.all([
            statementHash(
              JSON.stringify([target.kind, target.id, ...record]) + "#" + at,
            ),
            target.kind === "bank" ? legacy() : undefined,
          ])
        : [await legacy(), undefined];
      return {
        ...row,
        statement: {
          bank,
          accountLast4,
          key,
          kind: target?.kind,
          legacyKey,
          ...(target?.kind === "card" && row.postedDate
            ? { postedDate: row.postedDate }
            : {}),
        },
      };
    }),
  );
}
