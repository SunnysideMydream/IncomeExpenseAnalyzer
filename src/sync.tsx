import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./auth";
import { useApp } from "./context";
import { LiquidWelcome } from "./components/shadcnspace/TextEffects";
import {
  createRemoteLedger,
  hasLedgerContents,
  localSnapshot,
} from "./lib/ledger-sync";
import { parseLedgerSnapshot, readState } from "./lib/model";
import type { LedgerState } from "./types";

type Cursor = { revision: string; digest: string; hasContents: boolean };
type Phase =
  | "checking"
  | "ready"
  | "synced"
  | "syncing"
  | "conflict"
  | "waiting"
  | "setup";
type SyncState = { phase: Phase; connected: boolean };
type Action = "refresh" | "enable" | "keep-local" | "use-cloud";
type Job = { action: Action; revision?: string; local?: LedgerState };
type LedgerSync = SyncState & {
  refresh: () => void;
  enable: () => void;
  keepLocal: () => void;
  useCloud: () => void;
  copyGuest: () => void;
};
const SyncContext = createContext<LedgerSync | null>(null);
const initial: SyncState = { phase: "checking", connected: false };

function hasSyncContents(state: LedgerState) {
  // Saving an empty profile marks a deliberate edit on a profile-only ledger.
  return hasLedgerContents(state) || Boolean(state.workspace.profile);
}

export function useLedgerSync() {
  const context = useContext(SyncContext);
  if (!context) throw Error("Moneywise sync provider missing.");
  return context;
}

function readCursor(key: string): Cursor | null {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    return typeof value?.revision === "string" &&
      typeof value?.digest === "string" &&
      typeof value?.hasContents === "boolean"
      ? value
      : null;
  } catch {
    return null;
  }
}

