import { describe, expect, it } from "vitest";
import { Finance } from "../src/lib/finance";
import {
  backupSource,
  createLedgerStore,
  emptyWorkbook,
  parseBackup,
} from "../src/lib/model";
import {
  fingerprintStatement,
  parseStatementRows,
  statementDate,
  statementHeader,
  statementIdentity,
  statementMoney,
} from "../src/lib/statement-import";
import {
  statementPdfTable,
  type PdfMark,
} from "../src/lib/statement-pdf-table";

const rows = [
  ["KBank deposit history", "Account No. XXX-XX-1234"],
  ["วันที่", "รายละเอียด", "ถอนเงิน", "ฝากเงิน", "ยอดคงเหลือ"],
  ["", "ยอดยกมา", "", "", "1,000.00"],
  ["๑๘/๑๑/๒๕๖๙ 08:19", "Market", "450.25", "", "549.75"],
  ["19/11/2569", "รับโอน", "", "900.50", "1,450.25"],
  ["19/11/2569", "Bad amount", "text", "", ""],
  ["19/11/2569", "Ambiguous", "50", "10", ""],
  ["", "ยอดยกไป", "", "", "1,450.25"],
];
const sheet = { name: "Statement", rows };
const found = statementHeader(rows);
const parsed = () =>
  parseStatementRows(
    sheet,
    found.index,
    found.columns,
    "split",
    "day-first",
    true,
  );

describe("bank statement dates and amounts", () => {
  it("reads Thai digits and Buddhist years, short English dates, and the selected numeric order", () => {
    expect(statementDate("๒๙/๐๒/๒๕๗๑ 8:19")).toEqual({
      date: "2028-02-29",
      time: "08:19:00",
    });
    expect(statementDate("19 พ.ย. 69")?.date).toBe("2026-11-19");
    expect(statementDate("05 MAY 07")?.date).toBe("2007-05-05");
    expect(statementDate("11/05/2026", "month-first")?.date).toBe("2026-11-05");
    expect(statementDate("2026-02-29")).toBeNull();
  });
  it("reads exact baht values without interpreting malformed grouping", () => {
    expect(statementMoney("฿1,234.56")).toBe(1234.56);
    expect(statementMoney("1,234.56 DR")).toBe(-1234.56);
    expect(statementMoney("(100.75)")).toBe(-100.75);
    expect(statementMoney("1,0.5")).toBeNull();
    expect(statementMoney("USD 44.00")).toBeNull();
    expect(statementMoney(2.100000000000001)).toBe(2.1);
  });
  it("finds the Thai header, excludes balances and ambiguous entries, and reconciles the actual movements", () => {
    expect(found.index).toBe(1);
    expect(statementIdentity(rows[0].join(" "))).toEqual({
      bank: "KBank",
      accountLast4: "1234",
      statementKind: "bank",
    });
    const result = parsed();
    expect(
      result.rows.map(({ date, income, expense, possibleTransfer }) => [
        date,
        income,
        expense,
        possibleTransfer,
      ]),
    ).toEqual([
      ["2026-11-18", 0, 450.25, false],
      ["2026-11-19", 900.5, 0, true],
    ]);
    expect(result.issues.map(({ line }) => line)).toEqual([6, 7]);
    expect(result.balanceIssues.size).toBe(0);
    expect(result.reconciled).toBe(2);
  });
  it("honors signed amounts and explicit debit or credit indicators", () => {
    const rows = [
      ["Date", "Description", "Amount", "DR/CR", "Currency"],
      ["11/19/2026", "Refund", 40, "CR", "THB"],
      ["11/20/2026", "Grocery", 30.5, "DR", "THB"],
      ["11/21/2026", "Travel", 55, "DR", "USD"],
    ];
    const detected = statementHeader(rows);
    const result = parseStatementRows(
      { name: "Sheet", rows },
      detected.index,
      detected.columns,
      "signed",
      "month-first",
      true,
    );
    expect(
      result.rows.map(({ date, income, expense }) => [date, income, expense]),
    ).toEqual([
      ["2026-11-19", 40, 0],
      ["2026-11-20", 0, 30.5],
    ]);
    expect(result.issues).toEqual([
      { line: 4, reason: "This row uses a different currency." },
    ]);
  });
});

