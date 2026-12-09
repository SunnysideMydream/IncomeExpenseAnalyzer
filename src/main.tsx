import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { AppProvider } from "./context";
import { AuthProvider, useAuth } from "./auth";
import { keepInstalledStorage, LedgerSyncProvider } from "./sync";
import { LiquidWelcome } from "./components/shadcnspace/TextEffects";
import type { Workbook } from "./types";
import "lenis/dist/lenis.css";
import "../space.css";
import "./styles.css";
import "./studio.css";
import "./workbench.css";
import "./controls.css";
import "./settings.css";
import "./liquid-controls.css";

// Read-only initialization: migration never rewrites a user's saved ledger.
try {
  document.body.classList.toggle(
    "dark",
    JSON.parse(localStorage.getItem("mw-theme") || '"light"') === "dark",
  );
} catch {
  /* Leave unreadable storage unchanged. */
}
function Bootstrap() {
  const { ready, storagePrefix } = useAuth();
  const [workbook, setWorkbook] = useState<Workbook | null | undefined>(
    import.meta.env.DEV ? undefined : null,
  );
  useEffect(() => {
    void keepInstalledStorage().catch(() => {});
  }, []);
  useEffect(() => {
    // The original workbook is an optional private file in the local preview.
    if (!import.meta.env.DEV) return;
    const controller = new AbortController();
    fetch(`${import.meta.env.BASE_URL}data.json`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: Workbook | null) => {
        if (controller.signal.aborted) return;
        const valid =
          data &&
          [
            data.records,
            data.categories,
            data.months,
            data.installments,
            data.cardCycles,
            data.cardPayments,
          ].every(Array.isArray);
        setWorkbook(valid ? data : null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setWorkbook(null);
      });
    return () => controller.abort();
  }, []);
  return ready && workbook !== undefined ? (
    <AppProvider
      key={storagePrefix}
      workbook={workbook}
      storagePrefix={storagePrefix}
    >
      <LedgerSyncProvider>
        <App />
      </LedgerSyncProvider>
    </AppProvider>
  ) : (
    <LiquidWelcome />
  );
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <Bootstrap />
    </AuthProvider>
  </StrictMode>,
);
