import { allocations } from "./charts";
import { baht2, Finance, monthText, signedMoney } from "./finance";
import type { Transaction } from "../types";

export function recapData(rows: Transaction[], month: string) {
  const selected = rows.filter((row) => row.date.startsWith(month));
  const { income, expense, net } = Finance.totals(selected);
  const { entries, overallocated } = allocations(selected);
  return {
    month,
    income,
    expense,
    net,
    overallocated,
    categories: entries.sort((a, b) => b.value - a.value).slice(0, 4),
  };
}

export async function renderRecapPng(data: ReturnType<typeof recapData>) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Image rendering is unavailable in this browser.");

  // Use the bundled app font, with the browser's local fonts as a fallback.
  await document.fonts?.load('700 42px "Moneywise Inter"').catch(() => {});
  const palette = {
    ink: "#f6f4ff",
    muted: "#c4c1d7",
    income: "#a6efd9",
    spending: "#ffbfae",
    accent: "#c9b7ff",
  };
  const fill = ctx.createLinearGradient(0, 1080, 1200, 0);
  fill.addColorStop(0, "#0e1323");
  fill.addColorStop(0.62, "#1a1c35");
  fill.addColorStop(1, "#372b58");
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 1200, 1080);
  ctx.save();
  ctx.translate(1080, 105);
  ctx.rotate(-0.34);
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    ctx.strokeStyle = i % 2 ? "#a8f4dd28" : "#c9b7ff38";
    ctx.beginPath();
    ctx.ellipse(0, 0, 190 + i * 25, 65 + i * 18, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  function line(
    text: string,
    x: number,
    y: number,
    size: number,
    color: string,
    weight = 600,
    maxWidth?: number,
  ) {
    ctx!.font = `${weight} ${size}px "Moneywise Inter", "Leelawadee UI", Arial, sans-serif`;
    ctx!.fillStyle = color;
    ctx!.fillText(text, x, y, maxWidth);
  }

  line("Moneywise", 76, 98, 34, palette.accent, 720);
  line(monthText(data.month), 76, 190, 60, palette.ink, 710, 1048);
  line("Net balance", 76, 289, 27, palette.muted);
  line(
    signedMoney(data.net),
    72,
    401,
    105,
    data.net < 0 ? palette.spending : palette.ink,
    700,
    1050,
  );
  line("Income", 76, 486, 26, palette.muted);
  line("Spending", 630, 486, 26, palette.muted);
  line(baht2(data.income), 76, 543, 44, palette.income, 680, 482);
  line(baht2(data.expense), 630, 543, 44, palette.spending, 680, 490);

  const width = 1048;
  const sum = data.income + data.expense;
  ctx.beginPath();
  ctx.roundRect(76, 582, width, 14, 7);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = sum ? palette.spending : "#ffffff22";
  ctx.fillRect(76, 582, width, 14);
  if (sum && data.income) {
    ctx.fillStyle = palette.income;
    ctx.fillRect(76, 582, width * (data.income / sum), 14);
  }
  ctx.restore();

  line("Top spending categories", 76, 688, 33, palette.ink, 690);
  if (!data.categories.length)
    line("No category spending recorded", 76, 754, 28, palette.muted);
  data.categories.forEach(({ name, value }, index) => {
    const y = 752 + index * 59;
    ctx.textAlign = "start";
    line(name, 76, y, 31, palette.ink, 530, 650);
    ctx.textAlign = "right";
    line(baht2(value), 1124, y, 31, palette.ink, 630, 360);
  });
  ctx.textAlign = "start";
  line(
    data.overallocated
      ? "Category allocations exceed recorded spending."
      : "Recorded transactions only",
    76,
    1021,
    24,
    palette.muted,
    500,
    1048,
  );

  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(Error("Could not create the PNG.")),
      "image/png",
    ),
  );
}
