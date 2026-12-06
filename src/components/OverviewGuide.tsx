import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { gsap } from "gsap";
import { motion } from "motion/react";
import {
  CalendarDays,
  ChartNoAxesCombined,
  Clock3,
  PieChart,
} from "lucide-react";
import { useApp } from "../context";
import type { paymentTimeline } from "../lib/calendar";
import { allocations } from "../lib/charts";
import {
  baht2,
  Finance,
  monthText,
  safeColor,
  signedMoney,
} from "../lib/finance";
import { dateText } from "../lib/recurring";
import { scrollWorkspaceTo } from "../lib/scroll";
import type { Transaction } from "../types";

const chapters = [
  { id: "overview-cashflow", label: "Cash flow", Icon: ChartNoAxesCombined },
  { id: "overview-spending-chapter", label: "Spending", Icon: PieChart },
  { id: "overview-activity", label: "Activity", Icon: CalendarDays },
  { id: "overview-upcoming", label: "Next 30 days", Icon: Clock3 },
] as const;

export function OverviewGuide({
  rows,
  timeline,
  children,
}: {
  rows: Transaction[];
  timeline: ReturnType<typeof paymentTimeline>;
  children: ReactNode;
}) {
  const { calm } = useApp();
  const root = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const artwork = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useLayoutEffect(() => {
    const frame = root.current;
    const decoration = artwork.current;
    if (calm || !frame || !decoration) return;
    const media = gsap.matchMedia();
    media.add("(min-width: 1280px) and (min-height: 640px)", () => {
      gsap.fromTo(
        decoration,
        { xPercent: -12, yPercent: -8, rotate: -18, scale: 1.02 },
        {
          xPercent: 14,
          yPercent: 12,
          rotate: 16,
          scale: 1.23,
          ease: "none",
          scrollTrigger: {
            trigger: frame,
            start: "top 72%",
            end: "bottom 68%",
            scrub: 0.55,
          },
        },
      );
    });
    return () => media.revert();
  }, [calm]);

  useEffect(() => {
    const frame = root.current;
    const nav = labels.current;
    const line = progress.current;
    if (!frame || !nav || !line) return;
    const sections = chapters.map(({ id }) =>
      frame.querySelector<HTMLElement>(`#${id}`),
    );
    let request = 0;
    const update = () => {
      request = 0;
      const threshold = nav.getBoundingClientRect().bottom + 32;
      const edges = sections.map(
        (section) => section?.getBoundingClientRect().top ?? Infinity,
      );
      const nearby = edges.reduce(
        (latest, edge, at) => (edge <= threshold ? at : latest),
        0,
      );
      const last = chapters.length - 1;
      const atEnd =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 2;
      const index = atEnd ? last : nearby;
      setActive(index);
      const distance = edges.at(-1)! - edges[0];
      const fraction =
        calm || atEnd
          ? index / last
          : (threshold - edges[0]) / Math.max(distance, 1);
      line.style.transform = `scaleX(${Math.max(0, Math.min(1, fraction))})`;
    };
    const queue = () => {
      if (!request) request = requestAnimationFrame(update);
    };
    update();
    const observer = new ResizeObserver(queue);
    observer.observe(frame);
    sections.forEach((section) => {
      if (section) observer.observe(section);
    });
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      cancelAnimationFrame(request);
    };
  }, [calm]);

  return (
    <div className="overview-guide" ref={root}>
      <aside
        className="overview-guide-rail"
        aria-label="Monthly overview navigation"
      >
        <nav
          className="overview-guide-nav"
          ref={labels}
          aria-label="Overview sections"
        >
          {chapters.map(({ id, label, Icon }, index) => (
            <button
              key={id}
              type="button"
              aria-current={index === active ? "location" : undefined}
              aria-controls={id}
              onClick={(event) => {
                const target = document.getElementById(id);
                if (target) scrollWorkspaceTo(target, !calm);
                if (event.detail === 0) target?.focus({ preventScroll: true });
              }}
            >
              <Icon size={15} aria-hidden="true" /> {label}
            </button>
          ))}
          <span className="overview-guide-progress" aria-hidden="true">
            <span ref={progress} />
          </span>
        </nav>
        <div className="overview-guide-deck" data-chapter={chapters[active].id}>
          <div
            className="overview-guide-art"
            ref={artwork}
            aria-hidden="true"
          />
          <GuidePreview active={active} rows={rows} timeline={timeline} />
        </div>
      </aside>
      <div className="overview-guide-content">{children}</div>
    </div>
  );
}

