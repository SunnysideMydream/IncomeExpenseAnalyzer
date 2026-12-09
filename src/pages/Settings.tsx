import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  ArrowDownToLine,
  Bell,
  Database,
  PencilLine,
  Settings2,
  Trash2,
  Upload,
  Volume2,
} from "lucide-react";
import { EMPTY_FILTERS, useApp } from "../context";
import { AccountSettings } from "../components/AccountSettings";
import { ProfileAvatar } from "../components/ProfileAvatar";
import { NumberField } from "../components/ui/number-field";
import { GlassSwitchThumb } from "../components/ui/liquid-controls";
import { saveBackup } from "../lib/files";
import { Finance } from "../lib/finance";
import { parseBackup, parseInstallmentRecovery } from "../lib/model";
import { profileDisplayName } from "../lib/profile";
import { playSaveSound } from "../lib/sound";
import { useLedgerSync } from "../sync";
import {
  DEFAULT_REMINDER_DAYS,
  isReminderDays,
  MAX_REMINDER_DAYS,
} from "../lib/recurring";

export default function Settings() {
  const sync = useLedgerSync();
  const {
    state,
    model,
    hasWorkbook,
    store,
    open,
    navigate,
    setFilters,
    setMonth,
    setCardMonth,
    setTxMode,
    notify,
  } = useApp();
  const usesWorkbook = state.workspace.mode === "workbook";
  const fileInput = useRef<HTMLInputElement>(null);
  const recoveryInput = useRef<HTMLInputElement>(null);
  const mounted = useRef(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const busy = saving || loading || recovering;
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function save() {
    setSaving(true);
    try {
      if (await saveBackup(state, model)) notify("Backup saved.");
    } catch (error) {
      notify((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function recoverPlans(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setRecovering(true);
    try {
      if (file.size > 10 * 1024 * 1024)
        throw Error("Recovery file is too large (maximum 10 MB).");
      const plans = parseInstallmentRecovery(await file.text());
      if (!mounted.current) return;
      const count = store.missingWorkbookPlans(plans).length;
      if (!count) {
        notify("This file has no missing workbook plans to recover.");
        return;
      }
      const label = count === 1 ? "installment plan" : "installment plans";
      if (
        !window.confirm(
          `Add ${count} missing ${label} from “${file.name}” to the open ledger? Your current entries are kept.`,
        )
      ) return;
      const added = store.recoverWorkbookPlans(plans);
      notify(
        added
          ? `Recovered ${added} installment ${added === 1 ? "plan" : "plans"}.`
          : "The plans are already up to date.",
      );
    } catch (error) {
      notify(`Could not recover plans: ${(error as Error).message}`);
    } finally {
      setRecovering(false);
    }
  }

  async function load(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setLoading(true);
    try {
      if (file.size > 10 * 1024 * 1024)
        throw Error("Backup is too large (10 MB maximum).");
      const restored = parseBackup(await file.text());
      if (!mounted.current) return;
      const destination = sync.connected
        ? "the ledger synced to your signed-in devices"
        : "the open ledger in this browser";
      if (
        !window.confirm(
          `Restore “${file.name}”? This replaces ${destination}. Save a backup first if you need a copy.`,
        )
      )
        return;
      store.restore(restored);
      const month = Finance.localDate().slice(0, 7);
      setMonth(month);
      setCardMonth(month);
      setFilters(EMPTY_FILTERS);
      setTxMode("day");
      navigate("overview");
      notify("Backup restored.");
    } catch (error) {
      notify(`Could not load backup: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="settings-layout">
      <section
        className="settings-panel settings-profile"
        data-page-enter="lead"
        aria-labelledby="settings-profile-title"
      >
        <div className="settings-profile-summary">
          <ProfileAvatar profile={state.workspace.profile} />
          <div className="settings-profile-copy">
            <h2 id="settings-profile-title">Profile</h2>
            <p>
              {profileDisplayName(state.workspace.profile) || "Choose a username and photo"}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="secondary"
          onClick={() => open({ kind: "profile" })}
        >
          <PencilLine size={16} /> Edit profile
        </button>
      </section>
      <section
        className="settings-panel settings-data"
        data-scroll-reveal
        data-page-enter="lead"
        aria-labelledby="settings-data-title"
      >
        <div className="settings-panel-heading">
          <span className="settings-icon">
            <Database size={21} />
          </span>
          <div>
            <h2 id="settings-data-title">Data & backups</h2>
            <p>
              {usesWorkbook && hasWorkbook
                ? "Workbook history + your entries"
                : "Personal ledger"}
            </p>
          </div>
        </div>
        <dl className="settings-counts">
          <div>
            <dt>Transactions</dt>
            <dd>{model.transactions.length.toLocaleString()}</dd>
          </div>
          <div>
            <dt>Cards</dt>
            <dd>{model.cards.length}</dd>
          </div>
          <div>
            <dt>Subscriptions</dt>
            <dd>{model.subscriptions.length}</dd>
          </div>
        </dl>
        <p className="settings-copy">
          Save a portable backup of this ledger or restore an existing Moneywise
          backup.
        </p>
        {usesWorkbook && !hasWorkbook && (
          <p className="settings-copy">
            This workspace references an older workbook. Open the local preview
            with the private snapshot to see those original rows.
          </p>
        )}
        <div className="settings-actions">
          <button
            type="button"
            className="primary"
            id="save-backup-button"
            disabled={busy}
            onClick={() => void save()}
          >
            <ArrowDownToLine size={16} /> {saving ? "Saving…" : "Save data"}
          </button>
          <button
            type="button"
            className="secondary"
            id="load-backup-button"
            disabled={busy}
            onClick={() => fileInput.current?.click()}
          >
            <Upload size={16} /> {loading ? "Loading…" : "Load data"}
          </button>
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={() => recoveryInput.current?.click()}
          >
            {recovering ? "Reading plans…" : "Recover plans"}
          </button>
        </div>
        <input
          ref={recoveryInput}
          id="plan-recovery-file"
          type="file"
          accept=".json,.js,application/json,application/javascript,text/javascript"
          hidden
          onChange={(event) => void recoverPlans(event)}
        />
        <input
          ref={fileInput}
          id="backup-file"
          type="file"
          accept=".js,application/javascript,text/javascript"
          hidden
          onChange={(event) => void load(event)}
        />
      </section>
      <AccountSettings />
      <section
        className="settings-panel settings-preferences"
        data-scroll-reveal
        data-page-enter="item"
        aria-labelledby="settings-preferences-title"
      >
        <div className="settings-panel-heading">
          <span className="settings-icon">
            <Settings2 size={21} />
          </span>
          <div>
            <h2 id="settings-preferences-title">Workspace</h2>
            <p>Appearance, feedback, and reminders</p>
          </div>
        </div>
        <button
          type="button"
          className="secondary"
          onClick={() => open({ kind: "preferences" })}
        >
          Workspace preferences
        </button>
        <SoundSetting />
        <ReminderSetting />
      </section>
      <section
        className="settings-panel settings-reset"
        data-scroll-reveal
        data-page-enter="item"
        aria-labelledby="settings-reset-title"
      >
        <div className="settings-panel-heading">
          <span className="settings-icon">
            <Trash2 size={21} />
          </span>
          <div>
            <h2 id="settings-reset-title">Start fresh</h2>
            <p>
              {sync.connected
                ? "Clear the ledger synced to your signed-in devices."
                : "Clear the open ledger from this browser."}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="secondary danger-button"
          id="clear-data-button"
          onClick={() => open({ kind: "clear" })}
        >
          Clear data
        </button>
      </section>
    </div>
  );
}

function SoundSetting() {
  const { state, store } = useApp();
  const enabled = Boolean(state.workspace.soundEffects);
  const [message, setMessage] = useState("");

  return (
    <div className="settings-sound">
      <div className="settings-sound-copy">
        <Volume2 size={18} aria-hidden="true" />
        <div>
          <h3 id="sound-setting-label">Save sounds</h3>
          <p>Play a short chime after saving a record.</p>
        </div>
      </div>
      <div className="settings-sound-actions">
        <button
          type="button"
          className="secondary"
          onClick={async () =>
            setMessage(
              (await playSaveSound())
                ? ""
                : "Sound is unavailable in this browser.",
            )
          }
        >
          Preview sound
        </button>
        <button
          type="button"
          className="settings-sound-switch"
          role="switch"
          aria-labelledby="sound-setting-label"
          aria-checked={enabled}
          onClick={() => {
            try {
              store.commit({
                workspace: {
                  ...store.getSnapshot().workspace,
                  soundEffects: !enabled,
                },
              });
              setMessage("");
            } catch (error) {
              setMessage((error as Error).message);
            }
          }}
        >
          <GlassSwitchThumb trigger=".settings-sound-switch" checked={enabled} />
        </button>
      </div>
      {message && (
        <p className="settings-sound-message" role="status">
          {message}
        </p>
      )}
    </div>
  );
}

function ReminderSetting() {
  const { state, store, notify } = useApp();
  const saved =
    state.workspace.subscriptionReminderDays ?? DEFAULT_REMINDER_DAYS;
  const [days, setDays] = useState(String(saved));
  const [error, setError] = useState("");
  return (
    <form
      className="settings-reminder"
      onSubmit={(event) => {
        event.preventDefault();
        const value = Number(days);
        if (days === "" || !isReminderDays(value)) {
          setError(`Enter 0 to ${MAX_REMINDER_DAYS} days.`);
          return;
        }
        try {
          store.commit({
            workspace: {
              ...store.getSnapshot().workspace,
              subscriptionReminderDays: value,
            },
          });
          setError("");
          notify("Default reminder saved.");
        } catch (problem) {
          setError((problem as Error).message);
        }
      }}
      noValidate
    >
      <div className="field">
        <label htmlFor="default-reminder-days">
          <Bell size={15} /> Default subscription reminder
        </label>
        <div className="settings-reminder-control">
          <NumberField
            id="default-reminder-days"
            label="default reminder days"
            min={0}
            max={MAX_REMINDER_DAYS}
            value={days}
            onChange={(value) => {
              setDays(value);
              setError("");
            }}
          />
          <span>days before</span>
          <button
            type="submit"
            className="secondary"
            disabled={String(saved) === days}
          >
            Save reminder
          </button>
        </div>
      </div>
      {error && (
        <p className="negative" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