describe("PDF statement table extraction", () => {
  const line = (y: number, items: [string, number, number][]): PdfMark[] =>
    items.map(([text, left, right]) => ({ text, left, right, y }));

  it("distinguishes card billing from bank account headers and reads only masked suffixes", () => {
    expect(
      statementIdentity(
        "CardX\nใบแจ้งยอดบัตรเครดิต\nหมายเลขบัตรเครดิต 5555-XXXX-XXXX-1172\nAccount No. XXX-XXX-9999",
      ),
    ).toEqual({
      bank: "CardX",
      statementKind: "card",
      accountLast4: "1172",
    });
    expect(
      statementIdentity("SCB Historical Statement\nAccount No. xxx-xxx733-8"),
    ).toEqual({
      bank: "SCB",
      statementKind: "bank",
      accountLast4: "7338",
    });
    expect(
      statementIdentity("KBank\nCredit Amount").statementKind,
    ).toBeUndefined();
    expect(
      statementIdentity(
        "Credit Card Statement\nCard No. XXXX-4812\nCard No. XXXX-7815",
      ).mixed,
    ).toBe(true);
  });
  it("keeps card charges and identifies payments, credit adjustments, and cash advances for review", () => {
    const rows = [
      ["Date", "Transaction Details", "Amount"],
      ["07/11/2026", "Cafe", "350.80"],
      ["08/11/2026", "ชำระบัตรเครดิต", "400.00"],
      ["09/11/2026", "Merchant REFUND", "20.00 CR"],
      ["10/11/2026", "CASH ADVANCE", "300.00"],
      ["11/11/2026", "Annual fee", "250.00 DR"],
    ];
    const { index, columns } = statementHeader(rows);
    const result = parseStatementRows(
      { name: "Card", rows },
      index,
      columns,
      "signed",
      "day-first",
      false,
      "card",
    );
    expect(
      result.rows.map(({ income, expense, adjustment }) => [
        income,
        expense,
        adjustment,
      ]),
    ).toEqual([
      [0, 350.8, undefined],
      [0, 400, "card repayment"],
      [20, 0, "card credit or refund"],
      [0, 300, "cash advance"],
      [0, 250, undefined],
    ]);
  });
  it("flags explicit bank withdrawals for card repayment while retaining ordinary payment deposits", () => {
    const rows = [
      ["Date", "Description", "Deposit", "Withdrawal"],
      ["07/11/2026", "Payment received", "830.00", ""],
      ["09/11/2026", "Payment to credit card", "", "120.00"],
    ];
    const { index, columns } = statementHeader(rows);
    const result = parseStatementRows(
      { name: "Bank", rows },
      index,
      columns,
      "split",
      "day-first",
      true,
    );
    expect(result.rows.map(({ adjustment }) => adjustment)).toEqual([
      undefined,
      "card repayment",
    ]);
  });
  it("keeps an SCB-style description after the balance and treats debit and credit as separate columns", () => {
    const doc = statementPdfTable([
      [
        ...line(760, [["SCB Historical Statement", 30, 180]]),
        ...line(742, [["Account No. xxx-xxx733-8", 30, 208]]),
        ...line(697, [
          ["Date/Time", 35, 85],
          ["Code", 133, 155],
          ["Channel", 171, 211],
          ["Withdrawal (Debit)", 234, 317],
          ["Deposit (Credit)", 327, 400],
          ["Balance", 431, 462],
          ["Description", 478, 540],
        ]),
        ...line(683, [
          ["Balance Forward", 151, 224],
          ["500.00", 435, 462],
        ]),
        ...line(669, [
          ["17/11/2026 08:19", 35, 118],
          ["XW", 133, 147],
          ["BCMS", 171, 198],
          ["14.50", 267, 294],
          ["485.50", 435, 462],
          ["Groceries", 478, 531],
        ]),
        ...line(655, [
          ["17/11/2026 09:04", 35, 118],
          ["XD", 133, 147],
          ["BCMS", 171, 198],
          ["100.00", 368, 398],
          ["585.50", 435, 462],
          ["Refund", 478, 512],
        ]),
      ],
    ]);
    expect(doc).toMatchObject({ bank: "SCB", accountLast4: "7338" });
    const table = doc.sheets[0];
    const { index, columns } = statementHeader(table.rows);
    const result = parseStatementRows(
      table,
      index,
      columns,
      "split",
      "day-first",
      true,
    );
    expect(
      result.rows.map(({ note, income, expense }) => [note, income, expense]),
    ).toEqual([
      ["Groceries", 0, 14.5],
      ["Refund", 100, 0],
    ]);
    expect(result.reconciled).toBe(2);
  });
  it("reads First Choice rows and posting dates under graphical headers", async () => {
    const purchase = (
      y: number,
      date: string,
      posted: string,
      note: string,
      amount: string,
    ) =>
      line(y, [
        [date, 52, 86],
        [posted, 113, 147],
        [note, 167, 330],
        [amount, 540, 569],
      ]);
    const firstPage = [
      ...line(735, [["Billing Statement / Receipt", 389, 565]]),
      ...line(716, [["หมายเลขบัตร", 269, 308]]),
      ...line(712, [["4444 44XX XXXX 1024", 333, 407]]),
      ...line(708, [["Card Number", 269, 316]]),
      ...line(694, [
        ["18/11/69", 337, 372],
        ["05/12/69", 485, 519],
      ]),
      ...line(680, [["Minimum Payment Due", 417, 485]]),
      ...line(458, [["บัตรเครดิตกรุงศรี / Credit Card", 42, 255]]),
      ...line(390, [
        ["Previous balance", 168, 239],
        ["260.00", 541, 569],
      ]),
      ...purchase(374, "03/11/69", "04/11/69", "Mobile banking transfer", "-120.00"),
      ...line(362, [
        ["/ Total Payments", 441, 505],
        ["-120.00", 541, 569],
      ]),
      ...purchase(288, "12/11/69", "13/11/69", "Corner shop", "75.25"),
    ];
    const secondPage = [
      ...purchase(690, "13/11/69", "14/11/69", "Book shop", "145.50"),
      ...purchase(677, "14/11/69", "15/11/69", "Return credit", "-20.00"),
      ...line(245, [
        ["/ Transaction Amount", 425, 505],
        ["200.75", 540, 569],
      ]),
      ...line(232, [
        ["/ Total Payment Due For Credit Card", 369, 505],
        ["340.75", 540, 569],
      ]),
    ];
    const notice = line(735, [["Card statement terms", 34, 174]]);
    const doc = statementPdfTable([firstPage, secondPage, notice]);
    expect(doc).toMatchObject({
      bank: "Krungsri",
      verifiedBank: "Krungsri",
      accountLast4: "1024",
      statementKind: "card",
      warnings: [],
    });
    const table = doc.sheets[0];
    expect(table.rows[2].slice(0, 2)).toEqual(["12/11/69", "13/11/69"]);
    const { index, columns } = statementHeader(table.rows);
    const result = parseStatementRows(
      table, index, columns, "signed", "day-first", false, "card",
    );
    expect(result.issues).toEqual([]);
    expect(
      result.rows.map(({ date, postedDate, income, expense, adjustment }) => [
        date, postedDate, income, expense, adjustment,
      ]),
    ).toEqual([
      ["2026-11-03", "2026-11-04", 120, 0, "card repayment"],
      ["2026-11-12", "2026-11-13", 0, 75.25, undefined],
      ["2026-11-13", "2026-11-14", 0, 145.5, undefined],
      ["2026-11-14", "2026-11-15", 20, 0, "card credit or refund"],
    ]);
    const [charge] = result.rows.filter((row) => !row.adjustment);
    const target = { kind: "card", id: "first-choice-fixture" } as const;
    const [candidate] = await fingerprintStatement(
      [charge], "Krungsri", "1024", target,
    );
    const [older] = await fingerprintStatement(
      [{ ...charge, postedDate: undefined }], "Krungsri", "1024", target,
    );
    expect(candidate.statement.postedDate).toBe("2026-11-13");
    expect(candidate.statement.key).toBe(older.statement.key);
    expect(statementPdfTable([firstPage, secondPage.slice(4)]).warnings).toEqual(
      [expect.stringContaining("differ from the statement's transaction total")],
    );
    expect(() =>
      statementPdfTable([
        firstPage,
        [
          ...line(730, [["Card Number", 269, 316]]),
          ...line(726, [["4444 44XX XXXX 9087", 333, 407]]),
          ...secondPage,
        ],
      ]),
    ).toThrow(/multiple card numbers/);
  });
  it("asks for a readable export when a PDF has no text", () => {
    expect(() => statementPdfTable([[]])).toThrow(/scan or photo/);
  });
});

