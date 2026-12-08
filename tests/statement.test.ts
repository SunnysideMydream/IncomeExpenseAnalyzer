import { describe, expect, it } from "vitest";
import { calendarItems } from "../src/lib/calendar";
import { cardBillingSummary, simulateStatement } from "../src/lib/statement";
import type { Card, Transaction } from "../src/types";

describe("credit card statement estimates", () => {
  it("includes the closing day and sends a later purchase to the next statement", () => {
    const estimate = (purchase: string) =>
      simulateStatement({ purchase, statementDay: 1, dueDay: 5 });
    expect(estimate("2026-11-01")).toMatchObject({
      start: "2026-10-02",
      statement: "2026-11-01",
      due: "2026-11-05",
      afterCutoff: false,
    });
    expect(estimate("2026-11-02")).toMatchObject({
      start: "2026-11-02",
      statement: "2026-12-01",
      due: "2026-12-05",
      afterCutoff: true,
    });
  });
  it("uses an explicit posting date and carries early due days across years", () => {
    expect(
      simulateStatement({
        purchase: "2026-12-19",
        posted: "2026-12-21",
        statementDay: 20,
        dueDay: 5,
      }),
    ).toMatchObject({
      date: "2026-12-21",
      purchaseStatement: "2026-12-20",
      statement: "2027-01-20",
      due: "2027-02-05",
      afterCutoff: true,
    });
  });
  it("clamps leap and non-leap short months without moving a due date before the statement", () => {
    expect(
      simulateStatement({
        purchase: "2024-02-29",
        statementDay: 31,
        dueDay: 5,
      }),
    ).toMatchObject({ statement: "2024-02-29", due: "2024-03-05" });
    expect(
      simulateStatement({
        purchase: "2026-02-28",
        statementDay: 30,
        dueDay: 31,
      }),
    ).toMatchObject({ statement: "2026-02-28", due: "2026-03-31" });
    expect(
      simulateStatement({
        purchase: "2027-01-21",
        statementDay: 25,
        dueDay: 29,
      }),
    ).toMatchObject({ statement: "2027-01-25", due: "2027-01-29" });
  });
  it("rejects invalid or reversed dates and unsupported days", () => {
    expect(
      simulateStatement({ purchase: "2026-02-29", statementDay: 1, dueDay: 5 }),
    ).toBeNull();
    expect(
      simulateStatement({
        purchase: "2026-11-04",
        posted: "2026-11-03",
        statementDay: 1,
        dueDay: 5,
      }),
    ).toBeNull();
    expect(
      simulateStatement({
        purchase: "2026-11-04",
        statementDay: 0,
        dueDay: 32,
      }),
    ).toBeNull();
    expect(
      simulateStatement({ purchase: "9999-12-31", statementDay: 1, dueDay: 5 }),
    ).toBeNull();
  });
});

describe("billing-period charges in calendar reminders", () => {
  const card: Card = {
    id: "example-card",
    name: "Example card",
    color: "#152F38",
    last4: "1234",
    status: "Active",
    statementDay: 26,
    dueDay: 15,
  };
  const purchase = (date: string, expense: number): Transaction => ({
    id: date,
    date,
    card: card.id,
    expense,
    income: 0,
    categories: {},
  });

  it("shows prior-month charges on the due date without creating calendar expenses", () => {
    const rows = [
      purchase("2026-10-26", 600),
      purchase("2026-10-27", 25.04),
      purchase("2026-11-26", 300.55),
      {
        ...purchase("2026-11-24", 100),
        statement: {
          bank: "Example bank",
          kind: "card" as const,
          key: "a".repeat(64),
          postedDate: "2026-11-27",
        },
      },
      { ...purchase("2026-11-20", 500), card: "another-card" },
      { ...purchase("2026-11-21", 50), deleted: true },
      { ...purchase("2026-11-29", 0), income: 250 },
    ];
    expect(calendarItems("2026-12", "all", rows, [card], [])).toEqual([
      expect.objectContaining({
        kind: "card-due",
        date: "2026-12-15",
        billing: { start: "2026-10-27", end: "2026-11-26", amount: 325.59 },
      }),
    ]);
    expect(cardBillingSummary(card, "2027-01-15", rows)).toMatchObject({
      start: "2026-11-27",
      end: "2026-12-26",
      amount: 100,
    });
    expect(
      cardBillingSummary({ ...card, statementDay: null }, "2026-12-15", rows),
    ).toBeNull();
  });

  it("includes consecutive cycles that share a due date after a short month", () => {
    const cardWithLegacyDue = {
      ...card,
      dueDay: null,
      paymentDue: "2026-01-31",
      statementDay: 30,
    };
    const rows = [
      purchase("2026-02-28", 28),
      purchase("2026-03-30", 30),
      purchase("2026-03-31", 31),
    ];
    expect(cardBillingSummary(cardWithLegacyDue, "2026-03-31", rows)).toEqual({
      start: "2026-01-31",
      end: "2026-03-30",
      amount: 58,
    });
    expect(cardBillingSummary(cardWithLegacyDue, "2026-02-28", rows)).toBeNull();
  });
});
