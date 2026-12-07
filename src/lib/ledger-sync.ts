import type { SupabaseClient } from "@supabase/supabase-js";
import type { LedgerState } from "../types";
import { KEYS, ledgerSnapshot } from "./model";

export function hasLedgerContents(state: LedgerState) {
  const { workspace } = state;
  return (
    workspace.mode === "workbook" ||
    Boolean(
      workspace.startedAt ||
      workspace.bankAccounts?.length ||
      workspace.removedCards?.length ||
      workspace.removedPlans?.length ||
      workspace.removedCategories?.length,
    ) ||
    (Object.keys(KEYS) as (keyof typeof KEYS)[]).some(
      (key) =>
        key !== "theme" &&
        key !== "workspace" &&
        Object.keys(state[key]).length > 0,
    )
  );
}

export async function snapshotDigest(snapshot: string) {
  const bytes = new TextEncoder().encode(snapshot);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

export async function localSnapshot(state: LedgerState) {
  const snapshot = ledgerSnapshot(state);
  return { state, snapshot, digest: await snapshotDigest(snapshot) };
}

export function createRemoteLedger(client: SupabaseClient, userId: string) {
  const table = () => client.from("moneywise_ledgers");
  return {
    async revision(signal: AbortSignal): Promise<string | null> {
      const { data, error } = await table()
        .select("revision")
        .eq("user_id", userId)
        .abortSignal(signal)
        .maybeSingle();
      if (error) throw error;
      return data?.revision ?? null;
    },
    async read(revision: string, signal: AbortSignal): Promise<string | null> {
      const { data, error } = await table()
        .select("snapshot")
        .eq("user_id", userId)
        .eq("revision", revision)
        .abortSignal(signal)
        .maybeSingle();
      if (error) throw error;
      return data?.snapshot ?? null;
    },
    async write(
      snapshot: string,
      previous: string | null,
      signal: AbortSignal,
    ): Promise<string | null> {
      const revision = crypto.randomUUID();
      const changes = { revision, snapshot };
      const query =
        previous === null
          ? table().insert({ user_id: userId, ...changes })
          : table()
              .update(changes)
              .eq("user_id", userId)
              .eq("revision", previous);
      const { data, error } = await query
        .select("revision")
        .abortSignal(signal)
        .maybeSingle();
      if (previous === null && error?.code === "23505") return null;
      if (error) throw error;
      // An empty result means another device changed the row during the write.
      return data?.revision ?? null;
    },
  };
}
