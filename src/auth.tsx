import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL?.trim() || "";
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || "";
const configured = Boolean(url && key);
let clientPromise: Promise<SupabaseClient> | undefined;

function getClient() {
  return (clientPromise ??= import("@supabase/supabase-js").then(
    ({ createClient }) =>
      createClient(url, key, { auth: { flowType: "pkce" } }),
  ));
}

export function accountRedirectUrl() {
  return new URL(".", window.location.href).href;
}

interface AuthState {
  client: SupabaseClient | null;
  configured: boolean;
  ready: boolean;
  session: Session | null;
  storagePrefix: string;
  recovery: boolean;
  finishRecovery: () => void;
  error: string;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [client, setClient] = useState<SupabaseClient | null>(null);
  const [ready, setReady] = useState(!configured);
  const [session, setSession] = useState<Session | null>(null);
  const [recovery, setRecovery] = useState(false);
  const [error, setError] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return configured && params.has("error_code")
      ? "This account link is unavailable. Request a new link from Settings."
      : "";
  });
  useEffect(() => {
    if (!configured) return;
    let mounted = true;
    let unsubscribe: (() => void) | undefined;
    void getClient()
      .then((authClient) => {
        if (!mounted) return;
        setClient(authClient);
        const { data } = authClient.auth.onAuthStateChange(
          (event, nextSession) => {
            if (!mounted) return;
            setSession(nextSession);
            setReady(true);
            if (event === "PASSWORD_RECOVERY") {
              setRecovery(true);
              window.location.hash = "#/settings";
            }
            if (event === "SIGNED_OUT") setRecovery(false);
          },
        );
        unsubscribe = () => data.subscription.unsubscribe();
      })
      .catch(() => {
        if (!mounted) return;
        setError("The account service could not start. Refresh to try again.");
        setReady(true);
      });
    return () => {
      mounted = false;
      unsubscribe?.();
    };
  }, []);
  const storagePrefix = session
    ? `mw-account:${new URL(url).host}:${session.user.id}:`
    : "";
  return (
    <AuthContext.Provider
      value={{
        client,
        configured,
        ready,
        session,
        storagePrefix,
        recovery,
        finishRecovery: () => setRecovery(false),
        error,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw Error("Moneywise account provider missing.");
  return auth;
}
