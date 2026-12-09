import type { CSSProperties } from "react";
import type {
  CardArtwork,
  CardFinish,
  CardNetwork,
  CoverFrame,
  PlanGlyph,
} from "./lib/appearance";
import type { SiteIcon } from "./lib/site-icon";
import type { StatementOrigin, StatementTarget } from "./lib/statement-source";

export type View =
  | "overview"
  | "transactions"
  | "calendar"
  | "accounts"
  | "cards"
  | "subscriptions"
  | "installments"
  | "categories"
  | "settings";
export type CalendarFilter = "all" | "activity" | "renewals" | "cards";
export type CalendarDetailSection = "activity" | "cards" | "renewals";
export type BillingCadence = "weekly" | "monthly" | "quarterly" | "yearly";
export type SubscriptionStatus = "active" | "paused" | "archived";
export interface Subscription {
  id: string;
  name: string;
  amount: number;
  cadence: BillingCadence;
  startDate: string;
  status: SubscriptionStatus;
  category?: string;
  card?: string;
  note?: string;
  skippedDates?: string[];
  siteIcon?: SiteIcon;
  trial?: boolean;
  splitCount?: number;
  endDate?: string;
  reminderDays?: number | null;
}
export interface RenewalLink {
  subscriptionId: string;
  scheduledFor: string;
}
export type TransactionType = "income" | "expense";
export interface Transaction {
  id: string;
  date: string;
  income: number;
  expense: number;
  categories: Record<string, number>;
  category?: string;
  card?: string;
  note?: string;
  source?: "workbook" | "local";
  account?: string;
  deleted?: boolean;
  renewal?: RenewalLink;
  statement?: StatementOrigin;
}
export interface Card {
  id: string;
  name: string;
  issuer?: string;
  last4: string;
  color: string;
  color2?: string;
  kind?: "credit" | "cash";
  network?: CardNetwork;
  finish?: CardFinish;
  artwork?: CardArtwork;
  status: string;
  dueDay?: number | null;
  statementDay?: number | null;
  paymentDue?: string | null;
  cycleDue?: string;
  cycleStart?: string;
}
export interface BankAccount {
  id: string;
  name: string;
  bank: string;
  lastDigits: string;
  color: string;
  color2: string;
  archived?: boolean;
}
export interface CardPayment {
  cardId: string;
  dueDate: string;
  accountId: string;
  paidDate: string;
  amount: number;
}
export interface Plan {
  id: string;
  name: string;
  amount: number;
  months: number;
  rate: number;
  interestRate?: number;
  monthly: number;
  total: number;
  status: string;
  startMonth?: string;
  paidMonths?: number;
  card?: string;
  emoji?: string;
  glyph?: PlanGlyph;
  coverPhoto?: string;
  coverFrame?: CoverFrame;
  siteIcon?: SiteIcon;
}
export interface CategoryMeta {
  type: "Expense" | "Income" | "Both";
  color: string;
}
export interface WorkspaceProfile {
  name: string;
  username?: string;
  avatar?: string;
}
export interface Workspace {
  mode: "workbook" | "fresh";
  startedAt?: string;
  profile?: WorkspaceProfile;
  density?: "comfortable" | "compact";
  motion?: "full" | "reduced";
  soundEffects?: boolean;
  pinnedPlans?: string[];
  removedPlans?: string[];
  removedCategories?: string[];
  removedCards?: Pick<Card, "id" | "name" | "color" | "kind">[];
  subscriptionReminderDays?: number;
  bankAccounts?: BankAccount[];
  defaultAccountId?: string;
  cardPayments?: CardPayment[];
}
export interface Totals {
  income: number;
  expense: number;
  net: number;
  categories: Record<string, number>;
}
export interface DailyTotal extends Totals {
  date: string;
  cats: Record<string, number>;
  count: number;
}
export interface MonthlyTotal extends Totals {
  month: string;
}
export interface Filters {
  query: string;
  type: "" | TransactionType;
  category: string;
  card: string;
  bank?: string;
  account?: string;
}
export interface Workbook {
  source: string;
  categories: string[];
  records: Omit<Transaction, "id">[];
  months: { month: string }[];
  installments: Omit<Plan, "id">[];
  cardCycles: {
    card: string;
    status?: string;
    paymentDue?: string;
    cycleDue?: string;
    cycleStart?: string;
  }[];
  cardPayments: {
    month: string;
    total: number;
    cards: Record<string, number>;
    remark?: string | number;
  }[];
}
export interface LedgerState {
  transactions: Transaction[];
  localCards: Card[];
  localPlans: Plan[];
  subscriptions: Subscription[];
  categoryMeta: Record<string, CategoryMeta>;
  planOverrides: Record<string, Partial<Plan>>;
  cardOverrides: Record<string, Partial<Card>>;
  txOverrides: Record<string, Partial<Transaction>>;
  workspace: Workspace;
  budgets: Record<string, number>;
  aliases: Record<string, string>;
  theme: "light" | "dark";
  undo: {
    transactions: Transaction[];
    txOverrides: Record<string, Partial<Transaction>>;
  } | null;
}
export type StorageAdapter = Pick<
  Storage,
  "getItem" | "setItem" | "removeItem"
>;
export type CSSVars = CSSProperties & { [key: `--${string}`]: string | number };
export type DialogState =
  | {
      kind: "transaction";
      row?: Transaction;
      duplicate?: boolean;
      type?: TransactionType;
      date?: string;
      card?: string;
      account?: string;
      renewal?: RenewalLink;
    }
  | { kind: "day"; date: string; filtered?: boolean }
  | { kind: "card"; card?: Card; cardKind?: "cash" | "credit" }
  | {
      kind: "account";
      account?: BankAccount;
      forCardPayment?: Pick<CardPayment, "cardId" | "dueDate">;
    }
  | { kind: "cardPayment"; cardId: string; dueDate: string; accountId?: string }
  | { kind: "statementImport"; target?: StatementTarget }
  | { kind: "plan"; plan?: Plan; onCreated?: (plan: Plan) => void }
  | { kind: "planDetail"; plan: Plan }
  | { kind: "category"; name?: string }
  | { kind: "subscription"; subscription?: Subscription; date?: string }
  | { kind: "renewal"; subscriptionId: string; date: string }
  | {
      kind:
        | "budget"
        | "clear"
        | "preferences"
        | "profile"
        | "search"
        | "reminders"
        | "recap";
    };
