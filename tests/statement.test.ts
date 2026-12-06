import { describe, expect, it } from "vitest";
import { simulateStatement } from "../src/lib/statement";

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
