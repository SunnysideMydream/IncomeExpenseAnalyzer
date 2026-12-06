import { BookOpen, Landmark } from "lucide-react";
import { safeColor } from "../lib/finance";
import type { BankAccount, CSSVars } from "../types";
import "./account-book.css";

export function AccountBook({
  account,
  primary,
}: {
  account: Partial<BankAccount>;
  primary?: boolean;
}) {
  return (
    <div
      className="account-book"
      style={
        {
          "--book-start": safeColor(account.color, "#2C9B72"),
          "--book-end": safeColor(account.color2, "#17211F"),
        } as CSSVars
      }
    >
      <div className="account-book-bank">
        <Landmark size={18} aria-hidden="true" />
        <span>{account.bank || "Bank account"}</span>
        {primary && <span className="account-book-badge">Default</span>}
      </div>
      <div className="account-book-name">
        <strong>{account.name || "Your account"}</strong>
        {account.lastDigits && <span>•••• {account.lastDigits}</span>}
      </div>
      <BookOpen className="account-book-mark" aria-hidden="true" />
    </div>
  );
}
