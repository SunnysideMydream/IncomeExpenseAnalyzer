import type {
  BankAccount,
  Card,
  CardPayment,
  CategoryMeta,
  LedgerState,
  Plan,
  Subscription,
  StorageAdapter,
  Transaction,
  Workbook,
  Workspace,
  WorkspaceProfile,
} from "../types";
import {
  calcPlan,
  COLORS,
  Finance,
  nextMonth,
  normalizeColor,
  RATES,
  TERMS,
} from "./finance";
import {
  createRenewalIndex,
  isReminderDays,
  isRenewalLink,
  renewalKey,
  validateSubscription,
  validateSubscriptions,
} from "./recurring";
import {
  isCardArtwork,
  isCardNetwork,
  isCardFinish,
  isCoverFrame,
  isCoverPhoto,
  isPlanEmoji,
  isPlanGlyph,
} from "./appearance";
import { isSiteIcon } from "./site-icon";
import { isProfileUsername, USERNAME_MAX_LENGTH } from "./profile";
import { cardPaymentKey, cardReminderDate, isCycleDay } from "./statement";
import {
  bankStatementDestination,
  cardStatementDestination,
  isBankName,
  isStatementOrigin,
  knownIssuer,
  statementDestinationError,
  statementDuplicates,
} from "./statement-source";

function validateBankAccount(account: BankAccount) {
  if (
    !account ||
    typeof account.id !== "string" ||
    !/^acct-[a-z\d-]+$/.test(account.id) ||
    typeof account.name !== "string" ||
    !account.name.trim() ||
    account.name.length > 60 ||
    !isBankName(account.bank) ||
    typeof account.lastDigits !== "string" ||
    !/^(?:\d{4,5})?$/.test(account.lastDigits) ||
    typeof account.color !== "string" || !normalizeColor(account.color) ||
    typeof account.color2 !== "string" || !normalizeColor(account.color2) ||
    (account.archived !== undefined && typeof account.archived !== "boolean")
  ) throw Error("Enter an account name, a bank, valid colors and the last 4 or 5 digits (optional).");
}

function accountsFrom(workspace: Workspace) {
  const accounts = Array.isArray(workspace.bankAccounts) ? workspace.bankAccounts : [];
  const activeAccounts = accounts.filter((account) => !account.archived);
  const defaultAccount =
    activeAccounts.find((account) => account.id === workspace.defaultAccountId) ||
    activeAccounts[0];
  return { accounts, activeAccounts, defaultAccount };
}

export const KEYS = {
  transactions: "mw-tx",
  localCards: "mw-cards",
  localPlans: "mw-plans",
  subscriptions: "mw-subscriptions",
  categoryMeta: "mw-category-meta",
  planOverrides: "mw-plan-overrides",
  cardOverrides: "mw-card-overrides",
  theme: "mw-theme",
  txOverrides: "mw-tx-overrides",
  workspace: "mw-workspace",
  budgets: "mw-budgets",
  aliases: "mw-category-aliases",
} as const;
export const DEFAULTS: LedgerState = {
  transactions: [],
  localCards: [],
  localPlans: [],
  subscriptions: [],
  categoryMeta: {},
  planOverrides: {},
  cardOverrides: {},
  theme: "light",
  txOverrides: {},
  workspace: { mode: "workbook" },
  budgets: {},
  aliases: {},
  undo: null,
};
export const emptyWorkbook = (): Workbook => ({
  source: "Personal ledger",
  categories: [],
  records: [],
  months: [],
  installments: [],
  cardCycles: [],
  cardPayments: [],
});
export function readState(
  storage: StorageAdapter,
  mode: Workspace["mode"] = "workbook",
): LedgerState {
  const result = structuredClone(DEFAULTS);
  result.workspace.mode = mode;
  for (const [property, key] of Object.entries(KEYS)) {
    try {
      const raw = storage.getItem(key);
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw);
        if (property === "subscriptions") validateSubscriptions(parsed);
        if (property === "workspace") {
          assertRecord(parsed, "Invalid saved workspace.");
          const workspace = parsed as Partial<Workspace>;
          const accounts = validateWorkspaceAccounts(workspace);
          validateCardPayments(workspace.cardPayments, accounts);
        }
        (result as unknown as Record<string, unknown>)[property] = parsed;
      }
    } catch {
      /* Do not overwrite unreadable storage; the next write remains explicit. */
    }
  }
  return result;
}
export function resolveCategory(name: string, aliases: Record<string, string>) {
  let current = name;
  const seen = new Set<string>();
  while (
    Object.hasOwn(aliases, current) &&
    aliases[current] &&
    !seen.has(current)
  ) {
    seen.add(current);
    current = aliases[current];
  }
  return current;
}

const workbookRecordId = /^base-(?:0|[1-9]\d*)$/;

function isSavedWorkbookCard(
  entry: [string, Partial<Card>],
): entry is [string, Card] {
  const [id, card] = entry;
  return (
    workbookRecordId.test(id) &&
    card?.id === id &&
    typeof card.name === "string" &&
    Boolean(card.name.trim()) &&
    typeof card.last4 === "string" &&
    /^\d{4}$/.test(card.last4) &&
    typeof card.color === "string" &&
    Boolean(normalizeColor(card.color)) &&
    typeof card.status === "string"
  );
}

type SavedPlan = Partial<Plan> &
  Pick<Plan, "id" | "name" | "amount" | "months" | "status">;

function isSavedWorkbookPlan(
  entry: [string, Partial<Plan>],
): entry is [string, SavedPlan] {
  const [id, plan] = entry;
  return (
    workbookRecordId.test(id) &&
    plan?.id === id &&
    typeof plan.name === "string" &&
    Boolean(plan.name.trim()) &&
    typeof plan.amount === "number" &&
    Number.isFinite(plan.amount) &&
    plan.amount >= 0 &&
    typeof plan.months === "number" &&
    Number.isInteger(plan.months) &&
    plan.months > 0 &&
    typeof plan.status === "string"
  );
}

