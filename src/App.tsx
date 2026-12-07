import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  LayoutGroup,
  MotionConfig,
  motion,
  useScroll,
  useSpring,
} from "motion/react";
import {
  ArrowUpRight,
  Bell,
  Home,
  Search,
  Settings,
  SlidersHorizontal,
  Wallet,
} from "lucide-react";
import { useApp } from "./context";
import { useLedgerSync } from "./sync";
import { Finance } from "./lib/finance";
import { ROUTES, ROUTE_ICONS } from "./lib/routes";
import { useWorkspaceScroll } from "./lib/scroll";
import { Dialogs } from "./components/Dialogs";
import { Atmosphere } from "./components/Atmosphere";
import { ThemeSwitch } from "./components/ThemeSwitch";
import { DropdownMenu } from "./components/ui/menus";
import { warmPage, WorkspacePages } from "./components/WorkspacePages";
const WelcomePage = lazy(() => import("./components/WelcomePage"));

function Brand({ onClick }: { onClick: () => void }) {
  return (
    <a
      className="space-brand"
      href="#/overview"
      aria-label="Moneywise home"
      onClick={(event) => {
        event.preventDefault();
        onClick();
      }}
    >
      <span className="space-brand-mark">
        <Wallet size={21} />
      </span>
      <strong>
        moneywise<span className="brand-dot">.</span>
      </strong>
    </a>
  );
}

