import {
  lazy,
  Suspense,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CalendarDays, Home } from "lucide-react";
import { gsap } from "gsap";
import { useApp } from "../context";
import { ROUTES } from "../lib/routes";
import { scrollWorkspaceTo, useScrollReveals } from "../lib/scroll";
import type { View } from "../types";

const loaders = {
  overview: () => import("../pages/Overview"),
  transactions: () => import("../pages/Transactions"),
  calendar: () => import("../pages/Calendar"),
  accounts: () => import("../pages/Accounts"),
  cards: () => import("../pages/Cards"),
  subscriptions: () => import("../pages/Subscriptions"),
  installments: () => import("../pages/Installments"),
  categories: () => import("../pages/Categories"),
  settings: () => import("../pages/Settings"),
};
const pages = {
  overview: lazy(loaders.overview),
  transactions: lazy(loaders.transactions),
  calendar: lazy(loaders.calendar),
  accounts: lazy(loaders.accounts),
  cards: lazy(loaders.cards),
  subscriptions: lazy(loaders.subscriptions),
  installments: lazy(loaders.installments),
  categories: lazy(loaders.categories),
  settings: lazy(loaders.settings),
};

export function warmPage(view: View) {
  void loaders[view]().catch(() => {});
}

const routeOrder = ROUTES.map(({ view }) => view);
const travel = (node: HTMLElement) =>
  Math.max(28, Math.min(72, node.clientWidth * 0.082));

// The main surface swipes, while the content follows in reading order.
const cues = [
  { role: "title", at: 0.015, lift: 15, stagger: 0 },
  { role: "controls", at: 0.045, lift: 13, stagger: 0.028 },
  { role: "lead", at: 0.09, lift: 22, stagger: 0.038 },
  { role: "item", at: 0.14, lift: 22, stagger: 0.045 },
] as const;

function PageArrival({
  calm,
  direction,
  children,
}: {
  calm: boolean;
  direction: number;
  children: ReactNode;
}) {
  const pane = useRef<HTMLDivElement>(null);
  const complete = useRef(false);
  useScrollReveals(pane, calm);

  useLayoutEffect(() => {
    const node = pane.current;
    if (!node) return;
    const focusAt = node.closest("#app");
    if (direction && focusAt && document.activeElement === focusAt)
      node
        .querySelector<HTMLElement>("#page-title")
        ?.focus({ preventScroll: true });
    if (calm) complete.current = true;
    if (complete.current) return;

    const context = gsap.context(() => {
      node.dataset.pageArriving = "";
      const timeline = gsap.timeline({
        defaults: { ease: "power3.out" },
        onComplete: () => {
          complete.current = true;
          delete node.dataset.pageArriving;
        },
      });
      timeline.fromTo(
        node,
        { x: direction * travel(node), y: direction ? 0 : 17, opacity: 0.72 },
        {
          x: 0,
          y: 0,
          opacity: 1,
          duration: 0.4,
          clearProps: "transform,opacity",
        },
        0,
      );
      const heading = node.querySelector("#page-title");
      if (heading)
        timeline.fromTo(
          heading,
          { clipPath: "inset(-10% 88% -10% -4%)" },
          {
            clipPath: "inset(-10% -4% -10% -4%)",
            duration: 0.44,
            clearProps: "clipPath",
          },
          0.035,
        );
      // Limit stagger to a handful of landmarks. The rest of a long list is ready to scroll.
      for (const { role, at, lift, stagger } of cues) {
        const targets = Array.from(
          node.querySelectorAll<HTMLElement>(`[data-page-enter="${role}"]`),
        ).slice(0, role === "item" ? 6 : 4);
        if (!targets.length) continue;
        timeline.fromTo(
          targets,
          { y: lift, opacity: role === "item" ? 0.58 : 0.7 },
          {
            y: 0,
            opacity: 1,
            duration: 0.31,
            stagger,
            clearProps: "transform,opacity",
          },
          at,
        );
      }
    }, node);
    return () => {
      context.revert();
      delete node.dataset.pageArriving;
    };
  }, [calm, direction]);

  return (
    <div ref={pane} className="page-arrival">
      {children}
    </div>
  );
}

export function WorkspacePages({ name }: { name: string }) {
  const { view, calm, openCalendar } = useApp();
  const [shown, setShown] = useState({ view, direction: 0 });
  const section = useRef<HTMLElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const leaving = shown.view !== view;
  const current = ROUTES.find((route) => route.view === shown.view)!;
  const Page = pages[shown.view];

  useLayoutEffect(() => {
    if (shown.direction) scrollWorkspaceTo(0);
  }, [shown]);

  useLayoutEffect(() => {
    const frame = surface.current;
    if (!frame) return;
    if (!leaving) {
      if (!frame.style.transform) return;
      if (calm) {
        gsap.set(frame, { clearProps: "transform,opacity" });
        return;
      }
      // Re-selecting the visible page reverses the swipe from its current position.
      frame.dataset.pageSettling = "";
      const settle = gsap.to(frame, {
        x: 0,
        opacity: 1,
        duration: 0.22,
        ease: "power3.out",
        clearProps: "transform,opacity",
        onComplete: () => {
          delete frame.dataset.pageSettling;
        },
      });
      return () => {
        settle.kill();
        delete frame.dataset.pageSettling;
      };
    }

    if (frame.contains(document.activeElement))
      section.current?.focus({ preventScroll: true });
    const direction =
      routeOrder.indexOf(view) > routeOrder.indexOf(shown.view) ? 1 : -1;
    const show = () => setShown({ view, direction });
    warmPage(view);
    if (calm || !frame.querySelector("[data-page]")) {
      show();
      return;
    }
    const exit = gsap.to(frame, {
      x: direction * -travel(frame) * 0.75,
      opacity: 0.46,
      duration: 0.155,
      ease: "power2.in",
      onComplete: show,
    });
    return () => {
      exit.kill();
    };
  }, [calm, leaving, shown.view, view]);

  return (
    <section
      id="app"
      className="page-stage"
      tabIndex={-1}
      ref={section}
      aria-label="Finance workspace"
    >
      <div
        key={shown.view}
        ref={surface}
        className="page-surface"
        inert={leaving}
        data-page-leaving={leaving ? view : undefined}
      >
        <Suspense
          fallback={
            <div className="route-loading" role="status">
              Opening {current.label.toLowerCase()}…
            </div>
          }
        >
          <PageArrival calm={calm} direction={shown.direction}>
            {shown.view !== "overview" && (
              <div className="space-page-heading">
                <div data-page-enter="title">
                  <div className="space-breadcrumb">
                    <Home />
                    <span>{name}</span>
                    <span>/</span>
                    <span>{current.label}</span>
                  </div>
                  <h1 id="page-title" tabIndex={-1}>
                    {current.label}
                    <span className="studio-title-dot">.</span>
                  </h1>
                  <p className="studio-page-description">{current.title}</p>
                </div>
                {shown.view !== "settings" && (
                  <button
                    className="space-today"
                    data-page-enter="controls"
                    aria-label="Open calendar for today"
                    onClick={() => openCalendar()}
                  >
                    <CalendarDays />
                    <span>
                      {new Date().toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </button>
                )}
              </div>
            )}
            <div data-page={shown.view}>
              <Page />
            </div>
          </PageArrival>
        </Suspense>
      </div>
    </section>
  );
}
