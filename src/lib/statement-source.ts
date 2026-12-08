import type { BankAccount, Card, Transaction } from "../types";
import { Finance } from "./finance";

export const STATEMENT_BANKS = [
  "KBank",
  "SCB",
  "Krungsri",
  "Bangkok Bank",
  "Krungthai",
  "ttb",
  "GSB",
  "UOB",
  "CIMB Thai",
  "Kiatnakin Phatra",
  "CardX",
  "KTC",
  "Other bank",
] as const;

export type StatementKind = "bank" | "card";
export interface StatementTarget {
  kind: StatementKind;
  id: string;
}
export interface StatementDestination {
  id: string;
  label: string;
  bank?: string;
  last4?: string;
}

export interface StatementOrigin {
  bank: string;
  accountLast4?: string;
  kind?: StatementKind;
  key: string;
  legacyKey?: string;
  postedDate?: string;
}

const issuers: [string, RegExp][] = [
  ["CardX", /\bcard\s*x\b|คาร์ดเอกซ์/i],
  ["KTC", /\bktc\b|เคทีซี|บัตรกรุงไทย/i],
  ["KBank", /\bk\s?bank\b|kasikorn|กสิกรไทย/i],
  ["SCB", /\bscb\b|siam commercial|ไทยพาณิชย์/i],
  ["Krungsri", /krungsri|bank of ayudhya|กรุงศรี|อยุธยา/i],
  ["Bangkok Bank", /bangkok bank|\bbbl\b|ธนาคารกรุงเทพ/i],
  ["Krungthai", /krung\s?thai|\bktb\b|กรุงไทย/i],
  ["ttb", /\bttb\b|tmb\s?thanachart|ทหารไทย|ธนชาต/i],
  ["GSB", /\bgsb\b|government savings|ออมสิน/i],
  ["UOB", /\buob\b|united overseas|ยูโอบี/i],
  ["CIMB Thai", /\bcimb\b|ซีไอเอ็มบี/i],
  ["Kiatnakin Phatra", /kiatnakin|\bkkp\b|เกียรตินาคิน/i],
];

export function knownIssuer(value: string) {
  return issuers.find(([, match]) => match.test(value))?.[0];
}

export function matchingIssuers(first: string, second: string) {
  const key = (value: string) =>
    (knownIssuer(value) || value.trim()).toLowerCase();
  return key(first) === key(second);
}

export function isBankName(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 60 &&
    value.trim() === value &&
    !/[\u0000-\u001f\u007f]/.test(value)
  );
}

export function bankStatementDestination(
  account: BankAccount,
): StatementDestination {
  return {
    id: account.id,
    label: `${account.name} · ${account.bank}${account.lastDigits ? ` · •••• ${account.lastDigits}` : ""}`,
    bank: account.bank,
    last4: account.lastDigits.slice(-4) || undefined,
  };
}

export function cardStatementDestination(card: Card): StatementDestination {
  return {
    id: card.id,
    label: `${card.name}${card.last4 ? ` · •••• ${card.last4}` : ""}`,
    bank: card.issuer || knownIssuer(card.name),
    last4: card.last4 || undefined,
  };
}

export function statementDestinationError(
  destination: StatementDestination,
  bank?: string,
  last4?: string,
) {
  if (destination.bank && bank && !matchingIssuers(destination.bank, bank))
    return `The statement issuer is ${bank}. The selected destination uses ${destination.bank}.`;
  if (destination.last4 && last4 && destination.last4 !== last4)
    return `The statement ends in ${last4}. The selected destination ends in ${destination.last4}.`;
  return "";
}

export function statementDuplicates(rows: Transaction[]) {
  const exact = new Set<string>();
  const unlinked = new Set<string>();
  const linked = new Set<string>();
  function add(row: Transaction) {
    if (!row.statement) return;
    exact.add(row.statement.key);
    if (row.statement.legacyKey) linked.add(row.statement.legacyKey);
    if (!row.account && !row.card && !row.statement.kind)
      unlinked.add(row.statement.key);
  }
  rows.forEach(add);
  return {
    add,
    has(origin: StatementOrigin, targetId?: string) {
      return (
        exact.has(origin.key) ||
        (targetId
          ? Boolean(origin.legacyKey && unlinked.has(origin.legacyKey))
          : linked.has(origin.key))
      );
    },
  };
}

const isKey = (value: unknown) =>
  typeof value === "string" && /^[a-f0-9]{64}$/.test(value);

export function isStatementOrigin(value: unknown): value is StatementOrigin {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const { bank, accountLast4, kind, key, legacyKey, postedDate } =
    value as Partial<StatementOrigin>;
  return (
    isBankName(bank) &&
    (accountLast4 === undefined ||
      (typeof accountLast4 === "string" && /^\d{4}$/.test(accountLast4))) &&
    (kind === undefined || kind === "bank" || kind === "card") &&
    isKey(key) &&
    (legacyKey === undefined || isKey(legacyKey)) &&
    (postedDate === undefined ||
      (kind === "card" && Finance.validDate(postedDate)))
  );
}
