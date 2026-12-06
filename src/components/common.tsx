import type { ReactNode } from "react";
import { useApp } from "../context";
import { monthText } from "../lib/finance";
import { dateText } from "../lib/recurring";
import { Select } from "./ui/select";

export function ChargeDate({ date }: { date: string }) {
  return (
    <time
      className="charge-date"
      dateTime={date}
      aria-label={dateText(date, "long")}
    >
      <span>{dateText(date).split(" ")[0]}</span>
      <strong>{Number(date.slice(8))}</strong>
    </time>
  );
}
export function MonthPicker({
  value,
  onChange,
  label = "Month",
  extra = [],
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  extra?: string[];
}) {
  const { model } = useApp();
  return (
    <Select
      label={label}
      value={value}
      onChange={onChange}
      options={[...new Set([...model.months, ...extra, value])]
        .sort()
        .reverse()
        .map((month) => ({ value: month, label: monthText(month) }))}
    />
  );
}
export function SectionHeading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <h3>{title}</h3>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}
