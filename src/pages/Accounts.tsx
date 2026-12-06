import {
  Archive,
  ArrowRight,
  FileUp,
  Landmark,
  Pencil,
  Plus,
  Star,
} from "lucide-react";
import { EMPTY_FILTERS, useApp } from "../context";
import { AccountBook } from "../components/AccountBook";
import { MonthPicker } from "../components/common";
import { baht2, Finance, monthText, signedMoney } from "../lib/finance";
import type { BankAccount, Transaction } from "../types";

export default function Accounts() {
  const { model, open, month, setMonth } = useApp();
  const activity = new Map<string, Transaction[]>();
  for (const row of model.transactions) {
    if (!row.account || !row.date.startsWith(month)) continue;
    const rows = activity.get(row.account);
    if (rows) rows.push(row);
    else activity.set(row.account, [row]);
  }
  const active = model.activeAccounts
    .slice()
    .sort(
      (a, b) =>
        Number(b.id === model.defaultAccount?.id) -
        Number(a.id === model.defaultAccount?.id),
    );
  const archived = model.accounts.filter((account) => account.archived);
  return (
    <>
      <div className="toolbar" data-page-enter="controls">
        <div>
          <h2>Your bank accounts</h2>
          <p className="period">Recorded activity · {monthText(month)}</p>
        </div>
        <div className="accounts-toolbar-actions">
          <MonthPicker
            value={month}
            onChange={setMonth}
            label="Accounts month"
          />
          <button className="primary" onClick={() => open({ kind: "account" })}>
            <Plus size={16} /> Add account
          </button>
        </div>
      </div>
      {active.length ? (
        <section
          className="accounts-section"
          aria-labelledby="active-account-title"
          data-page-enter="lead"
        >
          <h3 id="active-account-title">Active accounts</h3>
          <p className="ledger-hint">
            New transactions use your default account. You can change the
            payment method on each entry.
          </p>
          <div className="accounts-grid">
            {active.map((account) => (
              <AccountTile
                key={account.id}
                account={account}
                rows={activity.get(account.id) || []}
              />
            ))}
          </div>
        </section>
      ) : (
        <div className="space-empty-state" data-page-enter="item">
          <Landmark size={26} aria-hidden="true" />
          <h3>Add your first bank account</h3>
          <p>
            Choose an account to track deposits and spending and import its
            statements.
          </p>
        </div>
      )}
      {archived.length > 0 && (
        <section
          className="accounts-section"
          data-page-enter="lead"
          aria-labelledby="archived-account-title"
        >
          <h3 id="archived-account-title">Archived accounts</h3>
          <div className="accounts-grid">
            {archived.map((account) => (
              <AccountTile
                key={account.id}
                account={account}
                rows={activity.get(account.id) || []}
              />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function AccountTile({
  account,
  rows,
}: {
  account: BankAccount;
  rows: Transaction[];
}) {
  const { model, month, open, openMonth, setFilters, store, notify } = useApp();
  const primary = account.id === model.defaultAccount?.id;
  const { income, expense, net } = Finance.totals(rows);
  function change(run: () => void, message: string) {
    try {
      run();
      notify(message);
    } catch (error) {
      notify((error as Error).message);
    }
  }
  return (
    <article
      className="card account-tile"
      aria-label={account.name}
      data-page-enter="item"
    >
      <AccountBook account={account} primary={primary} />
      <dl className="account-tile-metrics">
        <div>
          <dt>Money in</dt>
          <dd className="positive">{baht2(income)}</dd>
        </div>
        <div>
          <dt>Money out</dt>
          <dd className="negative">{baht2(expense)}</dd>
        </div>
        <div>
          <dt>Net activity</dt>
          <dd>{signedMoney(net)}</dd>
        </div>
      </dl>
      <div className="account-tile-actions">
        <button
          className="secondary"
          onClick={() => {
            openMonth(month);
            setFilters({ ...EMPTY_FILTERS, account: account.id });
          }}
        >
          Activity <ArrowRight size={14} />
        </button>
        {!account.archived && (
          <>
            <button
              className="secondary"
              onClick={() => open({ kind: "transaction", account: account.id })}
            >
              <Plus size={14} /> Add transaction
            </button>
            <button
              className="secondary"
              onClick={() =>
                open({
                  kind: "statementImport",
                  target: { kind: "bank", id: account.id },
                })
              }
            >
              <FileUp size={14} /> Import statement
            </button>
            {!primary && (
              <button
                className="secondary"
                onClick={() =>
                  change(
                    () => store.setDefaultAccount(account.id),
                    "Default account updated.",
                  )
                }
              >
                <Star size={14} /> Set as default
              </button>
            )}
          </>
        )}
        <button
          className="secondary"
          onClick={() => open({ kind: "account", account })}
        >
          <Pencil size={14} /> Edit
        </button>
        {account.archived && (
          <button
            className="secondary"
            onClick={() =>
              change(
                () => store.archiveAccount(account.id, false),
                "Account restored.",
              )
            }
          >
            <Archive size={14} /> Restore
          </button>
        )}
      </div>
    </article>
  );
}
