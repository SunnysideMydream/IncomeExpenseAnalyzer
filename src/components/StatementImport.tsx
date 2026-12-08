import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  FileText,
  FileUp,
  ShieldCheck,
} from "lucide-react";
import { EMPTY_FILTERS, useApp } from "../context";
import { baht2, Finance, signedMoney } from "../lib/finance";
import { dateText } from "../lib/recurring";
import { readStatementFile } from "../lib/statement-files";
import {
  fingerprintStatement,
  parseStatementRows,
  statementHeader,
  statementIdentity,
  StatementPasswordError,
  statementText,
  type Column,
  type ColumnMap,
  type DateOrder,
  type StatementCandidate,
  type StatementFile,
  type StatementRow,
} from "../lib/statement-import";
import {
  bankStatementDestination,
  cardStatementDestination,
  isBankName,
  STATEMENT_BANKS,
  statementDestinationError,
  statementDuplicates,
  type StatementKind,
  type StatementTarget,
} from "../lib/statement-source";
import { Select } from "./ui/select";
import "../statement-import.css";

type Review = {
  candidates: StatementCandidate[];
  omitted: StatementRow[];
  issues: { line: number; reason: string }[];
  balanceIssues: Set<number>;
  reconciled: number;
};
const pageSize = 16;

function ImportField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="statement-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export default function StatementImport({
  target,
}: {
  target?: StatementTarget;
}) {
  const {
    model,
    store,
    notify,
    close,
    navigate,
    transactionSaved,
    setFilters,
    setTxMode,
  } = useApp();
  const input = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const [fileName, setFileName] = useState("");
  const [lockedFile, setLockedFile] = useState<File>();
  const [document, setDocument] = useState<StatementFile>();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const [kind, setKind] = useState<StatementKind | "">(target?.kind || "");
  const [targetId, setTargetId] = useState(target?.id || "");
  const [source, setSource] = useState<ReturnType<typeof statementIdentity>>();
  const [bank, setBank] = useState("");
  const [otherBank, setOtherBank] = useState("");
  const [last4, setLast4] = useState("");
  const [sheetIndex, setSheetIndex] = useState(0);
  const [header, setHeader] = useState(0);
  const [columns, setColumns] = useState<ColumnMap>({});
  const [mode, setMode] = useState<"split" | "signed">("split");
  const [order, setOrder] = useState<DateOrder>("day-first");
  const [positive, setPositive] = useState(true);
  const [review, setReview] = useState<Review>();
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [skipTransfers, setSkipTransfers] = useState(false);
  const [incomeCategory, setIncomeCategory] = useState("");
  const [expenseCategory, setExpenseCategory] = useState("");
  const [page, setPage] = useState(0);
  const sheet = document?.sheets[sheetIndex];
  const accounts = model.activeAccounts.map(bankStatementDestination);
  const cards = model.cards.map(cardStatementDestination);
  const destinations = kind === "card" ? cards : accounts;
  const destination = destinations.find((item) => item.id === targetId);
  const bankFromField = bank === "Other bank" ? otherBank.trim() : bank;
  const pdfIssuer = document?.kind === "pdf" ? source?.bank : undefined;
  const issuer = pdfIssuer || destination?.bank || bankFromField;
  const showIssuerField = !pdfIssuer && !destination?.bank;
  const ending = source?.accountLast4 || last4 || destination?.last4;
  const sourceLabel =
    kind === "card" ? "Card statement" : "Bank account statement";
  const mismatch =
    source?.statementKind && kind && source.statementKind !== kind
      ? `This file looks like a ${source.statementKind === "card" ? "card" : "bank account"} statement. Choose the matching statement type.`
      : destination
        ? statementDestinationError(
            destination,
            source?.bank,
            source?.accountLast4 || last4,
          )
        : "";

  useEffect(() => () => request.current?.abort(), []);

  const known = useMemo(
    () => statementDuplicates(model.transactions),
    [model.transactions],
  );
  const available =
    review?.candidates.filter((row) => !known.has(row.statement, targetId)) ||
    [];
  const duplicates = (review?.candidates.length || 0) - available.length;
  const transferCount = available.filter((row) => row.possibleTransfer).length;
  const selected = available.filter(
    (row) =>
      !excluded.has(row.statement.key) &&
      !(skipTransfers && row.possibleTransfer),
  );
  const total = selected.reduce(
    (sum, row) => ({
      income: sum.income + Math.round(row.income * 100),
      expense: sum.expense + Math.round(row.expense * 100),
    }),
    { income: 0, expense: 0 },
  );
  const pageCount = Math.max(
    1,
    Math.ceil((review?.candidates.length || 0) / pageSize),
  );
  const at = Math.min(page, pageCount - 1);

  function applySheet(
    data: StatementFile,
    index: number,
    indexOfHeader?: number,
  ) {
    const rows = data.sheets[index].rows;
    const found =
      indexOfHeader === undefined
        ? statementHeader(rows)
        : {
            ...statementHeader([rows[indexOfHeader] || []]),
            index: indexOfHeader,
          };
    setSheetIndex(index);
    setHeader(found.index < 0 && indexOfHeader === undefined ? 0 : found.index);
    setColumns(found.columns);
    setMode(
      found.columns.income === undefined && found.columns.expense === undefined
        ? "signed"
        : "split",
    );
    if (indexOfHeader !== undefined) return;
    const observed =
      data.kind === "pdf"
        ? {
            bank: data.verifiedBank,
            accountLast4: data.accountLast4,
            statementKind: data.statementKind,
          }
        : statementIdentity(
            rows
              .slice(0, Math.max(0, found.index))
              .map((row) => row.join(" "))
              .join("\n"),
          );
    setSource(observed);
    const nextKind =
      target?.kind ||
      observed.statementKind ||
      (data.kind === "pdf" ? "" : "bank");
    setKind(nextKind);
    const matches =
      observed.accountLast4 && nextKind
        ? (nextKind === "card" ? cards : accounts).filter(
            (item) =>
              item.last4 === observed.accountLast4 &&
              !statementDestinationError(
                item,
                observed.bank,
                observed.accountLast4,
              ),
          )
        : [];
    setTargetId(target?.id || (matches.length === 1 ? matches[0].id : ""));
    const hint = observed.bank || data.bank || "";
    const listed = STATEMENT_BANKS.some((name) => name === hint);
    setBank(listed || !hint ? hint : "Other bank");
    setOtherBank(listed ? "" : hint);
    setLast4(observed.accountLast4 || "");
    setPositive(nextKind !== "card");
  }

  async function read(file: File, password = "") {
    request.current?.abort();
    const task = new AbortController();
    request.current = task;
    setError("");
    setFileName(file.name);
    setDocument(undefined);
    setReview(undefined);
    setBusy("Reading statement…");
    try {
      const data = await readStatementFile(file, password, task.signal);
      if (task.signal.aborted) return;
      const bestSheet = data.sheets.reduce(
        (best, candidate, index, sheets) =>
          statementHeader(candidate.rows).score >
          statementHeader(sheets[best].rows).score
            ? index
            : best,
        0,
      );
      setLockedFile(undefined);
      setDocument(data);
      setOrder("day-first");
      applySheet(data, bestSheet);
    } catch (problem) {
      if (task.signal.aborted) return;
      setLockedFile(
        problem instanceof StatementPasswordError ? file : undefined,
      );
      setError(
        problem instanceof Error
          ? problem.message
          : "Could not open the statement.",
      );
    } finally {
      if (request.current === task && !task.signal.aborted) setBusy("");
    }
  }

  async function prepare(event: FormEvent) {
    event.preventDefault();
    if (!document || !sheet || busy) return;
    setError("");
    if (!kind)
      return setError("Choose bank account or card for this statement.");
    if (source?.mixed)
      return setError(
        "This worksheet contains multiple statements. Import one statement at a time.",
      );
    if (mismatch) return setError(mismatch);
    if (
      (document.kind === "pdf" || kind === "card" || targetId) &&
      !destination
    )
      return setError(
        `Choose the ${kind === "card" ? "card" : "bank account"} this statement belongs to.`,
      );
    if (!isBankName(issuer))
      return setError("Choose or enter the statement issuer.");
    if (last4 && !/^\d{4}$/.test(last4))
      return setError("Enter four account digits or leave the field blank.");
    if (
      columns.date === undefined ||
      (mode === "signed"
        ? columns.amount === undefined
        : columns.income === undefined && columns.expense === undefined)
    )
      return setError("Choose a date column and at least one amount column.");
    const used = [
      columns.date,
      kind === "card" ? columns.posted : undefined,
      columns.note,
      columns.balance,
      columns.reference,
      columns.currency,
      ...(mode === "split"
        ? [columns.income, columns.expense]
        : [columns.amount, columns.direction]),
    ].filter((value) => value !== undefined);
    if (new Set(used).size !== used.length)
      return setError("Assign a different source column to each field.");
    setBusy("Checking rows…");
    const task = new AbortController();
    request.current = task;
    try {
      const result = parseStatementRows(
        sheet,
        header,
        columns,
        mode,
        order,
        positive,
        kind,
      );
      const omitted =
        kind === "card" ? result.rows.filter((row) => row.adjustment) : [];
      const candidates = await fingerprintStatement(
        kind === "card"
          ? result.rows.filter((row) => !row.adjustment)
          : result.rows,
        issuer,
        ending,
        destination ? { kind, id: destination.id } : undefined,
      );
      if (task.signal.aborted) return;
      setExcluded(
        new Set(
          candidates
            .filter((row) => row.adjustment === "card repayment")
            .map((row) => row.statement.key),
        ),
      );
      setSkipTransfers(false);
      setPage(0);
      setReview({ ...result, candidates, omitted });
    } catch (problem) {
      if (!task.signal.aborted)
        setError(
          problem instanceof Error
            ? problem.message
            : "Could not prepare this statement in the browser.",
        );
    } finally {
      if (request.current === task && !task.signal.aborted) setBusy("");
    }
  }

  async function save() {
    if (busy || !selected.length) return;
    setError("");
    setBusy("Importing…");
    const task = new AbortController();
    request.current = task;
    const rows = selected.map(({ date, note, income, expense, statement }) => {
      const category = income > 0 ? incomeCategory : expenseCategory;
      return {
        date,
        income,
        expense,
        statement,
        account: kind === "bank" ? destination?.id : undefined,
        card: kind === "card" ? destination?.id : undefined,
        note:
          note ||
          (kind === "card"
            ? "Card purchase"
            : income > 0
              ? "Statement deposit"
              : "Statement withdrawal"),
        category,
        categories: expense > 0 && category ? { [category]: expense } : {},
      };
    });
    try {
      const commit = () => store.importStatement(rows);
      const result = navigator.locks
        ? await navigator.locks.request(
            "moneywise-statement-import",
            { signal: task.signal },
            commit,
          )
        : commit();
      if (result.added.length === 0) {
        setError("These entries were already imported.");
        return;
      }
      const newest = result.added.reduce(
        (latest, row) => (row.date > latest ? row.date : latest),
        result.added[0].date,
      );
      transactionSaved(newest);
      setTxMode("day");
      setFilters({
        ...EMPTY_FILTERS,
        bank: issuer,
        account: kind === "bank" ? destination?.id : undefined,
        card: kind === "card" ? destination?.id || "" : "",
      });
      close();
      navigate("transactions");
      notify(
        "Imported " +
          result.added.length +
          (result.added.length === 1 ? " transaction." : " transactions.") +
          (result.duplicates
            ? " " + result.duplicates + " already in the ledger."
            : ""),
      );
    } catch (problem) {
      if (!task.signal.aborted)
        setError(
          problem instanceof Error
            ? problem.message
            : "Could not save the import.",
        );
    } finally {
      if (request.current === task && !task.signal.aborted) setBusy("");
    }
  }

  const sourceWidth = Math.max(
    0,
    ...(sheet?.rows.slice(0, 45).map((row) => row.length) || []),
  );
  const sourceOptions = [
    { value: "", label: "Choose column" },
    ...Array.from({ length: sourceWidth }, (_, index) => {
      const heading = sheet?.rows[header]?.[index];
      return {
        value: String(index),
        label: heading ? String(heading).slice(0, 95) : "Column " + (index + 1),
      };
    }),
  ];
  function columnField(role: Column, label: string) {
    return (
      <ImportField label={label}>
        <Select
          label={label}
          value={columns[role] === undefined ? "" : String(columns[role])}
          options={sourceOptions}
          onChange={(value) =>
            setColumns((previous) => ({
              ...previous,
              [role]: value === "" ? undefined : Number(value),
            }))
          }
        />
      </ImportField>
    );
  }
  function categoryOptions(type: "Income" | "Expense") {
    return [
      { value: "", label: "Uncategorized" },
      ...model.categories
        .filter(
          (name) =>
            model.meta(name).type === type || model.meta(name).type === "Both",
        )
        .map((value) => ({ value, label: value })),
    ];
  }

  return (
    <div className="statement-import">
      {!review && (
        <>
          <div
            className="statement-upload"
            data-dragging={over || undefined}
            onDragOver={(event) => {
              event.preventDefault();
              if (!busy) setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(event) => {
              event.preventDefault();
              setOver(false);
              const file = event.dataTransfer.files[0];
              if (!busy && file) void read(file);
            }}
          >
            <span className="statement-file-icon">
              <FileText aria-hidden="true" size={23} />
            </span>
            <div>
              <strong>{fileName || "Bank or card statement"}</strong>
              <span>PDF, CSV or XLSX · THB · up to 20 MB</span>
            </div>
            <button
              className="secondary"
              type="button"
              disabled={Boolean(busy)}
              onClick={() => input.current?.click()}
            >
              <FileUp size={15} /> {fileName ? "Replace file" : "Choose file"}
            </button>
            <input
              type="file"
              hidden
              ref={input}
              aria-label="Statement file"
              accept=".pdf,.csv,.tsv,.xlsx"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) void read(file);
              }}
            />
          </div>
          {!document && !lockedFile && (
            <p className="statement-privacy">
              <ShieldCheck size={15} /> Files are read on this device.
            </p>
          )}
        </>
      )}
      {lockedFile && !document && (
        <form
          className="statement-password"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const password = String(
              new FormData(form).get("statement-password") || "",
            );
            form.reset();
            void read(lockedFile, password);
          }}
        >
          <ImportField label="PDF password">
            <input
              name="statement-password"
              type="password"
              autoComplete="off"
              aria-label="PDF password"
              required
            />
          </ImportField>
          <button className="primary" type="submit" disabled={Boolean(busy)}>
            Unlock PDF
          </button>
        </form>
      )}
      {document && sheet && !review && (
        <form className="statement-config" onSubmit={prepare}>
          <fieldset>
            <legend>Statement destination</legend>
            {(source?.statementKind || source?.bank || source?.accountLast4) && (
              <p className="statement-detected">
                {source.statementKind
                  ? source.statementKind === "card"
                    ? "Detected card statement"
                    : "Detected bank account statement"
                  : "Detected statement details"}
                {source.bank ? ` · ${source.bank}` : ""}
                {source.accountLast4 ? ` · •••• ${source.accountLast4}` : ""}
              </p>
            )}
            {document.kind === "pdf" && !source?.statementKind && (
              <p className="statement-warning">
                The document type is unclear. Confirm the statement type and
                destination before reviewing.
              </p>
            )}
            <div className="statement-field-grid">
              <ImportField label="Statement type">
                <Select
                  label="Statement type"
                  value={kind}
                  onChange={(value) => {
                    const next =
                      value === "bank" || value === "card" ? value : "";
                    setKind(next);
                    setTargetId(target?.kind === next ? target?.id || "" : "");
                    setPositive(next !== "card");
                    setError("");
                  }}
                  options={[
                    { value: "", label: "Choose statement type" },
                    { value: "bank", label: "Bank account statement" },
                    { value: "card", label: "Card statement" },
                  ]}
                />
              </ImportField>
              {kind && (
                <ImportField
                  label={
                    kind === "card"
                      ? "Destination card"
                      : "Destination bank account"
                  }
                >
                  <Select
                    label={
                      kind === "card"
                        ? "Destination card"
                        : "Destination bank account"
                    }
                    value={targetId}
                    onChange={(id) => {
                      setTargetId(id);
                      setError("");
                    }}
                    options={[
                      {
                        value: "",
                        label:
                          document.kind !== "pdf" && kind === "bank"
                            ? "Unassigned bank transactions"
                            : kind === "card"
                              ? "Choose a card"
                              : "Choose a bank account",
                      },
                      ...destinations.map(({ id, label }) => ({
                        value: id,
                        label,
                      })),
                    ]}
                  />
                </ImportField>
              )}
              {showIssuerField && (
                <ImportField label="Issuer">
                  <Select
                    label="Statement bank"
                    value={bank}
                    onChange={setBank}
                    options={[
                      { value: "", label: "Choose bank" },
                      ...STATEMENT_BANKS.map((value) => ({
                        value,
                        label: value,
                      })),
                    ]}
                  />
                </ImportField>
              )}
              {!source?.accountLast4 && (
                <ImportField
                  label={
                    kind === "card"
                      ? "Card ending (optional)"
                      : "Account ending (optional)"
                  }
                >
                  <input
                    aria-label={
                      kind === "card" ? "Card ending" : "Account ending"
                    }
                    value={last4}
                    inputMode="numeric"
                    maxLength={4}
                    placeholder={destination?.last4 || "Last 4 digits"}
                    onChange={(event) =>
                      setLast4(
                        statementText(event.currentTarget.value)
                          .replace(/\D/g, "")
                          .slice(0, 4),
                      )
                    }
                  />
                </ImportField>
              )}
              {showIssuerField && bank === "Other bank" && (
                <ImportField label="Issuer name">
                  <input
                    aria-label="Bank name"
                    value={otherBank}
                    maxLength={60}
                    onChange={(event) =>
                      setOtherBank(event.currentTarget.value)
                    }
                  />
                </ImportField>
              )}
            </div>
            {kind &&
              !destinations.length &&
              (kind === "card" || document.kind === "pdf") && (
                <p className="statement-warning">
                  Add the{" "}
                  {kind === "card"
                    ? "card in Cards"
                    : "bank account in Accounts"}{" "}
                  before importing this statement.
                </p>
              )}
            {mismatch && !error && (
              <p className="statement-warning">{mismatch}</p>
            )}
          </fieldset>
          <fieldset>
            <legend>Transaction columns</legend>
            <div className="statement-field-grid">
              {document.sheets.length > 1 && (
                <ImportField label="Worksheet">
                  <Select
                    label="Worksheet"
                    value={String(sheetIndex)}
                    onChange={(value) => applySheet(document, Number(value))}
                    options={document.sheets.map((item, index) => ({
                      value: String(index),
                      label: item.name,
                    }))}
                  />
                </ImportField>
              )}
              {document.kind !== "pdf" && (
                <ImportField label="Header row">
                  <Select
                    label="Header row"
                    value={String(header)}
                    onChange={(value) =>
                      applySheet(document, sheetIndex, Number(value))
                    }
                    options={[
                      { value: "-1", label: "File has no headers" },
                      ...sheet.rows.slice(0, 45).map((cells, index) => ({
                        value: String(index),
                        label:
                          "Row " +
                          (index + 1) +
                          " · " +
                          cells
                            .filter(Boolean)
                            .slice(0, 3)
                            .join(" / ")
                            .slice(0, 72),
                      })),
                    ]}
                  />
                </ImportField>
              )}
              <ImportField label="Date format">
                <Select
                  label="Statement date format"
                  value={order}
                  onChange={(value) =>
                    setOrder(value === "month-first" ? value : "day-first")
                  }
                  options={[
                    { value: "day-first", label: "Day / month / year" },
                    { value: "month-first", label: "Month / day / year" },
                  ]}
                />
              </ImportField>
              <ImportField label="Amount columns">
                <Select
                  label="Amount columns"
                  value={mode}
                  onChange={(value) =>
                    setMode(value === "signed" ? value : "split")
                  }
                  options={[
                    {
                      value: "split",
                      label:
                        kind === "card"
                          ? "Separate credits and charges"
                          : "Separate deposit and withdrawal",
                    },
                    { value: "signed", label: "Single amount column" },
                  ]}
                />
              </ImportField>
              {columnField("date", "Date")}
              {kind === "card" &&
                columnField("posted", "Posting date (optional)")}
              {columnField("note", "Description")}
              {mode === "split" ? (
                <>
                  {columnField(
                    "income",
                    kind === "card"
                      ? "Payments / credits"
                      : "Money in / deposit",
                  )}
                  {columnField(
                    "expense",
                    kind === "card"
                      ? "Charges / debit"
                      : "Money out / withdrawal",
                  )}
                </>
              ) : (
                <>
                  {columnField("amount", "Amount")}
                  {columnField(
                    "direction",
                    "Debit / credit indicator (optional)",
                  )}
                  <ImportField label="Positive amounts">
                    <Select
                      label="Positive amounts"
                      value={positive ? "in" : "out"}
                      onChange={(value) => setPositive(value === "in")}
                      options={[
                        {
                          value: "in",
                          label:
                            kind === "card" ? "Payments / credits" : "Money in",
                        },
                        {
                          value: "out",
                          label: kind === "card" ? "Charges" : "Money out",
                        },
                      ]}
                    />
                  </ImportField>
                </>
              )}
              {columnField("balance", "Running balance (optional)")}
            </div>
            <details className="statement-source-preview">
              <summary>Preview source columns</summary>
              <div className="statement-source-grid" data-lenis-prevent>
                <table>
                  <thead>
                    <tr>
                      {sourceOptions.slice(1).map((col) => (
                        <th key={col.value}>{col.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sheet.rows
                      .slice(header + 1, header + 4)
                      .map((cells, index) => (
                        <tr key={index}>
                          {sourceOptions.slice(1).map((col) => (
                            <td key={col.value}>
                              {String(cells[Number(col.value)] ?? "")}
                            </td>
                          ))}
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </details>
          </fieldset>
          <div className="statement-actions">
            <button className="primary" type="submit" disabled={Boolean(busy)}>
              Review transactions <ArrowRight size={15} />
            </button>
          </div>
        </form>
      )}
      {review && (
        <section className="statement-review" aria-label="Statement review">
          <header className="statement-review-head">
            <div>
              <h3>
                {destination?.label || issuer}
                {!destination && ending ? " · •••• " + ending : ""}
              </h3>
              <p>
                {sourceLabel} · {fileName}
              </p>
            </div>
            <button
              className="secondary"
              type="button"
              disabled={Boolean(busy)}
              onClick={() => {
                setError("");
                setReview(undefined);
              }}
            >
              Change columns
            </button>
          </header>
          <div className="statement-summary" data-kind={kind} aria-live="polite">
            {kind !== "card" && (
              <div>
                <span>
                  <ArrowDownLeft size={14} /> Money in
                </span>
                <strong>{baht2(total.income / 100)}</strong>
              </div>
            )}
            <div>
              <span>
                <ArrowUpRight size={14} />{" "}
                {kind === "card" ? "Card purchases" : "Money out"}
              </span>
              <strong>{baht2(total.expense / 100)}</strong>
            </div>
            {kind !== "card" && (
              <div>
                <span>Net movement</span>
                <strong>
                  {signedMoney((total.income - total.expense) / 100)}
                </strong>
              </div>
            )}
          </div>
          <p className="statement-review-status">
            {selected.length} selected of {review.candidates.length} readable{" "}
            {review.candidates.length === 1 ? "entry" : "entries"}
            {duplicates > 0 ? " · " + duplicates + " already imported" : ""}
            {review.issues.length > 0
              ? " · " + review.issues.length + " unreadable rows"
              : ""}
          </p>
          {review.omitted.length > 0 && (
            <details className="statement-source-preview statement-omitted">
              <summary>
                {review.omitted.length} card adjustments excluded
              </summary>
              <ul className="statement-issues" data-lenis-prevent>
                {review.omitted.map((row) => (
                  <li key={row.line}>
                    {dateText(row.date)} · {row.note || `Row ${row.line}`} ·{" "}
                    {baht2(row.income || row.expense)} · {row.adjustment}
                  </li>
                ))}
              </ul>
            </details>
          )}
          {Boolean(review.balanceIssues.size) && (
            <p className="statement-warning">
              {review.balanceIssues.size} running{" "}
              {review.balanceIssues.size === 1
                ? "balance differs"
                : "balances differ"}{" "}
              from the parsed movements. Review the marked rows or change the
              column assignments.
            </p>
          )}
          {review.reconciled > 0 && review.balanceIssues.size === 0 && (
            <p className="statement-privacy">
              Running balances match {review.reconciled}{" "}
              {review.reconciled === 1 ? "movement" : "movements"}.
            </p>
          )}
          {document?.warnings?.map((warning) => (
            <p key={warning} className="statement-warning">
              {warning}
            </p>
          ))}
          {Boolean(review.issues.length) && (
            <details className="statement-source-preview">
              <summary>Rows that need review</summary>
              <ul className="statement-issues" data-lenis-prevent>
                {review.issues.map(({ line, reason }) => (
                  <li key={line}>
                    Row {line} · {reason}
                  </li>
                ))}
              </ul>
            </details>
          )}
          {Boolean(available.length) && (
            <>
              <div className="statement-field-grid">
                {kind !== "card" && (
                  <ImportField label="Income category">
                    <Select
                      label="Statement income category"
                      value={incomeCategory}
                      onChange={setIncomeCategory}
                      options={categoryOptions("Income")}
                    />
                  </ImportField>
                )}
                <ImportField label="Expense category">
                  <Select
                    label="Statement expense category"
                    value={expenseCategory}
                    onChange={setExpenseCategory}
                    options={categoryOptions("Expense")}
                  />
                </ImportField>
              </div>
              <div className="statement-review-controls">
                <button
                  className="link-button"
                  type="button"
                  onClick={() =>
                    setExcluded(
                      selected.length
                        ? new Set(available.map((row) => row.statement.key))
                        : new Set(
                            available
                              .filter(
                                (row) => row.adjustment === "card repayment",
                              )
                              .map((row) => row.statement.key),
                          ),
                    )
                  }
                >
                  {selected.length
                    ? "Clear selection"
                    : "Select all ordinary entries"}
                </button>
                {transferCount > 0 && (
                  <label>
                    <input
                      type="checkbox"
                      checked={skipTransfers}
                      onChange={(event) =>
                        setSkipTransfers(event.currentTarget.checked)
                      }
                    />
                    Skip possible transfers ({transferCount})
                  </label>
                )}
              </div>
            </>
          )}
          {review.candidates.length > 0 ? (
            <div className="statement-preview-list">
              {review.candidates
                .slice(at * pageSize, (at + 1) * pageSize)
                .map((row) => {
                  const key = row.statement.key;
                  const imported = known.has(row.statement, targetId);
                  const skipped = skipTransfers && row.possibleTransfer;
                  return (
                    <label
                      className="statement-preview-row"
                      key={key}
                      data-existing={imported || undefined}
                    >
                      <input
                        type="checkbox"
                        aria-label={"Include row " + row.line}
                        checked={!imported && !skipped && !excluded.has(key)}
                        disabled={imported || skipped || Boolean(busy)}
                        onChange={(event) => {
                          const checked = event.currentTarget.checked;
                          setExcluded((previous) => {
                            const next = new Set(previous);
                            if (checked) next.delete(key);
                            else next.add(key);
                            return next;
                          });
                        }}
                      />
                      <span className="statement-preview-name">
                        <b>
                          {row.note ||
                            (row.income
                              ? "Statement deposit"
                              : "Statement withdrawal")}
                        </b>
                        <small>
                          {dateText(row.date)} {row.date.slice(0, 4)}
                          {row.time ? " · " + row.time.slice(0, 5) : ""}
                          {row.postedDate && row.postedDate !== row.date
                            ? " · Posted " + dateText(row.postedDate)
                            : ""}
                          {row.balance === undefined
                            ? ""
                            : " · Balance " + signedMoney(row.balance)}
                          {imported
                            ? " · Already imported"
                            : row.adjustment === "card repayment"
                              ? " · Possible duplicate of card spending"
                              : row.possibleTransfer
                                ? " · Possible transfer"
                                : ""}
                          {review.balanceIssues.has(row.line)
                            ? " · Check balance"
                            : ""}
                        </small>
                      </span>
                      <strong
                        className={row.income > 0 ? "positive" : "negative"}
                      >
                        {row.income > 0
                          ? "+" + baht2(row.income)
                          : "−" + baht2(row.expense)}
                      </strong>
                    </label>
                  );
                })}
            </div>
          ) : (
            <p className="statement-warning">
              No transactions found. Check the file and column assignments.
            </p>
          )}
          {pageCount > 1 && (
            <div className="statement-pagination">
              <button
                type="button"
                className="secondary"
                disabled={at === 0}
                onClick={() => setPage(at - 1)}
              >
                Previous
              </button>
              <span>
                Page {at + 1} of {pageCount}
              </span>
              <button
                type="button"
                className="secondary"
                disabled={at >= pageCount - 1}
                onClick={() => setPage(at + 1)}
              >
                Next
              </button>
            </div>
          )}
          <div className="statement-actions">
            <button
              type="button"
              className="primary"
              disabled={!selected.length || Boolean(busy)}
              onClick={() => void save()}
            >
              Import {selected.length}{" "}
              {selected.length === 1 ? "transaction" : "transactions"}
            </button>
          </div>
        </section>
      )}
      {busy && (
        <p className="statement-busy" role="status">
          {busy}
        </p>
      )}
      {error && (
        <p className="statement-warning" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
