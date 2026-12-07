import { useState } from "react";
import { Cloud } from "lucide-react";
import { useApp } from "../context";
import { hasLedgerContents } from "../lib/ledger-sync";
import { useLedgerSync } from "../sync";

const descriptions = {
  checking: "Checking your cloud ledger…",
  ready:
    "Enable sync to store this ledger in your Supabase project and open it on your other devices.",
  syncing: "Syncing your ledger…",
  synced:
    "Synced. Sign in with the same Moneywise account on your iPhone and desktop.",
  conflict:
    "This device and the cloud have different copies. Use Save data above if you want to keep a backup, then choose the copy to use.",
  waiting: "Sync paused. Your ledger is saved on this device.",
  setup: "Apply the Moneywise database migration in Supabase to enable sync.",
};

export function CloudSyncSettings() {
  const sync = useLedgerSync();
  const { state } = useApp();
  const [error, setError] = useState("");
  return (
    <section className="settings-sync" aria-labelledby="settings-sync-title">
      <h3 id="settings-sync-title">
        <Cloud size={17} aria-hidden="true" /> Sync across devices
      </h3>
      <p role="status" className="settings-account-note">
        {error || descriptions[sync.phase]}
      </p>
      <div className="settings-actions">
        {sync.phase === "ready" && (
          <>
            {!hasLedgerContents(state) && (
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  try {
                    sync.copyGuest();
                    setError("");
                  } catch (problem) {
                    setError((problem as Error).message);
                  }
                }}
              >
                Copy guest ledger
              </button>
            )}
            <button type="button" className="primary" onClick={sync.enable}>
              Enable sync
            </button>
          </>
        )}
        {sync.phase === "conflict" && (
          <>
            <button
              type="button"
              className="secondary"
              onClick={() => {
                if (
                  window.confirm(
                    "Replace this device’s ledger with the cloud copy?",
                  )
                )
                  sync.useCloud();
              }}
            >
              Use cloud copy
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => {
                if (
                  window.confirm(
                    "Replace the synced cloud ledger with this device’s copy?",
                  )
                )
                  sync.keepLocal();
              }}
            >
              Use this device’s copy
            </button>
          </>
        )}
        {(sync.phase === "synced" ||
          sync.phase === "waiting" ||
          sync.phase === "setup") && (
          <button type="button" className="secondary" onClick={sync.refresh}>
            Sync now
          </button>
        )}
      </div>
    </section>
  );
}