export function LedgerSyncProvider({ children }: { children: ReactNode }) {
  const { client, session, storagePrefix, recovery } = useAuth();
  const { state, store } = useApp();
  const userId = session?.user.id;
  const signedIn = Boolean(client && userId && !recovery);
  const [status, setStatus] = useState<SyncState>(initial);
  const controls = useRef<((action: Action) => void) | null>(null);

  useEffect(() => {
    if (!client || !userId || recovery) return;
    const remote = createRemoteLedger(client, userId);
    const key = storagePrefix + "mw-sync-cursor";
    let cursor = readCursor(key);
    let connected = Boolean(cursor);
    let conflictRevision: string | undefined;
    let pending: Job | undefined;
    let request: AbortController | undefined;
    let timer: number | undefined;
    let closed = false;
    const report = (phase: Phase) => {
      if (!closed)
        setStatus((previous) =>
          previous.phase === phase && previous.connected === connected
            ? previous
            : { phase, connected },
        );
    };
    function remember(revision: string, digest: string, hasContents: boolean) {
      if (cursor?.revision === revision && cursor.digest === digest) return;
      cursor = { revision, digest, hasContents };
      localStorage.setItem(key, JSON.stringify(cursor));
    }
    function conflict(revision: string) {
      conflictRevision = revision;
      report("conflict");
    }

    async function run(job: Job) {
      if (closed) return;
      if (request) {
        if (!pending || job.action !== "refresh") pending = job;
        return;
      }
      const controller = new AbortController();
      request = controller;
      const { signal } = controller;
      const deadline = window.setTimeout(() => controller.abort(), 10_000);
      try {
        const { action } = job;
        if (action !== "refresh") report("syncing");
        const revision = await remote.revision(signal);
        signal.throwIfAborted();
        connected = revision !== null;
        cursor = readCursor(key) || cursor;
        const local = await localSnapshot(store.getSnapshot());
        const localHasContents = hasSyncContents(local.state);
        // A missing device cache must never replace a populated cloud ledger.
        const missingCache = cursor?.hasContents && !localHasContents;
        const stillCurrent = () => store.getSnapshot() === local.state;
        const chosenCopy = action === "keep-local" || action === "use-cloud";

        async function upload(previous: string | null) {
          if (!stillCurrent()) return schedule();
          parseLedgerSnapshot(local.snapshot);
          report("syncing");
          const saved = await remote.write(local.snapshot, previous, signal);
          signal.throwIfAborted();
          if (saved === null) return schedule();
          connected = true;
          conflictRevision = undefined;
          remember(saved, local.digest, localHasContents);
          report(stillCurrent() ? "synced" : "syncing");
          if (!stillCurrent()) schedule();
        }

        if (revision === null) {
          if (action === "enable") await upload(null);
          else report("ready");
          return;
        }
        if (
          chosenCopy &&
          (revision !== job.revision || job.local !== local.state)
        ) {
          conflict(revision);
          return;
        }
        if (action === "keep-local") {
          await upload(revision);
          return;
        }
        if (
          revision === cursor?.revision &&
          !missingCache &&
          action !== "use-cloud"
        ) {
          if (local.digest === cursor.digest) {
            conflictRevision = undefined;
            report("synced");
          } else await upload(revision);
          return;
        }

        const snapshot = await remote.read(revision, signal);
        signal.throwIfAborted();
        if (snapshot === null) return schedule();
        const incoming = parseLedgerSnapshot(snapshot);
        const digest = (await localSnapshot(incoming)).digest;
        signal.throwIfAborted();
        if (!stillCurrent()) return schedule();

        if (local.digest !== digest) {
          const cleanDevice =
            !localHasContents || local.digest === cursor?.digest;
          if (!cleanDevice && action !== "use-cloud") {
            conflict(revision);
            return;
          }
          store.restore(incoming);
        }
        remember(revision, digest, hasSyncContents(incoming));
        conflictRevision = undefined;
        report("synced");
      } catch (problem) {
        const code = (problem as { code?: string } | null)?.code;
        report(
          ["PGRST205", "42P01", "42501"].includes(code || "")
            ? "setup"
            : "waiting",
        );
      } finally {
        window.clearTimeout(deadline);
        request = undefined;
        const next = pending;
        pending = undefined;
        if (next && !closed) void run(next);
      }
    }

    const refresh = () => void run({ action: "refresh" });
    function schedule() {
      window.clearTimeout(timer);
      timer = window.setTimeout(refresh, 500);
    }
    controls.current = (action) =>
      void run({
        action,
        revision: conflictRevision,
        local: store.getSnapshot(),
      });
    const onVisibility = () => {
      if (document.visibilityState === "visible" || connected) refresh();
    };
    const unsubscribe = store.subscribe(() => {
      if (connected) {
        if (!conflictRevision) report("syncing");
        schedule();
      }
    });
    const poll = window.setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, 20_000);
    window.addEventListener("online", refresh);
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", onVisibility);
    report("checking");
    refresh();
    return () => {
      closed = true;
      request?.abort();
      controls.current = null;
      unsubscribe();
      window.clearTimeout(timer);
      window.clearInterval(poll);
      window.removeEventListener("online", refresh);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [client, userId, recovery, storagePrefix, store]);

  function copyGuest() {
    const current = store.getSnapshot();
    if (status.phase !== "ready" || hasLedgerContents(current)) return;
    const guest = readState(localStorage);
    const profile = current.workspace.profile;
    if (profile?.username || profile?.avatar) {
      guest.workspace.profile = {
        ...profile,
        name: guest.workspace.profile?.name ?? profile.name,
      };
    }
    store.restore(guest);
  }
  return (
    <SyncContext.Provider
      value={{
        ...(signedIn ? status : initial),
        refresh: () => controls.current?.("refresh"),
        enable: () => controls.current?.("enable"),
        keepLocal: () => controls.current?.("keep-local"),
        useCloud: () => controls.current?.("use-cloud"),
        copyGuest,
      }}
    >
      {signedIn && status.phase === "checking" && !hasSyncContents(state) ? (
        <LiquidWelcome />
      ) : (
        children
      )}
    </SyncContext.Provider>
  );
}

export async function keepInstalledStorage() {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const storage = navigator.storage;
  if (standalone && storage?.persist && !(await storage.persisted?.()))
    await storage.persist();
}