export default function App() {
  const { state, model, hasWorkbook, view, navigate, calm, open, dialog } =
    useApp();
  const sync = useLedgerSync();
  const [intro, setIntro] = useState(false);
  useWorkspaceScroll(calm, Boolean(dialog) || intro, view);
  const name = state.workspace.profile?.name || "My workspace";
  const navigationScroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const scroller = navigationScroller.current;
    const active =
      scroller?.querySelector<HTMLButtonElement>(".nav-item.active");
    if (scroller && active && scroller.scrollWidth > scroller.clientWidth) {
      const outer = scroller.getBoundingClientRect(),
        inner = active.getBoundingClientRect();
      if (inner.right > outer.right || inner.left < outer.left)
        scroller.scrollTo({
          left: scroller.scrollLeft + inner.left - outer.left - 12,
          behavior: calm ? "instant" : "smooth",
        });
    }
  }, [view, calm]);
  useEffect(() => {
    // Warm the two most common drill-throughs after the shell is interactive.
    const warm = () => {
      warmPage("transactions");
      warmPage("calendar");
    };
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(warm, { timeout: 1800 });
      return () => cancelIdleCallback(id);
    }
  }, []);
  const initials =
    name === "My workspace"
      ? "MW"
      : name
          .split(/\s+/)
          .slice(0, 2)
          .map((word) => word[0])
          .join("")
          .toUpperCase();
  const { scrollYProgress } = useScroll();
  const readingProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
  });
  const menu = [
    {
      label: "Welcome to Moneywise",
      icon: <Home size={16} />,
      action: () => setIntro(true),
    },
    {
      label: "Workspace preferences",
      icon: <SlidersHorizontal size={16} />,
      action: () => open({ kind: "preferences" }),
    },
    {
      label: "Settings",
      icon: <Settings size={16} />,
      action: () => navigate("settings"),
    },
  ];
  return (
    <MotionConfig
      reducedMotion={calm ? "always" : "never"}
      transition={{ type: "spring", bounce: 0, duration: 0.34 }}
    >
      <a
        className="skip-link"
        href="#app"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("app")?.focus();
        }}
      >
        Skip to finance workspace
      </a>
      <div className="moneywise-workbench">
        <Atmosphere calm={calm} />
        <header className="space-header sidebar">
          <motion.div
            className="studio-reading-progress"
            aria-hidden="true"
            style={{ scaleX: calm ? scrollYProgress : readingProgress }}
          />
          <div className="space-head-row">
            <div className="workbench-mobile-brand">
              <Brand onClick={() => navigate("overview")} />
            </div>
            <button
              className="space-search icon-button"
              onClick={() => open({ kind: "search" })}
              aria-label="Search your finances"
              aria-keyshortcuts="Control+K Meta+K"
            >
              <Search />
              <span>Search or jump to…</span>
              <kbd>Ctrl K</kbd>
            </button>
            <div className="space-head-tools">
              <button
                className="space-shell-icon"
                aria-label="View payment reminders"
                onClick={() => open({ kind: "reminders" })}
              >
                <Bell />
                {(model.upcoming().length > 0 ||
                  model.renewals.reminders(
                    Finance.localDate(),
                    state.workspace.subscriptionReminderDays,
                  ).length > 0) && <span className="space-reminder-dot" />}
              </button>
              <ThemeSwitch />
              <DropdownMenu
                label="Workspace menu"
                trigger={
                  <button
                    className="space-profile-trigger avatar"
                    aria-label="Workspace menu"
                  >
                    {initials}
                  </button>
                }
                items={menu}
              />
            </div>
          </div>
        </header>
        <aside
          className="space-nav-band workbench-nav"
          aria-label="Workspace navigation"
          data-lenis-prevent
        >
          <div className="workbench-brand">
            <Brand onClick={() => navigate("overview")} />
            <span>PERSONAL FINANCE</span>
          </div>
          <div className="space-nav-row" ref={navigationScroller}>
            <LayoutGroup id="main-navigation">
              <nav aria-label="Main navigation">
                {["Workspace", "Manage"].map((group) => (
                  <div className="workbench-nav-group" key={group}>
                    <span className="workbench-nav-label">{group}</span>
                    {ROUTES.filter((item) => item.group === group).map(
                      ({ view: target, label }) => {
                        const Icon = ROUTE_ICONS[target];
                        return (
                          <button
                            key={target}
                            className={`nav-item react-nav-item ${view === target ? "active" : ""}`}
                            aria-current={view === target ? "page" : undefined}
                            data-view={target}
                            onPointerEnter={() => warmPage(target)}
                            onFocus={() => warmPage(target)}
                            onClick={() => navigate(target)}
                          >
                            {view === target && (
                              <motion.span
                                className="react-nav-selection"
                                aria-hidden="true"
                                layoutId={calm ? undefined : "nav-selection"}
                                transition={
                                  calm
                                    ? { duration: 0 }
                                    : {
                                        type: "spring",
                                        bounce: 0,
                                        duration: 0.32,
                                      }
                                }
                              />
                            )}
                            <Icon />
                            <span>{label}</span>
                          </button>
                        );
                      },
                    )}
                  </div>
                ))}
              </nav>
            </LayoutGroup>
            <div className="space-nav-meta">
              <button
                className="studio-welcome-link"
                onClick={() => setIntro(true)}
              >
                Welcome <ArrowUpRight size={14} />
              </button>
              <span className="space-status">
                <i />
                {sync.phase === "synced" ? "Synced across devices" : "Saved on this browser"}
              </span>
            </div>
          </div>
        </aside>
        <div className="workbench-main">
          <main className="main">
            <WorkspacePages name={name} />
            <footer className="space-footer">
              <div className="source-note">
                {hasWorkbook && state.workspace.mode === "workbook"
                  ? `Workbook history + your entries · ${model.transactions.length} recorded days & transactions`
                  : sync.connected
                    ? "Your personal ledger · account sync"
                    : "Your personal ledger · data stays in this browser"}
                <br />
                Save data regularly to keep a portable backup.
              </div>
              <div>
                <button onClick={() => open({ kind: "preferences" })}>
                  Workspace preferences
                </button>
                <span aria-hidden="true"> · </span>
                <button onClick={() => navigate("settings")}>Settings</button>
                <span aria-hidden="true"> · </span>
                <button onClick={() => setIntro(true)}>Replay welcome</button>
              </div>
            </footer>
          </main>
        </div>
      </div>
      <Dialogs />
      <Suspense fallback={null}>
        {intro && <WelcomePage onClose={() => setIntro(false)} />}
      </Suspense>
    </MotionConfig>
  );
}
