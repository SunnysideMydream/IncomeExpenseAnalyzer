import { useState } from "react";
import { Download, Wallet } from "lucide-react";
import { motion } from "motion/react";
import { useApp } from "../context";
import { baht2, monthText, signedMoney } from "../lib/finance";
import { downloadFile } from "../lib/files";
import { recapData, renderRecapPng } from "../lib/recap";
import type { CSSVars } from "../types";
import "../recap.css";

export default function MonthlyRecap() {
  const { model, month, calm } = useApp();
  const [downloading, setDownloading] = useState(false);
  const [message, setMessage] = useState("");
  const data = recapData(model.transactions, month);
  const turnover = data.income + data.expense;

  async function download() {
    setMessage("");
    setDownloading(true);
    try {
      const png = await renderRecapPng(data);
      downloadFile(png, `moneywise-recap-${month}.png`);
      setMessage("PNG download started.");
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="monthly-recap">
      <motion.section
        aria-label={`${monthText(month)} recap preview`}
        className="recap-poster"
        initial={calm ? false : { opacity: 0.7, y: 7 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: calm ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="recap-masthead">
          <Wallet size={15} aria-hidden="true" /> Moneywise
        </div>
        <h3>{monthText(month)}</h3>
        <dl className="recap-totals">
          <div className="recap-net">
            <dt>Net balance</dt>
            <dd className={data.net < 0 ? "recap-expense" : undefined}>
              {signedMoney(data.net)}
            </dd>
          </div>
          <div className="recap-income">
            <dt>Income</dt>
            <dd>{baht2(data.income)}</dd>
          </div>
          <div className="recap-expense">
            <dt>Spending</dt>
            <dd>{baht2(data.expense)}</dd>
          </div>
        </dl>
        <motion.div
          aria-hidden="true"
          className="recap-ratio"
          style={
            {
              "--income-share": `${turnover ? (data.income / turnover) * 100 : 0}%`,
            } as CSSVars
          }
          data-empty={!turnover}
          initial={calm ? false : { scaleX: 0.82 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: calm ? 0 : 0.38, ease: [0.22, 1, 0.36, 1] }}
        />
        <h4>Top spending categories</h4>
        {data.categories.length ? (
          <dl className="recap-categories">
            {data.categories.map(({ name, value }) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{baht2(value)}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="recap-note">No category spending recorded</p>
        )}
        {data.overallocated && (
          <p className="recap-note">
            Category allocations exceed recorded spending.
          </p>
        )}
      </motion.section>
      <div className="recap-actions">
        <button
          className="primary"
          type="button"
          onClick={() => void download()}
          disabled={downloading}
        >
          <Download size={16} />{" "}
          {downloading ? "Preparing image…" : "Download PNG"}
        </button>
        <p role="status">{message}</p>
      </div>
    </div>
  );
}