describe("statement import and backup", () => {
  it("deduplicates repeat imports per destination, recognizes old keys, and rejects a mismatch atomically", async () => {
    const storage = new Map<string, string>();
    const store = createLedgerStore(
      {
        getItem: (key) => storage.get(key) ?? null,
        setItem: (key, value) => {
          storage.set(key, value);
        },
        removeItem: (key) => {
          storage.delete(key);
        },
      },
      emptyWorkbook(),
      "fresh",
    );
    const draft = {
      bank: "KBank",
      lastDigits: "01234",
      color: "#223344",
      color2: "#662244",
    };
    const savings = store.saveAccount({ ...draft, name: "Savings" });
    const shared = store.saveAccount({ ...draft, name: "Shared" });
    const rows = parsed().rows;
    const read = async (account?: string, ending = "1234") =>
      (
        await fingerprintStatement(
          rows,
          "KBank",
          ending,
          account ? { kind: "bank", id: account } : undefined,
        )
      ).map(({ date, note, income, expense, statement }) => ({
        date,
        note,
        income,
        expense,
        statement,
        account,
        categories: {},
      }));
    const legacy = await read();
    const first = await read(savings.id);
    const second = await read(shared.id);
    expect(() =>
      store.importStatement([
        { ...first[0] },
        {
          ...first[1],
          statement: { ...first[1].statement, accountLast4: "1111" },
        },
      ]),
    ).toThrow(/selected destination ends in 1234/);
    expect(store.getSnapshot().transactions).toHaveLength(0);
    store.importStatement([legacy[0]]);
    expect(store.importStatement(first)).toMatchObject({ duplicates: 1 });
    expect(store.importStatement(first)).toMatchObject({ duplicates: 2 });
    expect(
      (await read(savings.id, "")).map((row) => row.statement.key),
    ).toEqual(first.map((row) => row.statement.key));
    expect(store.importStatement(second)).toMatchObject({ duplicates: 1 });
    expect(store.getSnapshot().transactions.map((row) => row.account)).toEqual([
      undefined,
      savings.id,
      shared.id,
    ]);
    expect(store.importStatement([legacy[1]])).toMatchObject({ duplicates: 1 });
  });
  it("distinguishes identical rows and different accounts while detecting re-imports", async () => {
    const row = parsed().rows[0];
    const first = await fingerprintStatement([row, row], "KBank", "1234");
    const same = await fingerprintStatement([row, row], "KBank", "1234");
    const other = await fingerprintStatement([row], "KBank", "6789");
    expect(first).toEqual(same);
    expect(
      new Set([...first, ...other].map((entry) => entry.statement.key)).size,
    ).toBe(3);
  });
  it("commits a batch once, skips duplicates, and keeps source metadata when edited or backed up", async () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        values.set(key, value);
      },
      removeItem: (key: string) => {
        values.delete(key);
      },
    };
    const store = createLedgerStore(storage, emptyWorkbook(), "fresh");
    const before = store.saveTransaction({
      id: "",
      date: "2026-11-17",
      income: 5,
      expense: 0,
      categories: {},
    });
    const imported = (
      await fingerprintStatement(parsed().rows, "KBank", "1234")
    ).map(({ date, note, income, expense, statement }) => ({
      date,
      note,
      income,
      expense,
      statement,
      categories: {},
    }));
    expect(() =>
      store.importStatement([imported[0], { ...imported[1], date: "invalid" }]),
    ).toThrow(/valid date/);
    expect(store.getSnapshot().transactions).toHaveLength(1);
    const first = store.importStatement(imported);
    expect(first.added).toHaveLength(2);
    expect(store.importStatement(imported)).toEqual({
      added: [],
      duplicates: 2,
    });
    store.saveTransaction(
      { ...first.added[0], note: "Edited merchant" },
      first.added[0].id,
    );
    const duplicate = store.saveTransaction(
      first.added[0],
      first.added[0].id,
      true,
    );
    expect(duplicate.statement).toBeUndefined();
    const restored = parseBackup(backupSource(store.getSnapshot()));
    expect(restored.transactions[0]).toEqual({ ...before, source: "local" });
    const bankRows = Finance.filter(restored.transactions, { bank: "KBank" });
    expect(bankRows.map(({ statement }) => statement)).toEqual(
      imported.map(({ statement }) => statement),
    );
    expect(Finance.totals(bankRows)).toMatchObject({
      income: 900.5,
      expense: 450.25,
    });
  });
});