function GuidePreview({
  active,
  rows,
  timeline,
}: {
  active: number;
  rows: Transaction[];
  timeline: ReturnType<typeof paymentTimeline>;
}) {
  const { calm, model, month } = useApp();
  const { entries, total } = allocations(rows);
  const { net, expense } = Finance.totals(rows);
  const nextEvent = timeline.days.find((day) => day.events.length > 0);
  const history = Finance.monthly(model.transactions, [month])
    .filter((entry) => entry.month <= month)
    .slice(-4);
  const max = Math.max(1, ...history.map(({ net }) => Math.abs(net)));
  const days = Finance.daily(rows)
    .sort((a, b) => b.count - a.count || b.date.localeCompare(a.date))
    .slice(0, 3);

  return (
    <motion.section
      key={active}
      className="overview-guide-card"
      aria-label={`${chapters[active].label} preview`}
      initial={calm ? false : { opacity: 0.48, y: 19, scale: 0.975 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: calm ? 0 : 0.36, ease: [0.22, 1, 0.36, 1] }}
    >
      {active === 0 && (
        <>
          <span className="overview-preview-caption">
            {monthText(month)} · Net balance
          </span>
          <strong className="overview-preview-value">{signedMoney(net)}</strong>
          <h3>Net balance by month</h3>
          <ul className="overview-preview-bars">
            {history.map((entry) => (
              <li key={entry.month}>
                <span>
                  {new Date(`${entry.month}-01T12:00:00`).toLocaleDateString(
                    "en-US",
                    { month: "short", year: "2-digit" },
                  )}
                </span>
                <strong>{signedMoney(entry.net)}</strong>
                <span className="overview-preview-track" aria-hidden="true">
                  <i
                    className={entry.net < 0 ? "loss" : undefined}
                    style={{ width: `${(Math.abs(entry.net) / max) * 100}%` }}
                  />
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {active === 1 && (
        <>
          <span className="overview-preview-caption">
            {monthText(month)} · Recorded spending
          </span>
          <strong className="overview-preview-value">{baht2(expense)}</strong>
          <h3>Largest spending shares</h3>
          {entries.length ? (
            <ul className="overview-preview-bars">
              {entries
                .slice()
                .sort((a, b) => b.value - a.value)
                .slice(0, 3)
                .map((entry) => {
                  const share = (entry.value / total) * 100;
                  return (
                    <li key={entry.name}>
                      <span>{entry.name}</span>
                      <strong>{share.toFixed(1)}%</strong>
                      <span
                        className="overview-preview-track"
                        aria-hidden="true"
                      >
                        <i
                          style={{
                            width: `${share}%`,
                            background: safeColor(model.meta(entry.name).color),
                          }}
                        />
                      </span>
                    </li>
                  );
                })}
            </ul>
          ) : (
            <p>No spending recorded for this month.</p>
          )}
        </>
      )}
      {active === 2 && (
        <>
          <span className="overview-preview-caption">
            {monthText(month)} · Ledger activity
          </span>
          <strong className="overview-preview-value">
            {rows.length} {rows.length === 1 ? "entry" : "entries"}
          </strong>
          <h3>Busiest recorded days</h3>
          {days.length ? (
            <ul className="overview-preview-days">
              {days.map((day) => (
                <li key={day.date}>
                  <span>{dateText(day.date)}</span>
                  <strong>
                    {day.count} {day.count === 1 ? "record" : "records"}
                  </strong>
                </li>
              ))}
            </ul>
          ) : (
            <p>No activity recorded for this month.</p>
          )}
        </>
      )}
      {active === 3 && (
        <>
          <span className="overview-preview-caption">
            {dateText(timeline.start)} – {dateText(timeline.end)} · Expected
            renewals
          </span>
          <strong className="overview-preview-value">
            {baht2(timeline.renewalTotal)}
          </strong>
          <h3>Upcoming dates</h3>
          <ul className="overview-preview-days">
            <li>
              <span>Subscription renewals</span>
              <strong>{timeline.renewalCount}</strong>
            </li>
            <li>
              <span>Card reminders</span>
              <strong>{timeline.cardCount}</strong>
            </li>
            {nextEvent && (
              <li>
                <span>Next event day</span>
                <strong>{dateText(nextEvent.date)}</strong>
              </li>
            )}
          </ul>
        </>
      )}
    </motion.section>
  );
}
