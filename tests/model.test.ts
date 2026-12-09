import { describe, expect, it } from "vitest";
import workbookFixture from "./fixtures/workbook-sample.cjs";
import {
  backupSource,
  createLedgerStore,
  DEFAULTS,
  emptyWorkbook,
  ledgerSnapshot,
  parseBackup,
  parseInstallmentRecovery,
  parseLedgerSnapshot,
  readState,
  selectLedger,
} from "../src/lib/model";
import { calcPlan, dueDateForMonth, Finance } from "../src/lib/finance";
import { calendarItems, paymentTimeline } from "../src/lib/calendar";
import { glyphForPlan } from "../src/lib/appearance";
import { normalizeSiteHost } from "../src/lib/site-icon";
import type {
  Card,
  LedgerState,
  Plan,
  StorageAdapter,
  Transaction,
  Workbook,
} from "../src/types";
const workbook: Workbook = workbookFixture;
function memory(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
  };
}
const expense = (overrides: Partial<Transaction> = {}): Transaction => ({
  id: "tx-test",
  date: "2026-10-21",
  income: 0,
  expense: 120.5,
  categories: { Food: 120.5 },
  category: "Food",
  note: "Lunch",
  ...overrides,
});
const fresh = (): LedgerState => ({
  ...structuredClone(DEFAULTS),
  workspace: { mode: "fresh" },
});
const card: Card = {
  id: "user-card",
  name: "Cash card",
  kind: "cash",
  last4: "9876",
  color: "#334455",
  color2: "#FF00AA",
  status: "Active",
  dueDay: 31,
};
describe("React data compatibility", () => {
  it("keeps an editable profile in backups without changing ledger data or the workspace name", () => {
    const storage = memory({
      "mw-workspace": JSON.stringify({ mode: "fresh", profile: { name: "My studio" }, soundEffects: true }),
    });
    const store = createLedgerStore(storage, emptyWorkbook(), "fresh");
    store.saveTransaction(expense());
    const transactions = store.getSnapshot().transactions;
    const avatar = "data:image/jpeg;base64,/9j/2Q==";

    store.saveProfile({ username: "  Sunny Ledger  ", avatar });
    const state = store.getSnapshot();
    const profile = { name: "My studio", username: "Sunny Ledger", avatar };
    expect(state.workspace.profile).toEqual(profile);
    expect(state.workspace.soundEffects).toBe(true);
    expect(state.transactions).toBe(transactions);
    expect(parseBackup(backupSource(state)).workspace.profile).toEqual(profile);
    expect(readState(storage).workspace.profile).toEqual(profile);

    expect(() => store.saveProfile({ username: "sample@example.test", avatar })).toThrow(/username/i);
    expect(() => store.saveProfile({ username: "Sunny", avatar: "https://example.test/avatar.jpg" })).toThrow(/profile photo/i);
    expect(store.getSnapshot()).toBe(state);
    store.saveProfile({ username: "Sunny Ledger" });
    expect(readState(storage).workspace.profile).toEqual({ name: "My studio", username: "Sunny Ledger" });
  });

  it("sets the bank account default, preserves old attribution, and restores archived accounts from backup", () => {
    const storage = memory();
    const store = createLedgerStore(storage, emptyWorkbook(), "fresh");
    const before = store.saveTransaction(expense());
    const common = { bank: "KBank", lastDigits: "06789", color: "#246", color2: "#13A85E" };
    const first = store.saveAccount({ ...common, name: "Savings" });
    const second = store.saveAccount({ ...common, name: "Bills", bank: "SCB", lastDigits: "0123" });
    expect(first.color).toBe("#224466");
    expect(store.model().defaultAccount?.id).toBe(first.id);
    expect(store.saveTransaction(expense()).account).toBe(first.id);
    store.setDefaultAccount(second.id);
    expect(store.saveTransaction(expense()).account).toBe(second.id);
    expect(store.saveTransaction(expense({ card: "user-card" })).account).toBeUndefined();
    expect(store.saveTransaction(expense({ account: "" })).account).toBeUndefined();
    expect(store.saveTransaction({ ...before, note: "Still unassigned" }, before.id).account).toBeUndefined();
    const linked = store.saveTransaction(expense({ account: second.id }));
    store.archiveAccount(second.id, true);
    expect(store.model().defaultAccount?.id).toBe(first.id);
    expect(() => store.saveTransaction(expense({ account: second.id }))).toThrow(/active bank account/);
    expect(store.saveTransaction({ ...linked, note: "Edited" }, linked.id).account).toBe(second.id);
    expect(Finance.filter(store.model().transactions, { account: second.id })).toHaveLength(2);
    const restored = parseBackup(backupSource(store.getSnapshot()));
    const ledger = selectLedger(restored, emptyWorkbook());
    expect(ledger.accounts[1]).toMatchObject({ lastDigits: "0123", archived: true });
    expect(ledger.defaultAccount?.id).toBe(first.id);
    expect(ledger.transactions.find((row) => row.id === linked.id)?.account).toBe(second.id);
    store.archiveAccount(second.id, false);
    expect(store.model().activeAccounts).toHaveLength(2);
  });
  it("records a card bill payment outside spending and keeps its original bill date through edits and backups", () => {
    const storage = memory();
    const store = createLedgerStore(storage, emptyWorkbook(), "fresh");
    const credit = { ...card, kind: "credit" as const, dueDay: 15, statementDay: 26 };
    store.saveCard(credit);
    const account = store.saveAccount({
      name: "Bills account",
      bank: "KBank",
      lastDigits: "2234",
      color: "#224466",
      color2: "#13A85E",
    });
    store.saveTransaction(expense({ date: "2025-10-22", card: card.id }));
    const spending = storage.getItem("mw-tx");
    const payment = {
      cardId: credit.id,
      dueDate: "2025-11-15",
      accountId: account.id,
      paidDate: "2025-11-12",
      amount: 155.45,
    };
    const stale = createLedgerStore(storage, emptyWorkbook(), "fresh");
    expect(() => store.saveCardPayment({ ...payment, amount: 155.451 })).toThrow(/two decimal/);
    expect(() => store.saveCardPayment({ ...payment, paidDate: "9999-12-31" })).toThrow(/earlier/);
    expect(() => store.saveCardPayment({ ...payment, dueDate: "2025-11-16" })).toThrow(/no longer scheduled/);
    store.saveCardPayment(payment);
    expect(() => stale.saveCardPayment(payment)).toThrow(/has changed/);
    expect(Finance.totals(store.model().transactions).expense).toBe(120.5);
    expect(storage.getItem("mw-tx")).toBe(spending);
    store.saveCard({ ...credit, dueDay: 16 }, true);

    const ledger = store.model();
    expect(calendarItems(
      "2025-11", "all", ledger.transactions, ledger.activityCards, [], ledger.cardPaymentsByBill,
    )).toEqual([expect.objectContaining({
      date: payment.dueDate,
      title: `${credit.name} paid`,
      payment,
    })]);
    expect(ledger.upcoming("2025-11-12")[0].date).toBe("2025-12-16");
    expect(paymentTimeline(
      "2025-11-12", ledger.cards, [], ledger.cardPaymentsByBill,
    ).cardCount).toBe(0);
    expect(parseLedgerSnapshot(ledgerSnapshot(store.getSnapshot())).workspace.cardPayments).toEqual([payment]);

    store.archiveAccount(account.id, true);
    store.deleteCard(credit.id);
    const edited = { ...payment, amount: 160.05 };
    store.saveCardPayment(edited, payment);
    const restored = parseBackup(backupSource(store.getSnapshot()));
    expect(restored.workspace.cardPayments).toEqual([edited]);
    expect(selectLedger(restored, emptyWorkbook()).activityCards).toEqual([
      expect.objectContaining({ id: credit.id, status: "Removed" }),
    ]);
    expect(() => store.removeCardPayment(payment)).toThrow(/has changed/);
    store.removeCardPayment(edited);
    store.reload();
    expect(store.model().cardPayments).toEqual([]);
    expect(storage.getItem("mw-tx")).toBe(spending);
  });
  it("round-trips an artwork catalog ID and a framed upload for existing cards", () => {
    const storage = memory();
    const store = createLedgerStore(storage, workbook);
    const workbookCard = store.model().cards[0];
    const catalog = { kind: "catalog", id: "kbank-plustinum-jade" } as const;
    const upload = {
      kind: "upload",
      photo: "data:image/jpeg;base64,/9j/2Q==",
      frame: { x: 0.27, y: 0.73, zoom: 1.35 },
    } as const;
    store.saveCard({ ...workbookCard, artwork: catalog }, true);
    store.saveCard({ ...card, artwork: upload });
    store.reload();
    const restored = parseBackup(backupSource(store.getSnapshot()));
    expect(restored.cardOverrides[workbookCard.id].artwork).toEqual(catalog);
    expect(restored.localCards[0]).toMatchObject({
      id: card.id,
      dueDay: 31,
      artwork: upload,
    });
    expect(
      store.model().cards.find((item) => item.id === card.id)?.artwork,
    ).toEqual(upload);
    const backupWithBadArt = backupSource({
      ...restored,
      localCards: [
        {
          ...card,
          artwork: { ...upload, photo: "data:image/svg+xml;base64,AA==" },
        },
      ],
    });
    expect(() => parseBackup(backupWithBadArt)).toThrow(/card artwork/);
    expect(() =>
      store.saveCard(
        {
          ...card,
          artwork: { ...upload, frame: { ...upload.frame, zoom: 4 } },
        },
        true,
      ),
    ).toThrow(/card artwork/);
    store.saveCard(card, true);
    expect(
      parseBackup(backupSource(store.getSnapshot())).localCards[0].artwork,
    ).toBeUndefined();
  });
  it("recovers fully saved workbook cards without their source and preserves ledger links", () => {
    const local = createLedgerStore(memory(), workbook);
    const original = local.model().cards[0];
    local.saveCard(
      { ...original, name: "Saved workbook card", kind: "cash", network: "visa" },
      true,
    );
    local.saveCard(card);
    local.saveTransaction(expense({ card: original.id }));
    const olderBackup = parseBackup(backupSource(local.getSnapshot()));
    olderBackup.cardOverrides["base-1"] = { name: "Partial edit" };

    const storage = memory();
    const hosted = createLedgerStore(storage, emptyWorkbook(), "fresh");
    hosted.restore(olderBackup);
    const before = [...storage.values];
    const ledger = hosted.model();
    expect(ledger.cards.map(({ id }) => id)).toEqual([original.id, card.id]);
    expect(ledger.cards[0]).toMatchObject({
      name: "Saved workbook card",
      last4: original.last4,
      kind: "cash",
      network: "visa",
    });
    expect(ledger.transactions[0].card).toBe(original.id);
    expect([...storage.values]).toEqual(before);
    expect(selectLedger(olderBackup, workbook).cards).toHaveLength(workbook.cardCycles.length + 1);
    expect(selectLedger({
      ...olderBackup,
      workspace: { ...olderBackup.workspace, mode: "fresh" },
    }, emptyWorkbook()).cards.map(({ id }) => id)).toEqual([card.id]);

    hosted.saveCard({ ...ledger.cards[0], name: "Updated card" }, true);
    expect(hosted.model().cards[0].name).toBe("Updated card");
    hosted.deleteCard(original.id);
    hosted.reload();
    expect(hosted.model().cards.map(({ id }) => id)).toEqual([card.id]);
    expect(hosted.model().activityCards).toContainEqual(expect.objectContaining({
      id: original.id, name: "Updated card", status: "Removed",
    }));
  });

  it("makes explicitly saved backups portable for visible workbook cards without exporting source transactions", () => {
    const store = createLedgerStore(memory(), workbook);
    const visible = store.model().cards;
    const restored = parseBackup(backupSource(store.getSnapshot(), store.model()));
    const hosted = selectLedger(restored, emptyWorkbook());
    expect(hosted.cards.map(({ id }) => id)).toEqual(visible.map(({ id }) => id));
    expect(hosted.cards).toEqual(visible);
    expect(hosted.transactions).toEqual([]);
    expect(selectLedger(restored, workbook).cards).toEqual(visible);
    expect(store.getSnapshot().cardOverrides).toEqual({});
  });

  it("recovers edited workbook plans from existing backups and makes new backups portable", () => {
    const local = createLedgerStore(memory(), workbook);
    const plan = local.model().plans[0];
    local.savePlan({ ...plan, name: "Edited workbook plan", startMonth: "2026-09", paidMonths: 1 }, true);
    local.commit({ planOverrides: { ...local.getSnapshot().planOverrides, "base-99": { name: "Incomplete" } } });
    const legacy = backupSource(local.getSnapshot());
    const recovered = selectLedger(parseBackup(legacy), emptyWorkbook());
    expect(recovered.plans).toHaveLength(1);
    expect(recovered.plans[0]).toMatchObject({ id: plan.id, name: "Edited workbook plan", paidMonths: 1 });
    expect(parseInstallmentRecovery(legacy)).toEqual(recovered.plans);

    const unedited = createLedgerStore(memory(), workbook);
    const portable = parseBackup(backupSource(unedited.getSnapshot(), unedited.model()));
    expect(selectLedger(portable, emptyWorkbook()).plans).toEqual(unedited.model().plans);
    expect(selectLedger(portable, emptyWorkbook()).transactions).toEqual([]);
    expect(unedited.getSnapshot().planOverrides).toEqual({});
  });

  it("adds missing plans while preserving newer plans, partial edits, removed plans and other storage", () => {
    const original = selectLedger(structuredClone(DEFAULTS), workbook).plans[0];
    const plan = { ...original, startMonth: "2026-09" };
    const newer = { ...plan, id: "base-0", name: "Current plan", paidMonths: 2 };
    const storage = memory({
      "mw-tx": JSON.stringify([expense()]),
      "mw-cards": JSON.stringify([card]),
      "mw-plans": JSON.stringify([newer]),
      "mw-plan-overrides": JSON.stringify({ "base-1": { name: "Latest saved edit" } }),
      "mw-workspace": JSON.stringify({ mode: "fresh", removedPlans: ["base-2"] }),
    });
    const store = createLedgerStore(storage, emptyWorkbook(), "fresh");
    const source = JSON.stringify({
      format: "moneywise-installment-recovery",
      version: 1,
      plans: [plan, { ...plan, id: "base-1" }, { ...plan, id: "base-2" }],
    });
    expect(() => parseBackup(source)).toThrow(/backup format/);
    const candidates = parseInstallmentRecovery(source);
    expect(store.missingWorkbookPlans(candidates).map(({ id }) => id)).toEqual(["base-1"]);
    const saved = new Map(storage.values);
    expect(store.recoverWorkbookPlans(candidates)).toBe(1);
    expect(store.getSnapshot().localPlans[0]).toEqual(newer);
    const added = store.model().plans.find(({ id }) => id === "base-1")!;
    expect(added.name).toBe("Latest saved edit");
    expect(store.recoverWorkbookPlans(candidates)).toBe(0);
    for (const [key, value] of saved) if (key !== "mw-plans") expect(storage.getItem(key)).toBe(value);
    store.savePlan({ ...added, name: "Recovered plan edited" }, true);
    store.reload();
    expect(store.model().plans.find(({ id }) => id === added.id)?.name).toBe("Recovered plan edited");
  });

  it("removes a local card and category while keeping historical labels and values", () => {
    const row = expense({ card: card.id });
    const storage = memory({
      "mw-tx": JSON.stringify([row]),
      "mw-cards": JSON.stringify([card]),
    });
    const store = createLedgerStore(storage, workbook, "fresh");
    store.deleteCard(card.id);
    store.deleteCategory("Food");
    store.reload();
    expect(store.model().cards).toEqual([]);
    expect(store.model().categories).toEqual([]);
    expect(store.model().allCategories).toEqual(["Food"]);
    expect(store.model().upcoming("2026-10-21")).toEqual([]);
    expect(store.getSnapshot().transactions).toEqual([row]);
    expect(Finance.csv([row], store.model().activityCards)).toContain(
      card.name,
    );
    expect(
      parseBackup(backupSource(store.getSnapshot())).workspace
        .removedCards?.[0],
    ).toEqual({
      id: card.id,
      name: card.name,
      color: card.color,
      kind: "cash",
    });
    store.saveCategory("Food", { type: "Expense", color: "#8844CC" });
    expect(store.model().categories).toEqual(["Food"]);
  });
  it("keeps removed workbook plans and cards hidden through backup restore", () => {
    const store = createLedgerStore(memory(), workbook);
    const plan = store.model().plans[0];
    const baseCard = store.model().cards[0];
    const spending = Finance.totals(store.model().transactions).expense;
    store.togglePin(plan.id);
    store.deletePlan(plan.id);
    store.deleteCard(baseCard.id);
    store.restore(parseBackup(backupSource(store.getSnapshot())));
    expect(store.model().plans.some(({ id }) => id === plan.id)).toBe(false);
    expect(store.getSnapshot().workspace.pinnedPlans).toEqual([]);
    expect(store.model().cards.some(({ id }) => id === baseCard.id)).toBe(
      false,
    );
    expect(Finance.totals(store.model().transactions).expense).toBe(spending);
    expect(() => store.savePlan(plan, true)).toThrow();
  });
  it("preserves card networks and plan artwork through progress and backup restore", () => {
    const storage = memory({ "mw-workspace": '{"mode":"fresh"}' });
    const store = createLedgerStore(storage, workbook);
    const artwork = {
      emoji: "📷",
      coverPhoto: "data:image/jpeg;base64,/9j/2Q==",
      coverFrame: { zoom: 1.8, x: 0.2, y: 0.8 },
      siteIcon: {
        host: "youtube.com",
        image: "data:image/png;base64,iVBORw0KGgoAAA==",
      },
    };
    const plan: Plan = {
      id: "plan-camera",
      name: "Camera",
      amount: 6000,
      months: 6,
      rate: 0,
      monthly: 1000,
      total: 6000,
      status: "Ongoing",
      startMonth: "2026-11",
      card: card.id,
      ...artwork,
    };
    store.saveCard({ ...card, network: "unionpay" });
    store.savePlan(plan);
    store.markPlanPaid(plan.id);
    const sub = store.saveSubscription({
      name: "Video",
      amount: 129,
      startDate: "2026-11-10",
      cadence: "monthly",
      status: "active",
      siteIcon: artwork.siteIcon,
    });
    const restored = parseBackup(backupSource(store.getSnapshot()));
    expect(restored.localCards[0].network).toBe("unionpay");
    expect(restored.localPlans[0]).toMatchObject({
      ...artwork,
      paidMonths: 1,
      monthly: 1000,
    });
    expect(glyphForPlan(restored.localPlans[0])).toBe("camera");
    expect(
      restored.subscriptions.find((item) => item.id === sub.id)?.siteIcon,
    ).toEqual(artwork.siteIcon);
    expect(() =>
      store.savePlan({ ...plan, coverFrame: { zoom: 4, x: 0, y: 0 } }),
    ).toThrow(/framing/);
    expect(restored.transactions).toEqual([]);
    expect(() =>
      store.savePlan({
        ...plan,
        coverPhoto: "https://example.test/remote.jpg",
      }),
    ).toThrow(/supported cover photo/);
    expect(() =>
      parseBackup(
        backupSource({
          ...restored,
          localPlans: [
            { ...plan, coverPhoto: "data:image/svg+xml;base64,AA==" },
          ],
        }),
      ),
    ).toThrow(/cover photo/);
  });
  it("uses only public hostnames for site-icon lookups and refuses remote backup images", () => {
    expect(
      normalizeSiteHost("  https://YouTube.com/watch?v=keep-local#t  "),
    ).toBe("youtube.com");
    expect(normalizeSiteHost("youtube.com")).toBe("youtube.com");
    for (const url of [
      "file:///D:/private",
      "localhost:8766",
      "127.0.0.1",
      "[::1]",
      "demo.internal",
      "https://user:token@youtube.com",
    ])
      expect(normalizeSiteHost(url)).toBeUndefined();
    const store = createLedgerStore(memory(), workbook);
    expect(() =>
      store.saveSubscription({
        name: "Streaming",
        amount: 129,
        startDate: "2026-11-10",
        cadence: "monthly",
        status: "active",
        siteIcon: {
          host: "youtube.com",
          image: "https://example.org/icon.png",
        },
      }),
    ).toThrow(/website icon/);
  });
  it("warns if even rollback is blocked, retaining the in-memory ledger for backup", () => {
    const storage = memory({ "mw-tx": JSON.stringify([expense()]) });
    const store = createLedgerStore(
      {
        ...storage,
        setItem: () => {
          throw Error("Denied");
        },
      },
      workbook,
    );
    expect(() => store.commit({ transactions: [] })).toThrow(
      /Save data before reloading/,
    );
    expect(store.getSnapshot().transactions).toHaveLength(1);
  });
  it("rejects malformed backup cards and plans before persisting them", () => {
    expect(() =>
      parseBackup(
        backupSource({
          ...fresh(),
          localCards: [{ ...card, name: {} as string }],
        }),
      ),
    ).toThrow(/card/);
    expect(() =>
      parseBackup(
        backupSource({
          ...fresh(),
          localPlans: [
            {
              id: "plan-invalid",
              name: "Bad plan",
              months: 0,
              amount: 10,
              rate: 0,
              status: "Ongoing",
              monthly: 0,
              total: 0,
            },
          ],
        }),
      ),
    ).toThrow(/term/);
    expect(() =>
      parseBackup(backupSource({ ...fresh(), localCards: [card, card] })),
    ).toThrow(/Duplicate/);
  });
  it("reads existing keys without writing or changing raw saved bytes", () => {
    const storage = memory({
        "mw-tx": JSON.stringify([expense()]),
        "mw-workspace": '{"mode":"fresh","profile":{"name":"Mine"}}',
        unrelated: "keep",
      }),
      before = [...storage.values];
    const store = createLedgerStore(storage, workbook);
    expect(store.model().transactions).toHaveLength(1);
    expect([...storage.values]).toEqual(before);
    expect(store.getSnapshot().workspace.profile?.name).toBe("Mine");
  });
  it("retains all workbook records, stable IDs and original monthly totals", () => {
    const model = selectLedger(structuredClone(DEFAULTS), workbook);
    expect(model.transactions).toHaveLength(workbook.records.length);
    expect(model.cards).toHaveLength(workbook.cardCycles.length);
    expect(model.plans).toHaveLength(workbook.installments.length);
    for (const month of Finance.months(model.transactions)) {
      expect(
        Finance.totals(
          model.transactions.filter((row) => row.date.startsWith(month)),
        ),
      ).toEqual(
        Finance.totals(
          Finance.records(workbook.records).filter((row) =>
            row.date.startsWith(month),
          ),
        ),
      );
    }
  });
  it("keeps a fresh ledger fresh with workbook records excluded", () => {
    const storage = memory({ "mw-workspace": '{"mode":"fresh"}' });
    expect(
      createLedgerStore(storage, workbook).model().transactions,
    ).toHaveLength(0);
    expect(createLedgerStore(storage, workbook).model().cards).toHaveLength(0);
  });
  it("saves, edits, duplicates, deletes, and undoes legacy local IDs", () => {
    const storage = memory({
        "mw-workspace": '{"mode":"fresh"}',
        "mw-tx": JSON.stringify([{ ...expense(), id: undefined }]),
      }),
      store = createLedgerStore(storage, workbook);
    store.saveTransaction(
      expense({ expense: 150, categories: { Food: 150 } }),
      "legacy-0",
    );
    expect(store.model().transactions[0].id).toBe("legacy-0");
    store.saveTransaction(expense(), "legacy-0", true);
    expect(new Set(store.model().transactions.map((row) => row.id)).size).toBe(
      2,
    );
    store.deleteTransaction("legacy-0");
    expect(store.model().transactions).toHaveLength(1);
    store.undoDelete();
    expect(store.model().transactions).toHaveLength(2);
  });
  it("preserves all allocations and mixed amounts on imported edits", () => {
    const store = createLedgerStore(memory(), workbook),
      row = store
        .model()
        .transactions.find((row) => row.income && row.expense)!;
    store.saveTransaction({ ...row, note: "Edited" }, row.id);
    expect(
      store.model().transactions.find((item) => item.id === row.id)?.categories,
    ).toEqual(row.categories);
    expect(workbook.records[0].note).toBeUndefined();
    store.deleteTransaction(row.id);
    expect(
      store.model().transactions.find((item) => item.id === row.id),
    ).toBeUndefined();
    store.undoDelete();
    expect(
      store.model().transactions.find((item) => item.id === row.id)?.note,
    ).toBe("Edited");
  });
  it("renames categories throughout history without changing amounts", () => {
    const storage = memory({
        "mw-workspace": '{"mode":"fresh"}',
        "mw-tx": JSON.stringify([expense()]),
      }),
      store = createLedgerStore(storage, workbook);
    store.saveCategory("Meals", { type: "Expense", color: "#abc" }, "Food");
    expect(store.model().transactions[0].categories).toEqual({ Meals: 120.5 });
    expect(store.model().meta("Meals").color).toBe("#AABBCC");
    expect(() =>
      store.saveCategory("meals", { type: "Expense", color: "#fff" }),
    ).toThrow(/already exists/);
  });
  it("restores v2 backup with every existing key, gradients, preferences and pins", () => {
    const state = {
      ...fresh(),
      transactions: [expense()],
      localCards: [card],
      budgets: { "2026-10": 5000 },
      workspace: {
        mode: "fresh" as const,
        profile: { name: "My money" },
        density: "compact" as const,
        motion: "reduced" as const,
        soundEffects: true,
        pinnedPlans: ["plan-a"],
      },
    };
    expect(parseBackup(backupSource(state))).toEqual(state);
  });
  it("accepts original v1 data-only backups and missing newer optional keys", () => {
    const text = backupSource(fresh()),
      payload = JSON.parse(
        JSON.parse(
          text
            .split("\n")[1]
            .slice("window.MONEYWISE_BACKUP_JSON = ".length, -1),
        ),
      );
    payload.version = 1;
    delete payload.data["mw-workspace"];
    delete payload.data["mw-budgets"];
    delete payload.data["mw-category-aliases"];
    delete payload.data["mw-tx-overrides"];
    const legacy = `/* Moneywise backup v1. Import through Moneywise; do not execute. */\nwindow.MONEYWISE_BACKUP_JSON = ${JSON.stringify(JSON.stringify(payload))};\n`;
    expect(parseBackup(legacy).workspace.mode).toBe("workbook");
  });
  it("rejects executable wrappers, invalid values and duplicate IDs without execution", () => {
    expect(() => parseBackup('window.alert("bad")')).toThrow();
    expect(() =>
      parseBackup(
        backupSource({ ...fresh(), transactions: [expense(), expense()] }),
      ),
    ).toThrow(/duplicated/);
    expect(() =>
      parseBackup(
        backupSource({ ...fresh(), transactions: [expense({ expense: -1 })] }),
      ),
    ).toThrow();
  });
  it("rolls back storage and in-memory state if a write fails", () => {
    const storage = memory({ "mw-tx": JSON.stringify([expense()]) }),
      before = [...storage.values];
    let fail = true;
    const adapter: StorageAdapter = {
      ...storage,
      setItem: (key, value) => {
        if (key === "mw-tx-overrides" && fail) {
          fail = false;
          throw Error("Quota");
        }
        storage.setItem(key, value);
      },
    };
    const store = createLedgerStore(adapter, workbook);
    expect(() => store.commit({ transactions: [], txOverrides: {} })).toThrow(
      /retained/,
    );
    expect([...storage.values]).toEqual(before);
    expect(store.getSnapshot().transactions).toHaveLength(1);
  });
  it("requires CLEAR, resets all finance keys, and retains theme and unrelated data", () => {
    const storage = memory({
        "mw-tx": JSON.stringify([expense()]),
        "mw-theme": '"dark"',
        unrelated: "keep",
      }),
      store = createLedgerStore(storage, workbook);
    expect(() => store.clear("no")).toThrow(/CLEAR/);
    store.clear("CLEAR");
    expect(store.model().transactions).toHaveLength(0);
    expect(store.model().cards).toHaveLength(0);
    expect(store.getSnapshot().theme).toBe("dark");
    expect(storage.getItem("unrelated")).toBe("keep");
    expect(readState(storage).workspace.mode).toBe("fresh");
  });
  it("keeps flat installment math, paid progress, and spending independent", () => {
    const store = createLedgerStore(
      memory({
        "mw-workspace": '{"mode":"fresh"}',
        "mw-tx": JSON.stringify([expense()]),
      }),
      emptyWorkbook(),
    );
    store.savePlan({
      id: "plan-test",
      name: "Laptop",
      amount: 6000,
      months: 3,
      rate: 0.59,
      status: "Ongoing",
      monthly: 0,
      total: 0,
      startMonth: "2026-10",
      paidMonths: 0,
    });
    expect(store.model().plans[0].monthly.toFixed(2)).toBe("2035.40");
    for (let i = 0; i < 3; i++) store.markPlanPaid("plan-test");
    expect(store.model().plans[0].status).toBe("Completed");
    expect(Finance.totals(store.model().transactions).expense).toBe(120.5);
    expect(calcPlan(3600, 36, 0.59).monthly.toFixed(2)).toBe("121.24");
  });
  it("keeps both card colors, cash type, and due-day clamping", () => {
    const store = createLedgerStore(
      memory({ "mw-workspace": '{"mode":"fresh"}' }),
      workbook,
    );
    store.saveCard(card);
    expect(store.model().cards[0].color2).toBe("#FF00AA");
    expect(dueDateForMonth(store.model().cards[0], "2027-02")).toBe(
      "2027-02-28",
    );
  });
  it("filters and exports whole records with CSV formula protection", () => {
    const row = expense({ note: "=unsafe" });
    expect(
      Finance.filter([row], { query: "Food", month: "2026-10" }),
    ).toHaveLength(1);
    expect(Finance.csv([row])).toContain("'=unsafe");
    expect(
      Finance.totals([
        expense({ expense: 0.1, categories: { Food: 0.1 } }),
        expense({ id: "tx-two", expense: 0.2, categories: { Food: 0.2 } }),
      ]).expense,
    ).toBe(0.3);
  });
});
