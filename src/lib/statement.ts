import { Finance, nextMonth } from "./finance";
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
