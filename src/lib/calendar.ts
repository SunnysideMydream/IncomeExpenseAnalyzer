import type { CalendarFilter, Card, CardPayment, Transaction } from "../types";
import { Finance } from "./finance";
import {
  addDays,
  monthDay,
  subscriptionCharge,
  type Renewal,
} from "./recurring";
import {
  cardBillingSummary,
  cardPaymentKey,
  cardReminderDate,
  type CardBillingSummary,
} from "./statement";

export type CalendarItem =
  | {
      id: string;
      kind: "income" | "expense";
      date: string;
      title: string;
      amount: number;
      transaction: Transaction;
      card?: Card;
    }
  | {
      id: string;
      kind: "renewal";
      date: string;
      title: string;
      amount: number;
      renewal: Renewal;
    }
  | {
      id: string;
      kind: "card-due";
      date: string;
      title: string;
      card: Card;
      billing: CardBillingSummary | null;
      payment?: CardPayment;
    };

export function calendarItems(
  month: string,
  filter: CalendarFilter,
  rows: Transaction[],
  cards: Card[],
  renewals: Renewal[],
  payments?: ReadonlyMap<string, CardPayment>,
): CalendarItem[] {
  const items: CalendarItem[] = [];
  const byId = new Map(cards.map((card) => [card.id, card]));
  if (filter !== "renewals") {
    for (const row of rows) {
      if (!row.date.startsWith(month) || (filter === "cards" && !row.card))
        continue;
      const card = row.card ? byId.get(row.card) : undefined;
      if (row.income && filter !== "cards")
        items.push({
          id: `income:${row.id}`,
          kind: "income",
          date: row.date,
          title: row.note || row.category || "Recorded income",
          amount: row.income,
          transaction: row,
          card,
        });
      if (row.expense)
        items.push({
          id: `expense:${row.id}`,
          kind: "expense",
          date: row.date,
          title:
            filter === "cards" && card
              ? card.name
              : row.note || row.category || card?.name || "Recorded spending",
          amount: row.expense,
          transaction: row,
          card,
        });
    }
  }
  if (filter === "all" || filter === "renewals") {
    for (const renewal of renewals) {
      if (!renewal.date.startsWith(month)) continue;
      if (filter === "all" && renewal.transaction?.date === renewal.date)
        continue;
      const { subscription, date, transaction } = renewal;
      items.push({
        id: `renewal:${subscription.id}:${date}`,
        kind: "renewal",
        date,
        title: subscription.name,
        amount: transaction?.expense ?? subscriptionCharge(subscription),
        renewal,
      });
    }
  }
  if (filter === "all" || filter === "cards") {
    for (const card of cards) {
      const payment = payments?.get(cardPaymentKey(card.id, month));
      const date = cardReminderDate(card, month, payment);
      if (date)
        items.push({
          id: `card-due:${card.id}`,
          kind: "card-due",
          date,
          title: `${card.name} ${payment ? "paid" : "due"}`,
          card,
          billing: cardBillingSummary(card, date, rows),
          payment,
        });
    }
  }
  const priority = { renewal: 0, "card-due": 1, income: 2, expense: 3 };
  return items.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      priority[a.kind] - priority[b.kind] ||
      a.title.localeCompare(b.title),
  );
}

export const monthRange = (month: string) =>
  [monthDay(month, 1), monthDay(month, 31)] as const;

type PaymentEvent = Extract<CalendarItem, { kind: "renewal" | "card-due" }>;

export function paymentTimeline(
  start: string,
  cards: Card[],
  renewals: Renewal[],
  payments?: ReadonlyMap<string, CardPayment>,
) {
  const dates = Array.from({ length: 30 }, (_, index) => addDays(start, index));
  const end = dates[29];
  const months = new Set(dates.map((date) => date.slice(0, 7)));
  const scheduled = renewals.filter(
    (renewal) => renewal.status === "scheduled",
  );
  const byDay = new Map<string, PaymentEvent[]>();
  let renewalTotal = 0;
  let renewalCount = 0;
  let cardCount = 0;

  for (const month of months) {
    for (const event of calendarItems(month, "all", [], cards, scheduled, payments)) {
      if (event.date < start || event.date > end) continue;
      if (event.kind === "renewal") {
        renewalTotal += event.amount;
        renewalCount++;
      } else if (event.kind === "card-due") {
        if (event.payment) continue;
        cardCount++;
      } else continue;
      const events = byDay.get(event.date) || [];
      events.push(event);
      byDay.set(event.date, events);
    }
  }

  return {
    start,
    end,
    days: dates.map((date) => ({ date, events: byDay.get(date) || [] })),
    renewalTotal: Finance.money(renewalTotal),
    renewalCount,
    cardCount,
  };
}
