import { useState, type FormEvent } from "react";
import { KeyRound, LogIn, LogOut, UserRound } from "lucide-react";
import { accountRedirectUrl, useAuth } from "../auth";
import { useApp } from "../context";
import { profileDisplayName } from "../lib/profile";
import { CloudSyncSettings } from "./CloudSyncSettings";
import { Segmented } from "./ui/segmented";

type AccountMode = "sign-in" | "register" | "reset";

export function AccountSettings() {
  const { state } = useApp();
  const {
    client,
    configured,
    session,
    recovery,
    finishRecovery,
    error: serviceError,
  } = useAuth();
  const [mode, setMode] = useState<AccountMode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const changeMode = (next: AccountMode) => {
    setMode(next);
    setPassword("");
    setMessage("");
    setError("");
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const address = email.trim();
      const redirectTo = accountRedirectUrl();
      if (recovery) {
        const result = await client.auth.updateUser({ password });
        if (result.error) throw result.error;
        finishRecovery();
        setMessage("Password updated.");
      } else if (mode === "reset") {
        const result = await client.auth.resetPasswordForEmail(address, {
          redirectTo,
        });
        if (result.error) throw result.error;
        setMessage(
          "If the account exists, a reset link will arrive by email. Open it in this browser.",
        );
      } else if (mode === "register") {
        const result = await client.auth.signUp({
          email: address,
          password,
          options: { emailRedirectTo: redirectTo },
        });
        if (result.error) throw result.error;
        if (!result.data.session)
          setMessage(
            "Check your email and open the confirmation link in this browser.",
          );
      } else {
        const result = await client.auth.signInWithPassword({
          email: address,
          password,
        });
        if (result.error) throw result.error;
      }
      setPassword("");
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "Account request failed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (!client || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await client.auth.signOut({ scope: "local" });
      if (result.error) throw result.error;
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : "Sign-out failed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="settings-panel settings-account"
      data-scroll-reveal
      data-page-enter="item"
      aria-labelledby="settings-account-title"
    >
      <div className="settings-panel-heading">
        <span className="settings-icon">
          <UserRound size={21} />
        </span>
        <div>
          <h2 id="settings-account-title">Account</h2>
          <p>{session ? "Signed in" : "Guest workspace"}</p>
        </div>
      </div>
      {!client ? (
        <p className="settings-account-note">
          {configured
            ? serviceError
            : "Connect a Supabase project to enable accounts and ledger sync."}
        </p>
      ) : session && !recovery ? (
        <>
          <strong className="account-identity">
            {profileDisplayName(state.workspace.profile) || "Moneywise account"}
          </strong>
          <CloudSyncSettings />
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={() => void signOut()}
          >
            <LogOut size={16} /> Sign out
          </button>
        </>
      ) : (
        <>
          {!recovery && mode !== "reset" && (
            <Segmented<AccountMode>
              label="Account mode"
              value={mode}
              onChange={changeMode}
              options={[
                { value: "sign-in", label: "Sign in" },
                { value: "register", label: "Register" },
              ]}
            />
          )}
          <form className="settings-account-form" onSubmit={submit}>
            {!recovery && (
              <div className="field">
                <label htmlFor="account-email">Email</label>
                <input
                  id="account-email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
            )}
            {(recovery || mode !== "reset") && (
              <div className="field">
                <label htmlFor="account-password">
                  {recovery ? "New password" : "Password"}
                </label>
                <input
                  id="account-password"
                  type="password"
                  autoComplete={
                    recovery || mode === "register"
                      ? "new-password"
                      : "current-password"
                  }
                  minLength={recovery || mode === "register" ? 8 : undefined}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
            )}
            <button type="submit" className="primary" disabled={busy}>
              {recovery || mode === "reset" ? (
                <KeyRound size={16} />
              ) : (
                <LogIn size={16} />
              )}
              {busy
                ? "Please wait…"
                : recovery
                  ? "Update password"
                  : mode === "reset"
                    ? "Send reset link"
                    : mode === "register"
                      ? "Create account"
                      : "Sign in to Moneywise"}
            </button>
          </form>
          {!recovery && mode !== "register" && (
            <button
              type="button"
              className="link-button"
              disabled={busy}
              onClick={() => changeMode(mode === "reset" ? "sign-in" : "reset")}
            >
              {mode === "reset" ? "Back to sign in" : "Forgot password?"}
            </button>
          )}
          {!recovery && (
            <p className="settings-account-note">
              Signing in opens a separate ledger in this browser. Save your
              guest ledger as a backup to bring it into your account.
            </p>
          )}
        </>
      )}
      {(error || (client && serviceError && !session)) && (
        <p className="negative" role="alert">
          {error || serviceError}
        </p>
      )}
      {message && (
        <p className="settings-account-message" role="status">
          {message}
        </p>
      )}
    </section>
  );
}
