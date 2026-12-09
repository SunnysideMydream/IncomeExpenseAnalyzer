import type { Card, CardPayment, Transaction } from "../types";
import { cardDueDay, dueDateForMonth, Finance, nextMonth } from "./finance";
import { addDays, monthDay } from "./recurring";

export function isCycleDay(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 31
  );
}

export function simulateStatement({
  purchase,
  posted,
  statementDay,
  dueDay,
}: {
  purchase: string;
  posted?: string;
  statementDay: number;
  dueDay: number;
}) {
  if (
    !Finance.validDate(purchase) ||
    (posted && (!Finance.validDate(posted) || posted < purchase)) ||
    !isCycleDay(statementDay) ||
    !isCycleDay(dueDay)
  )
    return null;

  const date = posted || purchase;
  const purchaseStatement = monthDay(purchase.slice(0, 7), statementDay);
  const month = date.slice(0, 7);
  const closingMonth =
    date > monthDay(month, statementDay) ? nextMonth(month) : month;
  const statement = monthDay(closingMonth, statementDay);
  if (!Finance.validDate(statement)) return null;
  const sameMonthDue = monthDay(closingMonth, dueDay);
  const due =
    sameMonthDue > statement
      ? sameMonthDue
      : monthDay(nextMonth(closingMonth), dueDay);
  const previousStatement = monthDay(nextMonth(closingMonth, -1), statementDay);
  if (![due, previousStatement].every(Finance.validDate)) return null;
  const start = addDays(previousStatement, 1);
  return {
    date,
    statement,
    due,
    start,
    purchaseStatement,
    afterCutoff: date > purchaseStatement,
  };
}

export interface CardBillingSummary {
  start: string;
  end: string;
  amount: number;
}

export function cardPaymentKey(cardId: string, dueDate: string) {
  return `${dueDate.slice(0, 7)}:${cardId}`;
}

export function cardReminderDate(card: Card, month: string, payment?: CardPayment) {
  if (payment) return payment.dueDate;
  if (card.status === "Completed" || card.status === "Removed") return null;
  return dueDateForMonth(card, month);
}

export function cardBillingSummary(
  card: Card,
  dueDate: string,
  rows: Transaction[],
): CardBillingSummary | null {
  const statementDay = card.statementDay;
  const dueDay = cardDueDay(card);
  if (
    !isCycleDay(statementDay) ||
    dueDay === null ||
    !Finance.validDate(dueDate)
  )
    return null;

  const month = dueDate.slice(0, 7);
  const periods = [nextMonth(month, -1), month].flatMap((closingMonth) => {
    const period = simulateStatement({
      purchase: monthDay(closingMonth, statementDay),
      statementDay,
      dueDay,
    });
    return period?.due === dueDate ? [period] : [];
  });
  if (!periods.length) return null;

  // A short month can put two consecutive cycles on the same due date.
  const start = periods[0].start;
  const end = periods.at(-1)!.statement;
  const charges = rows.filter((row) => {
    if (row.deleted || row.card !== card.id || row.expense <= 0) return false;
    const posted = row.statement?.postedDate;
    const date =
      posted && posted >= row.date && Finance.validDate(posted) ? posted : row.date;
    return date >= start && date <= end;
  });
  return { start, end, amount: Finance.totals(charges).expense };
}
