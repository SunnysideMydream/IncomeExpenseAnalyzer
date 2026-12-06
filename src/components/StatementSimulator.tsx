import { useState } from "react";
import {
  CalendarClock,
  Calculator,
  ChevronRight,
  CreditCard,
} from "lucide-react";
import { useApp } from "../context";
import { Finance } from "../lib/finance";
import { dateText } from "../lib/recurring";
import { simulateStatement } from "../lib/statement";
import type { Card } from "../types";
import { ChargeDate } from "./common";
import { DatePicker } from "./ui/date-picker";
import { NumberField } from "./ui/number-field";
import { Select } from "./ui/select";

export function StatementSimulator() {
  const { model, open } = useApp();
  const cards = model.cards;
  const [selection, setSelection] = useState<string | null>(null);
  const [purchase, setPurchase] = useState(Finance.localDate());
  const [posted, setPosted] = useState("");
  const card =
    selection === null
      ? cards.find((item) => item.kind === "credit") ?? cards[0]
      : cards.find((item) => item.id === selection);

  return (
    <section
      id="statement-simulator"
      className="statement-simulator"
      data-scroll-reveal
      aria-labelledby="statement-simulator-title"
      tabIndex={-1}
    >
      <header className="statement-heading">
        <span className="statement-icon">
          <Calculator size={22} />
        </span>
        <div>
          <h2 id="statement-simulator-title">Statement simulator</h2>
          <p>See which statement and payment due date a purchase falls into.</p>
        </div>
      </header>
      <div className="statement-layout">
        <div className="statement-inputs">
          {cards.length > 0 && (
            <div className="field">
              <label htmlFor="statement-card">Card</label>
              <Select
                id="statement-card"
                label="Card"
                value={card?.id || ""}
                onChange={setSelection}
                options={[
                  { value: "", label: "Custom statement dates" },
                  ...cards.map((item) => ({
                    value: item.id,
                    label: item.name,
                  })),
                ]}
              />
            </div>
          )}
          <div className="form-grid">
            <div className="field">
              <label htmlFor="statement-purchase">Purchase date</label>
              <DatePicker
                id="statement-purchase"
                label="Purchase date"
                value={purchase}
                onChange={setPurchase}
              />
            </div>
            <div className="field">
              <label htmlFor="statement-posted">Posted date (optional)</label>
              <DatePicker
                id="statement-posted"
                label="Posted date (optional)"
                value={posted}
                onChange={setPosted}
              />
            </div>
          </div>
        </div>
        <CycleResult
          key={`${card?.id || "custom"}:${card?.statementDay}:${card?.dueDay}`}
          card={card}
          purchase={purchase}
          posted={posted}
        />
      </div>
      <div className="statement-foot">
        <p>
          Use the posted date if your bank processed the purchase later. The
          closing day counts toward that statement. Short months use the last
          day.
        </p>
        {card && (
          <button
            className="link-button"
            type="button"
            onClick={() => open({ kind: "card", card })}
          >
            <CreditCard size={15} /> Edit saved card dates
          </button>
        )}
      </div>
    </section>
  );
}

function CycleResult({
  card,
  purchase,
  posted,
}: {
  card?: Card;
  purchase: string;
  posted: string;
}) {
  const [closing, setClosing] = useState(String(card?.statementDay || ""));
  const [due, setDue] = useState(
    String(card?.dueDay || Number(card?.paymentDue?.slice(8, 10)) || ""),
  );
  const result = simulateStatement({
    purchase,
    posted,
    statementDay: Number(closing),
    dueDay: Number(due),
  });

  return (
    <>
      <div className="statement-days form-grid">
        <div className="field">
          <label htmlFor="simulate-closing-day">Statement closing day</label>
          <NumberField
            id="simulate-closing-day"
            label="simulated closing day"
            min={1}
            max={31}
            value={closing}
            onChange={setClosing}
          />
        </div>
        <div className="field">
          <label htmlFor="simulate-due-day">Payment due day</label>
          <NumberField
            id="simulate-due-day"
            label="simulated due day"
            min={1}
            max={31}
            value={due}
            onChange={setDue}
          />
        </div>
      </div>
      <div className="statement-result" aria-live="polite" aria-atomic="true">
        {result ? (
          <>
            <span className="statement-cutoff" data-after={result.afterCutoff}>
              {result.afterCutoff
                ? "After cutoff · later statement"
                : "Within cutoff · this statement"}
            </span>
            <div className="statement-due">
              <ChargeDate date={result.due} />
              <div>
                <span>Estimated payment due</span>
                <strong>{dateText(result.due, "long")}</strong>
              </div>
            </div>
            <dl className="statement-dates">
              <div>
                <dt>Statement period</dt>
                <dd>
                  {dateText(result.start)} <ChevronRight size={13} />{" "}
                  {dateText(result.statement)}
                </dd>
              </div>
              <div>
                <dt>Statement closes</dt>
                <dd>{dateText(result.statement, "long")}</dd>
              </div>
            </dl>
          </>
        ) : (
          <div className="statement-empty">
            <CalendarClock size={26} />
            <p>
              {posted && purchase && posted < purchase
                ? "The posted date must be on or after the purchase date."
                : "Choose a purchase date and enter closing and due days from 1 to 31."}
            </p>
          </div>
        )}
      </div>
    </>
  );
}
