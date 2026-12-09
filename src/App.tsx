import { lazy, Suspense, useEffect, useState } from "react";
import { MotionConfig, motion, useScroll, useSpring } from "motion/react";
import {
  Bell,
  Home,
  Search,
  Settings,
  SlidersHorizontal,
  UserRoundPen,
} from "lucide-react";
import { useApp } from "./context";
import { useLedgerSync } from "./sync";
import { Finance } from "./lib/finance";
import { profileDisplayName } from "./lib/profile";
import { useWorkspaceScroll } from "./lib/scroll";
import { Dialogs } from "./components/Dialogs";
import { Atmosphere } from "./components/Atmosphere";
import { ProfileAvatar } from "./components/ProfileAvatar";
import { ThemeSwitch } from "./components/ThemeSwitch";
import { DropdownMenu } from "./components/ui/menus";
import { LiquidActions } from "./components/ui/liquid-controls";
import { warmPage, WorkspacePages } from "./components/WorkspacePages";
import {
  Brand,
  MobileNavigation,
  useDesktopNavigation,
  WorkspaceNavigation,
} from "./components/WorkspaceNavigation";
const WelcomePage = lazy(() => import("./components/WelcomePage"));

export default function App() {
  const { state, model, hasWorkbook, view, navigate, calm, open, dialog } =
    useApp();
  const sync = useLedgerSync();
  const [intro, setIntro] = useState(false);
  const [navigationOpen, setNavigationOpen] = useState(false);
  const desktopNavigation = useDesktopNavigation();
  const drawerOpen = !desktopNavigation && !dialog && !intro && navigationOpen;
  useWorkspaceScroll(calm, Boolean(dialog) || intro || drawerOpen, view);
  const profile = state.workspace.profile;
  const name = profile?.name || "My workspace";
  const profileName = profileDisplayName(profile) || "Your profile";
  useEffect(() => {
    setNavigationOpen(false);
  }, [desktopNavigation, dialog, intro, view]);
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
  const { scrollYProgress } = useScroll();
  const readingProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
  });
  const menu = [
    {
      label: "Edit profile",
      icon: <UserRoundPen size={16} />,
      action: () => open({ kind: "profile" }),
    },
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
            {!desktopNavigation && (
              <div className="workbench-mobile-brand">
                <MobileNavigation
                  open={drawerOpen}
                  onOpenChange={setNavigationOpen}
                  onWelcome={() => setIntro(true)}
                />
                <Brand onClick={() => navigate("overview")} />
              </div>
            )}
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
                heading={
                  <div className="profile-menu-heading">
                    <ProfileAvatar profile={profile} />
                    <strong>{profileName}</strong>
                  </div>
                }
                trigger={
                  <button
                    className="space-profile-trigger avatar"
                    aria-label="Workspace menu"
                    title={profileName}
                  >
                    <ProfileAvatar profile={profile} />
                  </button>
                }
                items={menu}
              />
            </div>
          </div>
        </header>
        {desktopNavigation && (
          <aside
            className="workbench-nav desktop-nav-rail"
            aria-label="Workspace navigation"
            data-lenis-prevent
          >
            <div className="workbench-brand">
              <Brand onClick={() => navigate("overview")} />
              <span>PERSONAL FINANCE</span>
            </div>
            <WorkspaceNavigation onWelcome={() => setIntro(true)} />
          </aside>
        )}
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
      <LiquidActions />
      <Suspense fallback={null}>
        {intro && <WelcomePage onClose={() => setIntro(false)} />}
      </Suspense>
    </MotionConfig>
  );
}