export function selectLedger(state: LedgerState, workbook: Workbook) {
  const data = state.workspace.mode === "fresh" ? emptyWorkbook() : workbook;
  const transactions = Finance.records(
    data.records,
    state.transactions,
    state.txOverrides,
  ).map((row) => {
    const allocations: Record<string, number> = Object.create(null);
    for (const [name, amount] of Object.entries(row.categories || {})) {
      const resolved = resolveCategory(name, state.aliases);
      allocations[resolved] = (allocations[resolved] || 0) + amount;
    }
    return {
      ...row,
      categories: allocations,
      category: row.category
        ? resolveCategory(row.category, state.aliases)
        : "",
    };
  });
  const transactionCategories = new Set(
    transactions.flatMap((row) => [
      row.category,
      ...Object.keys(row.categories),
    ]),
  );
  const knownCategories = [
    ...new Set(
      [
        ...data.categories.map((name) => resolveCategory(name, state.aliases)),
        ...Object.keys(state.categoryMeta),
        ...state.subscriptions.map((item) =>
          item.category ? resolveCategory(item.category, state.aliases) : "",
        ),
        ...transactionCategories,
      ].filter((name): name is string => Boolean(name)),
    ),
  ];
  const removedCategories = new Set(state.workspace.removedCategories || []);
  const categories = knownCategories.filter(
    (name) => !removedCategories.has(name),
  );
  const allCategories = knownCategories.filter(
    (name) => !removedCategories.has(name) || transactionCategories.has(name),
  );
  const meta = (name: string): CategoryMeta => {
    const item = Object.hasOwn(state.categoryMeta, name)
      ? state.categoryMeta[name]
      : undefined;
    return {
      type:
        item && ["Expense", "Income", "Both"].includes(item.type)
          ? item.type
          : "Expense",
      color:
        normalizeColor(item?.color || "") ||
        COLORS[Math.max(0, knownCategories.indexOf(name)) % COLORS.length],
    };
  };
  const removedCards = state.workspace.removedCards || [];
  const removedCardIds = new Set(removedCards.map((card) => card.id));
  const workbookCards = data.cardCycles.map((row, index) => ({
    id: `base-${index}`,
    name: row.card,
    last4: String(3110 + index * 137).slice(-4),
    color: COLORS[(index + 2) % COLORS.length],
    status: row.status || "Active",
    paymentDue: row.paymentDue,
    cycleDue: row.cycleDue,
    ...state.cardOverrides[`base-${index}`],
  }));
  const cardIds = new Set(
    [...workbookCards, ...state.localCards].map(({ id }) => id),
  );
  // Card edits saved by the editors already contain the complete card record.
  const savedWorkbookCards =
    state.workspace.mode === "workbook"
      ? Object.entries(state.cardOverrides ?? {})
        .filter(isSavedWorkbookCard)
        .filter(([id]) => !cardIds.has(id))
        .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
        .map(([, card]) => card)
      : [];
  const cards: Card[] = [
    ...workbookCards,
    ...savedWorkbookCards,
    ...state.localCards,
  ]
    .filter((card) => !removedCardIds.has(card.id))
    .map((card) => ({
      ...card,
      kind: card.kind === "cash" ? "cash" : "credit",
      color2: normalizeColor(card.color2 || "") || "#17211F",
    }));
  const removedPlans = new Set(state.workspace.removedPlans || []);
  const localPlanIds = new Set(state.localPlans.map(({ id }) => id));
  const workbookPlans = data.installments.map((plan, index) => ({
    ...plan,
    id: `base-${index}`,
    ...state.planOverrides[`base-${index}`],
  }));
  const planIds = new Set([...workbookPlans.map(({ id }) => id), ...localPlanIds]);
  const savedWorkbookPlans =
    state.workspace.mode === "workbook"
      ? Object.entries(state.planOverrides ?? {})
        .filter(isSavedWorkbookPlan)
        .filter(([id]) => !planIds.has(id))
        .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
        .map(([, plan]) => plan)
      : [];
  const plans: Plan[] = [
    ...workbookPlans.filter(({ id }) => !localPlanIds.has(id)),
    ...savedWorkbookPlans,
    ...state.localPlans,
  ]
    .filter((plan) => !removedPlans.has(plan.id))
    .map((plan) => {
      const amount = Number(plan.amount || plan.total || 0),
        months = Number(plan.months || 1),
        rate = Number(plan.interestRate ?? plan.rate ?? 0),
        calc = calcPlan(amount, months, rate);
      return {
        ...plan,
        amount,
        months,
        rate,
        interestRate: rate,
        monthly: calc.monthly,
        total: calc.total,
        paidMonths:
          plan.status === "Completed" ? months : Number(plan.paidMonths) || 0,
      };
    });
  const months = Finance.months(
    transactions,
    data.months.map((row) => row.month),
  );
  const cardPayments = state.workspace.cardPayments ?? [];
  const cardPaymentsByBill = new Map(
    cardPayments.map((payment) => [
      cardPaymentKey(payment.cardId, payment.dueDate),
      payment,
    ]),
  );
  const usedCards = new Set([
    ...transactions.map((row) => row.card),
    ...plans.map((plan) => plan.card),
    ...cardPayments.map((payment) => payment.cardId),
  ]);
  const activityCards: Card[] = [
    ...cards,
    ...removedCards
      .filter((card) => usedCards.has(card.id))
      .map((card) => ({ ...card, last4: "", status: "Removed" })),
  ];
  const subscriptions = state.subscriptions.map((item) => ({
    ...item,
    category: item.category
      ? resolveCategory(item.category, state.aliases)
      : "",
  }));
  const renewals = createRenewalIndex(subscriptions, transactions);
  const upcoming = (today = Finance.localDate()) =>
    cards
      .flatMap((card) => {
        let date = cardReminderDate(card, today.slice(0, 7));
        while (date && Finance.validDate(date)) {
          if (date >= today && !cardPaymentsByBill.has(cardPaymentKey(card.id, date)))
            return [{ ...card, date }];
          date = cardReminderDate(card, nextMonth(date.slice(0, 7)));
        }
        return [];
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  return {
    data,
    transactions,
    ...accountsFrom(state.workspace),
    cardPayments,
    cardPaymentsByBill,
    cards,
    activityCards,
    plans,
    subscriptions,
    renewals,
    categories,
    allCategories,
    meta,
    months,
    upcoming,
  };
}
function assertRecord(
  value: unknown,
  message: string,
): asserts value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error(message);
}
function validateWorkspaceAccounts(prefs: Pick<Workspace, "bankAccounts" | "defaultAccountId">) {
  const ids = new Set<string>();
  if (prefs.bankAccounts !== undefined) {
    if (!Array.isArray(prefs.bankAccounts)) throw Error("Invalid bank accounts in backup.");
    for (const account of prefs.bankAccounts) {
      validateBankAccount(account);
      if (ids.has(account.id)) throw Error("Duplicate bank account in backup.");
      ids.add(account.id);
    }
  }
  if (prefs.defaultAccountId !== undefined &&
      !prefs.bankAccounts?.some((account) => account.id === prefs.defaultAccountId && !account.archived))
    throw Error("The default bank account must be active.");
  return ids;
}
function validateCardPayment(payment: CardPayment) {
  if (
    !payment ||
    typeof payment.cardId !== "string" ||
    !payment.cardId.trim() ||
    typeof payment.accountId !== "string" ||
    !payment.accountId
  )
    throw Error("Choose a bank account for this card payment.");
  if (!Finance.validDate(payment.dueDate) || !Finance.validDate(payment.paidDate))
    throw Error("Enter a valid payment date.");
  if (
    !Number.isFinite(payment.amount) ||
    payment.amount <= 0 ||
    payment.amount > 1e12 ||
    Finance.money(payment.amount) !== payment.amount
  )
    throw Error("Enter a positive payment amount with up to two decimal places.");
}
function validateCardPayments(payments: Workspace["cardPayments"], accounts: Set<string>) {
  if (payments === undefined) return;
  if (!Array.isArray(payments)) throw Error("Invalid card payments in backup.");
  const seen = new Set<string>();
  for (const payment of payments) {
    validateCardPayment(payment);
    if (!accounts.has(payment.accountId))
      throw Error("A card payment refers to an unknown bank account.");
    const key = cardPaymentKey(payment.cardId, payment.dueDate);
    if (seen.has(key)) throw Error("Duplicate card payment in backup.");
    seen.add(key);
  }
}
function checkPaymentRevision(saved?: CardPayment, previous?: CardPayment) {
  if (
    saved?.cardId !== previous?.cardId ||
    saved?.dueDate !== previous?.dueDate ||
    saved?.paidDate !== previous?.paidDate ||
    saved?.accountId !== previous?.accountId ||
    saved?.amount !== previous?.amount
  )
    throw Error("This bill’s payment has changed. Reopen the bill and try again.");
}
function validateProfile(profile: Workspace["profile"]) {
  if (profile === undefined) return;
  if (!profile || typeof profile.name !== "string" || profile.name.length > 50)
    throw Error("Invalid workspace name.");
  if (profile.username !== undefined && !isProfileUsername(profile.username))
    throw Error(
      `Use up to ${USERNAME_MAX_LENGTH} characters for your username and leave out @.`,
    );
  if (profile.avatar !== undefined && !isCoverPhoto(profile.avatar))
    throw Error("Invalid profile photo. Choose a JPEG, PNG, or WebP image.");
}

export function validateState(state: LedgerState) {
  validateSubscriptions(state.subscriptions);
  for (const key of ["transactions", "localCards", "localPlans"] as const)
    if (!Array.isArray(state[key]))
      throw Error(`Invalid backup: ${KEYS[key]}.`);
  for (const key of [
    "categoryMeta",
    "planOverrides",
    "cardOverrides",
    "txOverrides",
    "workspace",
    "budgets",
    "aliases",
  ] as const)
    assertRecord(state[key], `Invalid backup: ${KEYS[key]}.`);
  if (!["light", "dark"].includes(state.theme))
    throw Error("Backup theme is invalid.");
  if (!["workbook", "fresh"].includes(state.workspace.mode))
    throw Error("The backup workspace mode is invalid.");
  const validateCard = (item: unknown, partial = false) => {
    assertRecord(item, "Invalid card in backup.");
    for (const field of ["id", "name", "status"]) {
      if (
        (!partial || item[field] !== undefined) &&
        typeof item[field] !== "string"
      )
        throw Error("Invalid card details in backup.");
    }
    if (
      item.last4 !== undefined &&
      (typeof item.last4 !== "string" || !/^\d{4}$/.test(item.last4))
    )
      throw Error("Invalid card last four digits in backup.");
    for (const field of ["color", "color2"]) {
      if (
        item[field] !== undefined &&
        (typeof item[field] !== "string" || !normalizeColor(item[field]))
      )
        throw Error("Invalid card color in backup.");
    }
    if (
      item.kind !== undefined &&
      !["credit", "cash"].includes(item.kind as string)
    )
      throw Error("Invalid card type in backup.");
    if (item.network !== undefined && !isCardNetwork(item.network))
      throw Error("Invalid card network in backup.");
    if (item.finish !== undefined && !isCardFinish(item.finish))
      throw Error("Invalid card finish in backup.");
    if (item.artwork !== undefined && !isCardArtwork(item.artwork))
      throw Error("Invalid card artwork in backup.");
    if (item.issuer !== undefined && !isBankName(item.issuer))
      throw Error("Invalid card issuer in backup.");
    if (
      [item.dueDay, item.statementDay].some(
        (day) => day != null && !isCycleDay(day),
      )
    )
      throw Error("Invalid statement or due day in backup.");
    for (const field of ["paymentDue", "cycleDue", "cycleStart"]) {
      if (item[field] != null && typeof item[field] !== "string")
        throw Error("Invalid card date in backup.");
    }
  };
  const validatePlan = (item: unknown, partial = false) => {
    assertRecord(item, "Invalid installment plan in backup.");
    for (const field of ["id", "name", "status"]) {
      if (
        (!partial || item[field] !== undefined) &&
        typeof item[field] !== "string"
      )
        throw Error("Invalid installment details in backup.");
    }
    for (const field of [
      "amount",
      "months",
      "rate",
      "interestRate",
      "monthly",
      "total",
      "paidMonths",
    ]) {
      if (
        item[field] !== undefined &&
        (!Number.isFinite(item[field]) ||
          Number(item[field]) < 0 ||
          Number(item[field]) > 1e12)
      )
        throw Error("Invalid installment amounts in backup.");
    }
    if (
      item.months !== undefined &&
      (!Number.isInteger(item.months) || Number(item.months) < 1)
    )
      throw Error("Invalid installment term in backup.");
    for (const field of ["startMonth", "card"]) {
      if (item[field] !== undefined && typeof item[field] !== "string")
        throw Error("Invalid installment schedule in backup.");
    }
    if (item.emoji !== undefined && !isPlanEmoji(item.emoji))
      throw Error("Invalid installment icon in backup.");
    if (item.glyph !== undefined && !isPlanGlyph(item.glyph))
      throw Error("Invalid installment glyph in backup.");
    if (item.coverPhoto !== undefined && !isCoverPhoto(item.coverPhoto))
      throw Error("Invalid installment cover photo in backup.");
    if (item.coverFrame !== undefined && !isCoverFrame(item.coverFrame))
      throw Error("Invalid installment cover framing in backup.");
    if (item.siteIcon !== undefined && !isSiteIcon(item.siteIcon))
      throw Error("Invalid installment website icon in backup.");
  };
  for (const [items, validate] of [
    [state.localCards, validateCard],
    [state.localPlans, validatePlan],
  ] as const) {
    const seen = new Set<string>();
    for (const item of items) {
      validate(item);
      if (!item.id || seen.has(item.id))
        throw Error("Duplicate or missing card/plan ID in backup.");
      seen.add(item.id);
    }
  }
  Object.values(state.cardOverrides).forEach((item) =>
    validateCard(item, true),
  );
  Object.values(state.planOverrides).forEach((item) =>
    validatePlan(item, true),
  );
  for (const info of Object.values(state.categoryMeta)) {
    assertRecord(info, "Invalid category in backup.");
    if (
      info.type !== undefined &&
      !["Expense", "Income", "Both"].includes(info.type)
    )
      throw Error("Invalid category type in backup.");
    if (
      info.color !== undefined &&
      (typeof info.color !== "string" || !normalizeColor(info.color))
    )
      throw Error("Invalid category color in backup.");
  }
  const prefs = state.workspace;
  const accountIds = validateWorkspaceAccounts(prefs);
  validateCardPayments(prefs.cardPayments, accountIds);
  validateProfile(prefs.profile);
  if (
    prefs.density !== undefined &&
    !["comfortable", "compact"].includes(prefs.density)
  )
    throw Error("Invalid reading comfort.");
  if (prefs.motion !== undefined && !["full", "reduced"].includes(prefs.motion))
    throw Error("Invalid motion preference.");
  if (
    prefs.soundEffects !== undefined &&
    typeof prefs.soundEffects !== "boolean"
  )
    throw Error("Invalid sound preference.");
  if (
    prefs.pinnedPlans !== undefined &&
    (!Array.isArray(prefs.pinnedPlans) ||
      prefs.pinnedPlans.some((id) => typeof id !== "string"))
  )
    throw Error("Invalid pinned plans.");
  for (const list of [prefs.removedPlans, prefs.removedCategories])
    if (
      list !== undefined &&
      (!Array.isArray(list) ||
        list.some((value) => typeof value !== "string" || !value))
    )
      throw Error("Invalid removed records in backup.");
  if (prefs.removedCards !== undefined) {
    if (!Array.isArray(prefs.removedCards))
      throw Error("Invalid removed cards in backup.");
    const ids = new Set<string>();
    for (const card of prefs.removedCards) {
      validateCard(card, true);
      if (!card.id || !card.name || !card.color || ids.has(card.id))
        throw Error("Invalid removed card in backup.");
      ids.add(card.id);
    }
  }
  if (
    prefs.subscriptionReminderDays !== undefined &&
    !isReminderDays(prefs.subscriptionReminderDays)
  )
    throw Error("Invalid default subscription reminder.");
  const ids = new Set<string>();
  const renewalIds = new Set<string>();
  const statementKeys = new Set<string>();
  state.transactions.forEach((row, index) => {
    Finance.validateTransaction(row);
    if (row.account && !accountIds.has(row.account))
      throw Error("A transaction refers to an unknown bank account.");
    if (row.statement !== undefined) {
      if (!isStatementOrigin(row.statement) || statementKeys.has(row.statement.key))
        throw Error("Invalid or duplicate statement entry in backup.");
      statementKeys.add(row.statement.key);
    }
    if (row.renewal !== undefined) {
      if (!isRenewalLink(row.renewal) || row.income !== 0 || row.expense <= 0)
        throw Error("Invalid linked renewal expense in backup.");
      const key = renewalKey(row.renewal);
      if (renewalIds.has(key))
        throw Error("Duplicate linked renewal in backup.");
      renewalIds.add(key);
    }
    const id = row.id || `legacy-${index}`;
    if (
      typeof id !== "string" ||
      !/^(tx-|legacy-)[a-zA-Z0-9-]+$/.test(id) ||
      ids.has(id)
    )
      throw Error("Transaction IDs in this backup are invalid or duplicated.");
    ids.add(id);
  });
  for (const [id, row] of Object.entries(state.txOverrides)) {
    assertRecord(row, "Invalid workbook transaction edit.");
    if (!/^import-\d{4}-\d{2}-\d{2}-\d+$/.test(id))
      throw Error("Invalid workbook transaction edit.");
    if (row.renewal !== undefined)
      throw Error(
        "Workbook aggregates cannot be linked to individual renewals.",
      );
    if (row.statement !== undefined)
      throw Error("Workbook edits cannot have a statement import ID.");
    if (row.deleted !== true)
      Finance.validateTransaction(row as unknown as Transaction);
    if (row.account && !accountIds.has(String(row.account)))
      throw Error("A workbook entry refers to an unknown bank account.");
  }
  for (const [month, amount] of Object.entries(state.budgets))
    if (
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
      !Number.isFinite(amount) ||
      amount < 0 ||
      amount > 1e12
    )
      throw Error("Invalid monthly budget.");
  for (const value of Object.values(state.aliases))
    if (typeof value !== "string" || !value.trim())
      throw Error("Invalid category rename history.");
  return state;
}
const maxBackupBytes = 10 * 1024 * 1024;

function backupPayload(state: LedgerState, createdAt?: string) {
  return {
    format: "moneywise-backup",
    version: 2,
    ...(createdAt && { createdAt }),
    data: Object.fromEntries(
      Object.entries(KEYS).map(([property, key]) => [
        key,
        state[property as keyof typeof KEYS],
      ]),
    ),
  };
}

export function ledgerSnapshot(state: LedgerState) {
  return JSON.stringify(backupPayload(state));
}

export function parseLedgerSnapshot(text: string): LedgerState {
  if (new TextEncoder().encode(text).length > maxBackupBytes)
    throw Error("Cloud ledger is too large (maximum 10 MB).");
  return readBackupPayload(JSON.parse(text));
}

export type BackupRecords = Pick<ReturnType<typeof selectLedger>, "cards" | "plans">;

export function backupSource(state: LedgerState, visible?: BackupRecords) {
  const workbookCards =
    state.workspace.mode === "workbook"
      ? visible?.cards.filter(({ id }) => workbookRecordId.test(id)) ?? []
      : [];
  const localPlanIds = new Set(state.localPlans.map(({ id }) => id));
  const workbookPlans =
    state.workspace.mode === "workbook"
      ? visible?.plans.filter(({ id }) => workbookRecordId.test(id) && !localPlanIds.has(id)) ?? []
      : [];
  const portable = {
    ...state,
    cardOverrides: {
      ...state.cardOverrides,
      ...Object.fromEntries(workbookCards.map((card) => [card.id, card])),
    },
    planOverrides: {
      ...state.planOverrides,
      ...Object.fromEntries(workbookPlans.map((plan) => [plan.id, plan])),
    },
  };
  const payload = backupPayload(portable, new Date().toISOString());
  return `/* Moneywise backup v2. Import through Moneywise; do not execute. */\nwindow.MONEYWISE_BACKUP_JSON = ${JSON.stringify(JSON.stringify(payload))};\n`;
}
export function parseBackup(text: string): LedgerState {
  if (new TextEncoder().encode(text).length > maxBackupBytes)
    throw Error("Backup file is too large (maximum 10 MB).");
  const lines = text.trim().split(/\r?\n/),
    marker = "window.MONEYWISE_BACKUP_JSON = ";
  if (
    lines.length !== 2 ||
    !/^\/\* Moneywise backup v[12]\. Import through Moneywise; do not execute\. \*\/$/.test(
      lines[0],
    ) ||
    !lines[1].startsWith(marker)
  )
    throw Error("This file does not use the Moneywise backup format.");
  const serialized = lines[1].slice(marker.length).replace(/;$/, "");
  const payload = JSON.parse(JSON.parse(serialized));
  if (
    lines[0] !==
      `/* Moneywise backup v${payload?.version}. Import through Moneywise; do not execute. */`
  )
    throw Error("This is not a supported Moneywise backup.");
  return readBackupPayload(payload);
}

export function parseInstallmentRecovery(text: string): Plan[] {
  if (new TextEncoder().encode(text).length > maxBackupBytes)
    throw Error("Recovery file is too large (maximum 10 MB).");
  if (!text.trimStart().startsWith("{")) {
    return selectLedger(parseBackup(text), emptyWorkbook()).plans
      .filter(({ id }) => workbookRecordId.test(id));
  }
  const file: unknown = JSON.parse(text);
  assertRecord(file, "Invalid installment recovery file.");
  if (
    file.format !== "moneywise-installment-recovery" ||
    file.version !== 1 ||
    !Array.isArray(file.plans)
  )
    throw Error("Choose a Moneywise installment recovery file or savedata.js backup.");
  return validateState({ ...structuredClone(DEFAULTS), localPlans: file.plans }).localPlans
    .filter(({ id }) => workbookRecordId.test(id));
}

function readBackupPayload(payload: unknown): LedgerState {
  assertRecord(payload, "This is not a supported Moneywise backup.");
  const { version, data: values } = payload;
  if (payload.format !== "moneywise-backup" || (version !== 1 && version !== 2))
    throw Error("This is not a supported Moneywise backup.");
  assertRecord(values, "Backup data is missing.");
  for (const key of [
    "mw-tx",
    "mw-cards",
    "mw-plans",
    "mw-category-meta",
    "mw-plan-overrides",
    "mw-card-overrides",
    "mw-theme",
  ])
    if (values[key] === undefined)
      throw Error(`Backup data is missing: ${key}.`);
  if (version === 2 && !values["mw-workspace"])
    throw Error("Backup workspace settings are missing.");
  const state = structuredClone(DEFAULTS);
  for (const [property, key] of Object.entries(KEYS))
    if (values[key] !== undefined)
      (state as unknown as Record<string, unknown>)[property] = values[key];
  return validateState(state);
}
export function createLedgerStore(
  storage: StorageAdapter,
  workbook: Workbook,
  mode: Workspace["mode"] = "workbook",
) {
  let state = readState(storage, mode);
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((listener) => listener());
  function commit(patch: Partial<LedgerState>) {
    const previous: Record<string, string | null> = {};
    for (const property of Object.keys(patch))
      if (property in KEYS) {
        const key = KEYS[property as keyof typeof KEYS];
        previous[key] = storage.getItem(key);
      }
    try {
      for (const property of Object.keys(patch))
        if (property in KEYS)
          storage.setItem(
            KEYS[property as keyof typeof KEYS],
            JSON.stringify(patch[property as keyof LedgerState]),
          );
    } catch {
      let rollbackFailed = false;
      for (const [key, value] of Object.entries(previous))
        try {
          if (value === null) storage.removeItem(key);
          else storage.setItem(key, value);
        } catch {
          rollbackFailed = true;
        }
      throw Error(
        rollbackFailed
          ? "Could not save or fully restore browser storage. The open ledger is unchanged; Save data before reloading or retrying."
          : "Could not save changes in this browser. Your previous data was retained.",
      );
    }
    state = { ...state, ...patch };
    emit();
  }
  const model = () => selectLedger(state, workbook);
  function missingWorkbookPlans(
    plans: readonly Plan[],
    current = readState(storage, mode),
  ) {
    const present = new Set(selectLedger(current, workbook).plans.map(({ id }) => id));
    const removed = new Set(current.workspace.removedPlans || []);
    return plans.filter(({ id }) => workbookRecordId.test(id) && !present.has(id) && !removed.has(id));
  }
  function recoverWorkbookPlans(plans: readonly Plan[]) {
    const current = readState(storage, mode);
    const missing = missingWorkbookPlans(plans, current);
    if (!missing.length) return 0;
    const recovered = missing.map((plan) => ({
      ...plan,
      ...current.planOverrides?.[plan.id],
      id: plan.id,
    }));
    const localPlans = [...current.localPlans, ...recovered];
    validateState({ ...DEFAULTS, localPlans: recovered });
    commit({ localPlans });
    return recovered.length;
  }
  function saveProfile(input: Pick<WorkspaceProfile, "username" | "avatar">) {
    const profile: WorkspaceProfile = {
      name: state.workspace.profile?.name || "",
      username: input.username?.trim() || undefined,
      avatar: input.avatar,
    };
    validateProfile(profile);
    commit({ workspace: { ...state.workspace, profile } });
  }
  function saveAccount(input: Omit<BankAccount, "id" | "archived">, editId?: string) {
    const { accounts, defaultAccount } = accountsFrom(state.workspace);
    const previous = accounts.find((account) => account.id === editId);
    if (editId && !previous) throw Error("This bank account no longer exists.");
    const account: BankAccount = {
      ...previous,
      ...input,
      id: editId || `acct-${crypto.randomUUID()}`,
      name: input.name.trim(),
      bank: knownIssuer(input.bank) || input.bank.trim(),
      lastDigits: input.lastDigits.trim(),
      color: normalizeColor(input.color) || "",
      color2: normalizeColor(input.color2) || "",
    };
    validateBankAccount(account);
    const next = previous
      ? accounts.map((item) => item.id === account.id ? account : item)
      : [...accounts, account];
    commit({
      workspace: {
        ...state.workspace,
        bankAccounts: next,
        defaultAccountId: defaultAccount?.id || next.find((item) => !item.archived)?.id,
      },
    });
    return account;
  }
  function setDefaultAccount(id: string) {
    if (!accountsFrom(state.workspace).activeAccounts.some((account) => account.id === id))
      throw Error("Choose an active bank account.");
    commit({ workspace: { ...state.workspace, defaultAccountId: id } });
  }
  function archiveAccount(id: string, archived: boolean) {
    const { accounts, defaultAccount } = accountsFrom(state.workspace);
    if (!accounts.some((account) => account.id === id))
      throw Error("This bank account no longer exists.");
    const next = accounts.map((account) => account.id === id ? { ...account, archived } : account);
    const workspace = { ...state.workspace, bankAccounts: next, defaultAccountId: defaultAccount?.id };
    commit({ workspace: { ...workspace, defaultAccountId: accountsFrom(workspace).defaultAccount?.id } });
  }
  function saveCardPayment(payment: CardPayment, previous?: CardPayment) {
    validateCardPayment(payment);
    if (payment.paidDate > Finance.localDate())
      throw Error("Choose today or an earlier payment date.");

    const latest = readState(storage, mode);
    const ledger = selectLedger(latest, workbook);
    const key = cardPaymentKey(payment.cardId, payment.dueDate);
    const saved = ledger.cardPaymentsByBill.get(key);
    checkPaymentRevision(saved, previous);
    if (!saved) {
      const card = ledger.cards.find((item) => item.id === payment.cardId);
      if (!card || cardReminderDate(card, payment.dueDate.slice(0, 7)) !== payment.dueDate)
        throw Error("This payment reminder is no longer scheduled for that date.");
    } else if (payment.dueDate !== saved.dueDate) {
      throw Error("This payment belongs to a different due date.");
    }
    const account = ledger.accounts.find((item) => item.id === payment.accountId);
    if (!account || (account.archived && account.id !== saved?.accountId))
      throw Error("Choose an active bank account.");
    const cardPayments = [
      ...ledger.cardPayments.filter((item) => item !== saved),
      payment,
    ];
    commit({ workspace: { ...latest.workspace, cardPayments } });
  }
  function removeCardPayment(payment: CardPayment) {
    const { workspace } = readState(storage, mode);
    const payments = workspace.cardPayments ?? [];
    const key = cardPaymentKey(payment.cardId, payment.dueDate);
    const saved = payments.find((item) => cardPaymentKey(item.cardId, item.dueDate) === key);
    checkPaymentRevision(saved, payment);
    commit({
      workspace: { ...workspace, cardPayments: payments.filter((item) => item !== saved) },
    });
  }
  function saveTransaction(
    input: Transaction,
    editId?: string,
    duplicate = false,
  ) {
    const ledger = editId || input.renewal ? model() : undefined;
    const previous = editId
      ? ledger?.transactions.find((row) => row.id === editId)
      : undefined;
    if (editId && !previous) throw Error("This entry no longer exists.");
    if (input.account && input.card)
      throw Error("Choose one bank account or card for this transaction.");
    const { accounts, defaultAccount } = accountsFrom(state.workspace);
    const card = input.card ?? previous?.card;
    const account = card ? undefined : input.account ??
      (previous ? previous.account : defaultAccount?.id);
    if (account && !accounts.some((item) =>
      item.id === account && (!item.archived || (!duplicate && previous?.account === account)),
    )) throw Error("Choose an active bank account.");
    const row = {
      ...previous,
      ...input,
      card,
      account: account || undefined,
      id: duplicate || !editId ? `tx-${crypto.randomUUID()}` : editId,
      income: Finance.money(input.income),
      expense: Finance.money(input.expense),
      categories: Object.fromEntries(
        Object.entries(input.categories).map(([key, value]) => [
          key,
          Finance.money(value),
        ]),
      ),
    };
    Finance.validateTransaction(row);
    const link = duplicate ? undefined : previous?.renewal || input.renewal;
    if (link) {
      if (
        !isRenewalLink(link) ||
        row.income !== 0 ||
        row.expense <= 0 ||
        previous?.source === "workbook"
      )
        throw Error("A renewal must be linked to a single local expense.");
      if (
        !previous?.renewal &&
        ledger?.renewals.get(link.subscriptionId, link.scheduledFor)?.status !==
          "scheduled"
      )
        throw Error(
          "This renewal was already handled or is no longer scheduled.",
        );
      row.renewal = link;
    } else delete row.renewal;
    if (duplicate || !previous?.statement) delete row.statement;
    else if (previous.statement.postedDate && row.date !== previous.date)
      row.statement = { ...previous.statement, postedDate: undefined };
    else row.statement = previous.statement;
    const local = state.transactions.map((entry, index) => ({
      ...entry,
      id: entry.id || `legacy-${index}`,
    }));
    if (previous?.source === "workbook" && !duplicate)
      commit({
        transactions: local,
        txOverrides: { ...state.txOverrides, [row.id]: row },
        undo: null,
      });
    else {
      const index = local.findIndex((entry) => entry.id === row.id);
      if (index >= 0) local[index] = row;
      else local.push({ ...row, source: "local" });
      commit({ transactions: local, undo: null });
    }
    return row;
  }
  function importStatement(input: Omit<Transaction, "id">[]) {
    const raw = storage.getItem(KEYS.transactions);
    const current: Transaction[] = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(current)) throw Error("Could not read the open ledger.");
    const keys = statementDuplicates(current);
    const latest = selectLedger({ ...readState(storage, state.workspace.mode), transactions: current }, workbook);
    const accounts = new Map(latest.activeAccounts.map((account) => [account.id, bankStatementDestination(account)]));
    const cards = new Map(latest.cards.map((card) => [card.id, cardStatementDestination(card)]));
    const added: Transaction[] = [];
    for (const entry of input) {
      if (!isStatementOrigin(entry.statement) || (entry.income > 0) === (entry.expense > 0))
        throw Error("A statement entry must have a bank and one incoming or outgoing amount.");
      const row: Transaction = {
        ...entry,
        id: `tx-${crypto.randomUUID()}`,
        source: "local",
      };
      Finance.validateTransaction(row);
      const { kind, bank, accountLast4 } = entry.statement;
      if (kind === "card" && (!row.card || row.income > 0))
        throw Error("A card statement purchase needs a card and an expense amount.");
      if ((kind === "bank" && (!row.account || row.card)) || (!kind && (row.account || row.card)))
        throw Error("The statement type and payment method do not match.");
      const destination = row.account ? accounts.get(row.account) : row.card ? cards.get(row.card) : undefined;
      if ((row.account || row.card) && !destination)
        throw Error("The selected account or card is no longer available.");
      if (destination) {
        const problem = statementDestinationError(destination, bank, accountLast4);
        if (problem) throw Error(problem);
      }
      if (keys.has(entry.statement, row.account || row.card)) continue;
      keys.add(row);
      added.push(row);
    }
    if (added.length) {
      const local = current.map((row, index) => ({ ...row, id: row.id || `legacy-${index}` }));
      commit({ transactions: [...local, ...added], undo: null });
    }
    return { added, duplicates: input.length - added.length };
  }
  function saveSubscription(input: Omit<Subscription, "id">, editId?: string) {
    const previous = state.subscriptions.find((item) => item.id === editId);
    if (editId && !previous) throw Error("This subscription no longer exists.");
    const subscription: Subscription = {
      ...input,
      id: editId || `sub-${crypto.randomUUID()}`,
      name: input.name.trim(),
      amount: Finance.money(input.amount),
      note: input.note?.trim(),
      skippedDates: previous?.skippedDates || [],
    };
    validateSubscription(subscription);
    commit({
      subscriptions: [
        ...state.subscriptions.filter((item) => item.id !== subscription.id),
        subscription,
      ],
    });
    return subscription;
  }
  function deleteSubscription(id: string) {
    if (!state.subscriptions.some((sub) => sub.id === id))
      throw Error("This subscription no longer exists.");
    commit({
      subscriptions: state.subscriptions.filter((sub) => sub.id !== id),
      transactions: state.transactions.map((row) =>
        row.renewal?.subscriptionId === id
          ? { ...row, renewal: undefined }
          : row,
      ),
      undo: null,
    });
  }
  function linkRenewal(
    subscriptionId: string,
    date: string,
    transactionId: string,
  ) {
    const row = model().transactions.find((item) => item.id === transactionId);
    if (
      !row ||
      row.source !== "local" ||
      row.renewal ||
      row.income ||
      row.expense <= 0
    )
      throw Error("Choose an unlinked expense you recorded in Moneywise.");
    return saveTransaction(
      { ...row, renewal: { subscriptionId, scheduledFor: date } },
      row.id,
    );
  }
  function setRenewalSkipped(id: string, date: string, skip: boolean) {
    const renewal = model().renewals.get(id, date);
    if (!renewal || renewal.status !== (skip ? "scheduled" : "skipped"))
      throw Error("This renewal changed. Open it again to review.");
    const subscription = state.subscriptions.find((item) => item.id === id)!;
    const skippedDates = (subscription.skippedDates || []).filter(
      (item) => item !== date,
    );
    if (skip) skippedDates.push(date);
    commit({
      subscriptions: state.subscriptions.map((item) =>
        item.id === id ? { ...item, skippedDates } : item,
      ),
    });
  }
  function deleteTransaction(id: string) {
    const row = model().transactions.find((row) => row.id === id);
    if (!row) return;
    const undo = {
      transactions: structuredClone(state.transactions),
      txOverrides: structuredClone(state.txOverrides),
    };
    if (row.source === "workbook")
      commit({
        txOverrides: { ...state.txOverrides, [id]: { deleted: true } },
        undo,
      });
    else
      commit({
        transactions: state.transactions
          .map((entry, index) => ({
            ...entry,
            id: entry.id || `legacy-${index}`,
          }))
          .filter((entry) => entry.id !== id),
        undo,
      });
  }
  function saveCard(input: Card, editing = false) {
    const card = {
      ...input,
      color: normalizeColor(input.color),
      color2: normalizeColor(input.color2 || "#17211F"),
      issuer: input.issuer ? knownIssuer(input.issuer) || input.issuer.trim() : undefined,
    };
    if (!card.name.trim() || !/^\d{4}$/.test(card.last4))
      throw Error("Enter a card name and exactly four digits.");
    if (!card.color || !card.color2)
      throw Error("Enter a valid HEX color, for example #2C9B72.");
    if (card.network !== undefined && !isCardNetwork(card.network))
      throw Error("Choose a supported card network.");
    if (card.issuer !== undefined && !isBankName(card.issuer))
      throw Error("Enter a valid card issuer.");
    if (card.finish !== undefined && !isCardFinish(card.finish))
      throw Error("Choose a supported card finish.");
    if (card.artwork !== undefined && !isCardArtwork(card.artwork))
      throw Error("Choose a supported card artwork or photo.");
    if (card.dueDay != null && !isCycleDay(card.dueDay))
      throw Error("Payment due day must be from 1 to 31.");
    if (card.statementDay != null && !isCycleDay(card.statementDay))
      throw Error("Statement day must be from 1 to 31.");
    if (
      (editing && !model().cards.some((item) => item.id === card.id)) ||
      state.workspace.removedCards?.some((item) => item.id === card.id)
    )
      throw Error("This card no longer exists.");
    const value = {
      ...card,
      id: card.id || `user-${crypto.randomUUID()}`,
      name: card.name.trim(),
    } as Card;
    if (value.id.startsWith("base-"))
      commit({ cardOverrides: { ...state.cardOverrides, [value.id]: value } });
    else
      commit({
        localCards: state.localCards
          .filter((row) => row.id !== value.id)
          .concat(value),
      });
  }
  function deleteCard(id: string) {
    const ledger = model();
    const card = ledger.cards.find((item) => item.id === id);
    if (!card) throw Error("This card no longer exists.");
    const { [id]: removed, ...cardOverrides } = state.cardOverrides;
    const retainName =
      id.startsWith("base-") ||
      ledger.cardPayments.some((payment) => payment.cardId === id) ||
      ledger.transactions.some((row) => row.card === id) ||
      ledger.plans.some((plan) => plan.card === id) ||
      state.undo?.transactions.some((row) => row.card === id) ||
      Object.values(state.undo?.txOverrides || {}).some(
        (row) => row.card === id,
      );
    commit({
      localCards: state.localCards.filter((item) => item.id !== id),
      cardOverrides,
      subscriptions: state.subscriptions.map((sub) =>
        sub.card === id ? { ...sub, card: undefined } : sub,
      ),
      workspace: {
        ...state.workspace,
        removedCards: retainName
          ? [
              ...(state.workspace.removedCards || []),
              {
                id,
                name: card.name,
                color: card.color,
                kind: card.kind,
              },
            ]
          : state.workspace.removedCards,
      },
    });
  }
  function savePlan(input: Plan, editing = false) {
    if (
      !input.name.trim() ||
      !Number.isFinite(input.amount) ||
      input.amount <= 0 ||
      input.amount > 1e12
    )
      throw Error("Enter a purchase name and a positive amount.");
    if (!TERMS.includes(input.months) || !RATES.includes(input.rate))
      throw Error("Choose a supported term and interest rate.");
    if (input.emoji !== undefined && !isPlanEmoji(input.emoji))
      throw Error("Choose an icon from the emoji sets.");
    if (input.glyph !== undefined && !isPlanGlyph(input.glyph))
      throw Error("Choose an installment glyph.");
    if (input.coverPhoto !== undefined && !isCoverPhoto(input.coverPhoto))
      throw Error("Choose a supported cover photo.");
    if (input.coverFrame !== undefined && !isCoverFrame(input.coverFrame))
      throw Error("Choose valid cover framing.");
    if (input.siteIcon !== undefined && !isSiteIcon(input.siteIcon))
      throw Error("Choose a valid website icon.");
    const paid = Number(input.paidMonths) || 0;
    if (!Number.isInteger(paid) || paid < 0 || paid > input.months)
      throw Error("Payments made must be between 0 and the term.");
    if (!Finance.validDate(`${input.startMonth || ""}-01`))
      throw Error("Choose the first payment month.");
    const ledger = model();
    const previous = input.id
      ? ledger.plans.find((plan) => plan.id === input.id)
      : undefined;
    if (
      (editing && !previous) ||
      state.workspace.removedPlans?.includes(input.id)
    )
      throw Error("This installment plan no longer exists.");
    if (
      input.card &&
      input.card !== previous?.card &&
      !ledger.cards.some((card) => card.id === input.card)
    )
      throw Error("Choose an existing card.");
    const value = {
      ...input,
      id: input.id || `plan-${crypto.randomUUID()}`,
      name: input.name.trim(),
      ...calcPlan(input.amount, input.months, input.rate),
      interestRate: input.rate,
      paidMonths: input.status === "Completed" ? input.months : paid,
      status: paid === input.months ? "Completed" : input.status,
    };
    const inLocalPlans = state.localPlans.some(({ id }) => id === value.id);
    if (value.id.startsWith("base-") && !inLocalPlans)
      commit({ planOverrides: { ...state.planOverrides, [value.id]: value } });
    else
      commit({
        localPlans: inLocalPlans
          ? state.localPlans.map((plan) => (plan.id === value.id ? value : plan))
          : [...state.localPlans, value],
      });
    return value;
  }
  function deletePlan(id: string) {
    if (!model().plans.some((plan) => plan.id === id))
      throw Error("This installment plan no longer exists.");
    const { [id]: removed, ...planOverrides } = state.planOverrides;
    const { removedPlans = [], pinnedPlans = [] } = state.workspace;
    commit({
      localPlans: state.localPlans.filter((plan) => plan.id !== id),
      planOverrides,
      workspace: {
        ...state.workspace,
        removedPlans: id.startsWith("base-")
          ? [...removedPlans, id]
          : removedPlans,
        pinnedPlans: pinnedPlans.filter((pin) => pin !== id),
      },
    });
  }
  function saveCategory(name: string, info: CategoryMeta, original?: string) {
    name = name.trim();
    if (!name || name.length > 80)
      throw Error("Enter a category name (maximum 80 characters).");
    if (["__proto__", "prototype", "constructor"].includes(name))
      throw Error("Choose another category name.");
    const ledger = model();
    if (original && !ledger.categories.includes(original))
      throw Error("This category no longer exists.");
    if (
      (original ? ledger.allCategories : ledger.categories).some(
        (existing) =>
          existing !== original &&
          existing.toLowerCase() === name.toLowerCase(),
      )
    )
      throw Error("A category with that name already exists.");
    const color = normalizeColor(info.color);
    if (!color) throw Error("Enter a valid HEX color.");
    const categoryMeta = { ...state.categoryMeta, [name]: { ...info, color } },
      aliases = { ...state.aliases };
    if (original && original !== name) {
      delete categoryMeta[original];
      for (const key of Object.keys(aliases))
        if (resolveCategory(key, state.aliases) === original)
          aliases[key] = name;
      delete aliases[name];
      aliases[original] = name;
    }
    commit({
      categoryMeta,
      aliases,
      workspace: {
        ...state.workspace,
        removedCategories: state.workspace.removedCategories?.filter(
          (item) => item !== name,
        ),
      },
    });
  }
  function deleteCategory(name: string) {
    if (!model().categories.includes(name))
      throw Error("This category no longer exists.");
    commit({
      subscriptions: state.subscriptions.map((sub) =>
        sub.category && resolveCategory(sub.category, state.aliases) === name
          ? { ...sub, category: undefined }
          : sub,
      ),
      workspace: {
        ...state.workspace,
        removedCategories: [...(state.workspace.removedCategories || []), name],
      },
    });
  }
  return {
    getSnapshot: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    reload: () => {
      state = readState(storage, mode);
      emit();
    },
    commit,
    model,
    saveProfile,
    saveTransaction,
    saveAccount,
    setDefaultAccount,
    archiveAccount,
    saveCardPayment,
    removeCardPayment,
    importStatement,
    saveSubscription,
    deleteSubscription,
    linkRenewal,
    setRenewalSkipped,
    deleteTransaction,
    saveCard,
    deleteCard,
    savePlan,
    missingWorkbookPlans,
    recoverWorkbookPlans,
    deletePlan,
    saveCategory,
    deleteCategory,
    undoDelete: () => {
      if (state.undo) commit({ ...state.undo, undo: null });
    },
    markPlanPaid: (id: string) => {
      const plan = model().plans.find((plan) => plan.id === id);
      if (plan?.status === "Ongoing")
        savePlan({
          ...plan,
          startMonth: plan.startMonth || Finance.localDate().slice(0, 7),
          paidMonths: Math.min(plan.months, (plan.paidMonths || 0) + 1),
        });
    },
    starters: () => {
      const categoryMeta = { ...state.categoryMeta };
      [
        ["Salary", "Income"],
        ["Other income", "Income"],
        ["Food", "Expense"],
        ["Transport", "Expense"],
        ["Home & bills", "Expense"],
        ["Shopping", "Expense"],
        ["Health", "Expense"],
        ["Leisure", "Expense"],
      ].forEach(([name, type], index) => {
        if (
          !model().allCategories.includes(name) &&
          !state.workspace.removedCategories?.includes(name)
        )
          categoryMeta[name] = {
            type: type as CategoryMeta["type"],
            color: COLORS[index % COLORS.length],
          };
      });
      commit({ categoryMeta });
    },
    setBudget: (month: string, amount: number) => {
      if (!Number.isFinite(amount) || amount < 0 || amount > 1e12)
        throw Error("Enter a valid budget.");
      commit({ budgets: { ...state.budgets, [month]: Finance.money(amount) } });
    },
    togglePin: (id: string) => {
      const pinned = new Set(state.workspace.pinnedPlans || []);
      if (pinned.has(id)) pinned.delete(id);
      else pinned.add(id);
      commit({ workspace: { ...state.workspace, pinnedPlans: [...pinned] } });
    },
    restore: (next: LedgerState) => {
      validateState(next);
      commit({ ...next, undo: null });
    },
    clear: (confirmation: string) => {
      if (confirmation !== "CLEAR")
        throw Error("Type CLEAR to confirm the fresh start.");
      commit({
        ...structuredClone(DEFAULTS),
        theme: state.theme,
        workspace: { mode: "fresh", startedAt: new Date().toISOString() },
      });
    },
  };
}
export type LedgerStore = ReturnType<typeof createLedgerStore>;
export type LedgerModel = ReturnType<typeof selectLedger>;
