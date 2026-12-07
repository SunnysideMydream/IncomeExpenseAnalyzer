import { useSyncExternalStore } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUpRight, Menu, Wallet, X } from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
import { useApp } from "../context";
import { ROUTES, ROUTE_ICONS } from "../lib/routes";
import { useLedgerSync } from "../sync";
import { warmPage } from "./WorkspacePages";

const desktopQuery = "(min-width: 1100px)";
function subscribeToViewport(onChange: () => void) {
  const query = window.matchMedia(desktopQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
export function useDesktopNavigation() {
  return useSyncExternalStore(
    subscribeToViewport,
    () => window.matchMedia(desktopQuery).matches,
  );
}

export function Brand({ onClick }: { onClick: () => void }) {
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

export function WorkspaceNavigation({
  onWelcome,
  onSelect,
}: {
  onWelcome: () => void;
  onSelect?: () => void;
}) {
  const { view, navigate, calm } = useApp();
  const sync = useLedgerSync();
  return (
    <div className="space-nav-row" data-lenis-prevent>
      <LayoutGroup id="main-navigation">
        <nav aria-label="Main navigation">
          {(["Workspace", "Manage"] as const).map((group) => (
            <div className="workbench-nav-group" key={group}>
              <span className="workbench-nav-label">{group}</span>
              {ROUTES.filter((item) => item.group === group).map(
                ({ view: target, label }) => {
                  const Icon = ROUTE_ICONS[target];
                  const active = view === target;
                  return (
                    <button
                      key={target}
                      type="button"
                      className={`nav-item react-nav-item${active ? " active" : ""}`}
                      aria-current={active ? "page" : undefined}
                      data-view={target}
                      onPointerEnter={() => warmPage(target)}
                      onFocus={() => warmPage(target)}
                      onClick={() => {
                        onSelect?.();
                        navigate(target);
                      }}
                    >
                      {active && (
                        <motion.span
                          className="react-nav-selection"
                          aria-hidden="true"
                          layoutId={
                            calm || onSelect ? undefined : "nav-selection"
                          }
                          transition={
                            calm
                              ? { duration: 0 }
                              : { type: "spring", bounce: 0, duration: 0.32 }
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
          type="button"
          onClick={onWelcome}
        >
          Welcome <ArrowUpRight size={14} />
        </button>
        <span className="space-status">
          <i />
          {sync.phase === "synced"
            ? "Synced across devices"
            : "Saved on this browser"}
        </span>
      </div>
    </div>
  );
}

export function MobileNavigation({
  open,
  onOpenChange,
  onWelcome,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onWelcome: () => void;
}) {
  const { navigate } = useApp();
  const close = () => onOpenChange(false);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger
        className="mobile-nav-toggle"
        aria-label="Open navigation"
      >
        <Menu size={21} />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="mobile-nav-scrim" />
        <Dialog.Content
          className="workbench-nav mobile-nav-drawer"
          aria-describedby={undefined}
          data-lenis-prevent
        >
          <div className="mobile-nav-header">
            <Dialog.Title className="sr-only">Navigation</Dialog.Title>
            <Brand
              onClick={() => {
                close();
                navigate("overview");
              }}
            />
            <Dialog.Close
              className="mobile-nav-close"
              aria-label="Close navigation"
            >
              <X size={21} />
            </Dialog.Close>
          </div>
          <WorkspaceNavigation
            onSelect={close}
            onWelcome={() => {
              close();
              onWelcome();
            }}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
