import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CreditCard,
  Repeat2,
} from "lucide-react";
import { useApp } from "../context";
import type { paymentTimeline } from "../lib/calendar";
import { baht2 } from "../lib/finance";
import { dateText } from "../lib/recurring";
import { RecordIcon } from "./RecordIcon";

export function PaymentTimeline({
  timeline,
}: {
  timeline: ReturnType<typeof paymentTimeline>;
}) {
  const { calm, openCalendar, navigate } = useApp();
  const { days, start, end, renewalTotal, renewalCount, cardCount } = timeline;
  const strip = useRef<HTMLDivElement>(null);
  const selectedButton = useRef<HTMLButtonElement>(null);
  const firstEvent = days.findIndex((day) => day.events.length > 0);
  const [date, setDate] = useState(() => days[Math.max(0, firstEvent)].date);
  const found = days.findIndex((day) => day.date === date);
  const index = found < 0 ? Math.max(0, firstEvent) : found;
  const selected = days[index];
  const eventIndices = days.flatMap((day, at) =>
    day.events.length ? [at] : [],
  );
  const previousEvent = eventIndices.filter((at) => at < index).at(-1);
  const nextEvent = eventIndices.find((at) => at > index);

  useLayoutEffect(() => {
    const rail = strip.current;
    const button = selectedButton.current;
    if (!rail || !button) return;
    const left = button.offsetLeft;
    const right = left + button.offsetWidth;
    if (left >= rail.scrollLeft && right <= rail.scrollLeft + rail.clientWidth)
      return;
    rail.scrollTo({
      left: left - (rail.clientWidth - button.offsetWidth) / 2,
      behavior: calm ? "instant" : "smooth",
    });
  }, [calm, selected.date]);

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, at: number) {
    const moves: Record<string, number> = {
      ArrowLeft: at - 1,
      ArrowRight: at + 1,
      Home: 0,
      End: days.length - 1,
    };
    if (!Object.hasOwn(moves, event.key)) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(days.length - 1, moves[event.key]));
    setDate(days[next].date);
    strip.current
      ?.querySelector<HTMLButtonElement>(`[data-day-index="${next}"]`)
      ?.focus({ preventScroll: true });
  }

  return (
    <section
      className="payment-timeline"
      aria-labelledby="payment-timeline-title"
    >
      <div className="payment-timeline-summary">
        <div>
          <h2 id="payment-timeline-title">Next 30 days</h2>
          <p>
            {dateText(start)} – {dateText(end)} · Renewals and card due dates
          </p>
        </div>
        <div className="payment-timeline-amount">
          <span>Expected renewals</span>
          <strong>{baht2(renewalTotal)}</strong>
          <small>
            {renewalCount} {renewalCount === 1 ? "renewal" : "renewals"} ·{" "}
            {cardCount} card {cardCount === 1 ? "reminder" : "reminders"}
          </small>
        </div>
      </div>
      <div className="payment-timeline-controls">
        <div className="payment-timeline-key" aria-hidden="true">
          <span>
            <i className="renewal" /> Renewal
          </span>
          <span>
            <i className="due" /> Card due
          </span>
        </div>
        <div className="payment-timeline-actions">
          <button className="link-button" onClick={() => setDate(start)}>
            Today
          </button>
          <button
            type="button"
            className="icon-button secondary"
            aria-label="Previous event day"
            disabled={previousEvent === undefined}
            onClick={() =>
              previousEvent !== undefined && setDate(days[previousEvent].date)
            }
          >
            <ArrowLeft size={15} />
          </button>
          <button
            type="button"
            className="icon-button secondary"
            aria-label="Next event day"
            disabled={nextEvent === undefined}
            onClick={() =>
              nextEvent !== undefined && setDate(days[nextEvent].date)
            }
          >
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
      <div
        className="payment-timeline-strip"
        ref={strip}
        data-lenis-prevent-horizontal
        role="group"
        aria-label="30-day timeline dates"
      >
        {days.map(({ date, events }, at) => (
          <button
            className="payment-timeline-day"
            type="button"
            key={date}
            ref={at === index ? selectedButton : undefined}
            data-day-index={at}
            tabIndex={at === index ? 0 : -1}
            aria-label={`${dateText(date, "long")}${at === 0 ? ", today" : ""}, ${events.length} ${events.length === 1 ? "event" : "events"}`}
            aria-pressed={at === index}
            onClick={() => setDate(date)}
            onKeyDown={(event) => moveFocus(event, at)}
          >
            <span>{dateText(date).split(" ")[0]}</span>
            <strong>{Number(date.slice(8, 10))}</strong>
            <span className="payment-timeline-dots" aria-hidden="true">
              {events.some(({ kind }) => kind === "renewal") && (
                <i className="renewal" />
              )}
              {events.some(({ kind }) => kind === "card-due") && (
                <i className="due" />
              )}
            </span>
          </button>
        ))}
      </div>
      <div className="payment-timeline-detail">
        <header>
          <h3 aria-live="polite">
            <time dateTime={selected.date}>{dateText(selected.date)}</time>
            <span>
              {selected.events.length}{" "}
              {selected.events.length === 1 ? "event" : "events"}
            </span>
          </h3>
          <button
            className="secondary"
            onClick={() => openCalendar(selected.date)}
          >
            <CalendarDays size={15} /> Open calendar
          </button>
        </header>
        <motion.div
          key={selected.date}
          className="payment-timeline-events"
          initial={calm ? false : { opacity: 0.65, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: calm ? 0 : 0.23 }}
        >
          {selected.events.map((event) => (
            <button
              className="payment-timeline-event"
              type="button"
              key={event.id}
              onClick={() =>
                openCalendar(
                  event.date,
                  event.kind === "renewal" ? "renewals" : "cards",
                )
              }
            >
              <span className={`payment-event-icon ${event.kind}`}>
                {event.kind === "renewal" ? (
                  <RecordIcon
                    site={event.renewal.subscription.siteIcon}
                    size={19}
                    fallback={<Repeat2 size={15} />}
                  />
                ) : (
                  <CreditCard size={16} />
                )}
              </span>
              <span>
                <b>
                  {event.kind === "renewal" ? event.title : event.card.name}
                </b>
                <small>
                  {event.kind === "renewal"
                    ? "Expected renewal"
                    : "Card due date"}
                </small>
              </span>
              {event.kind === "renewal" && (
                <strong>{baht2(event.amount)}</strong>
              )}
              <ArrowUpRight size={14} aria-hidden="true" />
            </button>
          ))}
          {!selected.events.length && (
            <p>No renewals or card payments scheduled for this day.</p>
          )}
          {firstEvent < 0 && (
            <button
              className="link-button"
              type="button"
              onClick={() => navigate("subscriptions")}
            >
              Track subscriptions <ArrowRight size={14} />
            </button>
          )}
        </motion.div>
      </div>
    </section>
  );
}
