import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import { ArrowUpRight } from "lucide-react";
import { useApp, EMPTY_FILTERS } from "../context";
import { allocations, type Allocation } from "../lib/charts";
import { baht2, Finance, monthText, safeColor } from "../lib/finance";
import { scrollWorkspaceTo } from "../lib/scroll";
import type { Transaction } from "../types";

const plotHeight = 180;
const bandGap = 11;
const inset = 10;

function ribbon(source: number, target: number, height: number) {
  return `M 10 ${source}
    C 175 ${source}, 195 ${target}, 355 ${target}
    L 355 ${target + height}
    C 195 ${target + height}, 175 ${source + height}, 10 ${source + height}
    Z`;
}

function spendingBands(entries: Allocation[], total: number) {
  const rest = entries.slice(4);
  let groupName = "Other categories";
  while (entries.some((entry) => entry.name === groupName))
    groupName += " (remaining)";
  const visible =
    rest.length <= 1
      ? entries
      : [
          ...entries.slice(0, 4),
          {
            name: groupName,
            value: Finance.money(
              rest.reduce((sum, entry) => sum + entry.value, 0),
            ),
            grouped: true,
          },
        ];
  const separation = Math.max(0, visible.length - 1) * bandGap;
  let cursor = 0;
  return visible.map((entry, index) => {
    const share = entry.value / total;
    const height = (plotHeight - separation) * share;
    const source = inset + cursor + separation / 2;
    const target = inset + cursor + index * bandGap;
    cursor += height;
    return {
      ...entry,
      share,
      start: ribbon(source, source, height),
      finish: ribbon(source, target, height),
      grouped: "grouped" in entry,
      unallocated: "unallocated" in entry && entry.unallocated,
    };
  });
}

export function SpendingFlow({ rows }: { rows: Transaction[] }) {
  const { calm, model, month, navigate, setFilters, setTxMode, setPage } =
    useApp();
  const data = useMemo(() => {
    const { entries, total, expense, overallocated } = allocations(rows);
    return {
      bands: spendingBands(entries, total),
      total,
      expense,
      overallocated,
    };
  }, [rows]);
  const [highlight, setHighlight] = useState<string | null>(null);
  const plot = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    const chart = plot.current;
    if (calm || !chart) return;
    const paths = chart.querySelectorAll(".spending-flow-ribbon");
    const animation = gsap.context(() => {
      gsap.fromTo(
        paths,
        { attr: { d: (index: number) => data.bands[index].start } },
        {
          attr: { d: (index: number) => data.bands[index].finish },
          ease: "none",
          scrollTrigger: {
            trigger: chart,
            start: "top 94%",
            end: "center 53%",
            scrub: 0.38,
          },
        },
      );
    }, chart);
    return () => animation.revert();
  }, [calm, data]);

  function explore(band: (typeof data.bands)[number]) {
    if (band.grouped) {
      const section = document.getElementById("overview-spending");
      const heading = section?.querySelector("h3");
      if (section && heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
        scrollWorkspaceTo(section, !calm);
      }
      return;
    }
    navigate("transactions");
    setTxMode("day");
    setPage(0);
    setFilters({
      ...EMPTY_FILTERS,
      type: "expense",
      category: band.unallocated ? "" : band.name,
    });
  }

  const bandColor = (band: (typeof data.bands)[number]) =>
    band.grouped || band.unallocated
      ? "#91a9b7"
      : safeColor(model.meta(band.name).color);

  return (
    <section className="spending-flow" aria-labelledby="spending-flow-title">
      <header className="spending-flow-heading">
        <div>
          <h2 id="spending-flow-title">Spending flow</h2>
          <p>{monthText(month)}</p>
        </div>
        <div className="spending-flow-total">
          <span>Recorded spending</span>
          <strong>{baht2(data.expense)}</strong>
        </div>
      </header>
      {data.bands.length ? (
        <div className="spending-flow-chart">
          <svg
            ref={plot}
            viewBox="0 0 365 200"
            aria-hidden="true"
            focusable="false"
          >
            <g className="spending-flow-grid">
              {[10, 95, 182.5, 270, 355].map((x) => (
                <line key={x} x1={x} x2={x} y1="0" y2="200" />
              ))}
            </g>
            {data.bands.map((band) => (
              <path
                className="spending-flow-ribbon"
                data-highlight={highlight ? band.name === highlight : undefined}
                key={band.name}
                d={band.finish}
                fill={bandColor(band)}
                stroke={bandColor(band)}
                onPointerEnter={() => setHighlight(band.name)}
                onPointerLeave={() => setHighlight(null)}
                onClick={() => explore(band)}
              />
            ))}
          </svg>
          <ul className="spending-flow-legend">
            {data.bands.map((band) => (
              <li key={band.name}>
                <button
                  type="button"
                  aria-label={
                    band.grouped
                      ? "Show all spending categories"
                      : band.unallocated
                        ? "Show recorded expenses"
                        : `Open ${band.name} in Transactions`
                  }
                  data-highlight={highlight === band.name}
                  onPointerEnter={() => setHighlight(band.name)}
                  onPointerLeave={() => setHighlight(null)}
                  onFocus={() => setHighlight(band.name)}
                  onBlur={() => setHighlight(null)}
                  onClick={() => explore(band)}
                >
                  <i
                    style={{ background: bandColor(band) }}
                    aria-hidden="true"
                  />
                  <span>
                    {band.name}
                    <small>{(band.share * 100).toFixed(1)}%</small>
                  </span>
                  <strong>{baht2(band.value)}</strong>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="spending-flow-empty">
          No spending recorded for this month.
        </p>
      )}
      {data.overallocated && (
        <p className="spending-flow-note">
          Recorded category allocations total {baht2(data.total)}. The flow
          shows the proportions of those allocations.
        </p>
      )}
    </section>
  );
}
