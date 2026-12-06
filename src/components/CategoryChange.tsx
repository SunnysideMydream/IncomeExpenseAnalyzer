import { useState } from "react";
import { ArrowLeftRight, ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import { EMPTY_FILTERS, useApp } from "../context";
import { allocationChanges, allocations, type Allocation } from "../lib/charts";
import { baht2, monthText, nextMonth, signedMoney } from "../lib/finance";
import type { Transaction } from "../types";

export function CategoryChange({
  entries,
  previousRows,
  overallocated,
}: {
  entries: Allocation[];
  previousRows: Transaction[];
  overallocated: boolean;
}) {
  const { month, calm, openMonth, setFilters } = useApp();
  const [selection, setSelection] = useState("");
  const previousMonth = nextMonth(month, -1);
  const previous = allocations(previousRows);
  const changes = allocationChanges(entries, previous.entries);
  if (!previousRows.length || !changes.length)
    return (
      <div className="studio-empty-chart" role="status">
        <ArrowLeftRight />
        <h4>
          {!previousRows.length
            ? `No records for ${monthText(previousMonth)}`
            : "No spending in either month"}
        </h4>
        <p>
          {!previousRows.length
            ? "Choose a month with a recorded prior month to compare spending."
            : "Category changes appear when you record expenses."}
        </p>
      </div>
    );

  const selected =
    changes.find((change) => change.id === selection) || changes[0];
  const max = Math.max(0.01, Math.abs(changes[0].difference));
  const viewRecords = (target: string) => {
    openMonth(target);
    setFilters({
      ...EMPTY_FILTERS,
      type: "expense",
      category: selected.unallocated ? "" : selected.name,
    });
  };
  return (
    <div className="category-change">
      <div className="category-change-period">
        <span>{monthText(previousMonth)}</span>
        <ArrowLeftRight size={14} aria-hidden="true" />
        <span>{monthText(month)}</span>
      </div>
      <div className="category-change-scale" aria-hidden="true">
        <span>Less spending</span>
        <span>More spending</span>
      </div>
      <div
        className="category-change-list"
        role="group"
        aria-label="Change in category spending"
      >
        {changes.map((change) => {
          const direction = change.difference < 0 ? "less" : "more";
          const delta = `${change.difference > 0 ? "+" : ""}${signedMoney(change.difference)}`;
          return (
            <button
              key={change.id}
              type="button"
              className="category-change-row"
              aria-label={`${change.name}: ${delta} change`}
              aria-pressed={selected.id === change.id}
              onClick={() => setSelection(change.id)}
            >
              <span className="category-change-label">
                <span>{change.name}</span>
                <strong
                  className={
                    change.difference < 0
                      ? "positive"
                      : change.difference > 0
                        ? "negative"
                        : ""
                  }
                >
                  {delta}
                </strong>
              </span>
              <span className="category-change-track" aria-hidden="true">
                <motion.i
                  data-direction={direction}
                  initial={calm ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{
                    duration: calm ? 0 : 0.3,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{
                    width: `${(Math.abs(change.difference) * 49.5) / max}%`,
                  }}
                />
              </span>
            </button>
          );
        })}
      </div>
      <div
        className="category-change-detail"
        aria-label="Selected category comparison"
      >
        <h4>{selected.name}</h4>
        <dl>
          <div>
            <dt>{monthText(previousMonth)}</dt>
            <dd>{baht2(selected.previous)}</dd>
          </div>
          <div>
            <dt>{monthText(month)}</dt>
            <dd>{baht2(selected.current)}</dd>
          </div>
        </dl>
        <div className="category-change-links">
          {selected.previous > 0 && (
            <button
              type="button"
              className="link-button"
              onClick={() => viewRecords(previousMonth)}
            >
              View {monthText(previousMonth)} <ArrowUpRight size={14} />
            </button>
          )}
          {selected.current > 0 && (
            <button
              type="button"
              className="link-button"
              onClick={() => viewRecords(month)}
            >
              View {monthText(month)} <ArrowUpRight size={14} />
            </button>
          )}
        </div>
      </div>
      {(overallocated || previous.overallocated) && (
        <p className="studio-hint">
          Some category allocations exceed recorded spending. This comparison
          uses the allocation amounts.
        </p>
      )}
    </div>
  );
}
