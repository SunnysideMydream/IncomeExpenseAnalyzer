const cards = Array.from({ length: 6 }, (_, index) => `Sample card ${index + 1}`);

module.exports = {
  source: "Synthetic workbook fixture",
  categories: ["Food", "Transport", "Salary"],
  records: [
    { date: "2026-10-05", income: 30000, expense: 154, categories: { Food: 100, Transport: 54 } },
    { date: "2026-10-08", income: 0, expense: 80, categories: { Food: 80 } },
    { date: "2026-09-22", income: 30000, expense: 43, categories: { Transport: 40 } },
  ],
  months: [
    { month: "2026-09", income: 30000, expense: 43 },
    { month: "2026-10", income: 30000, expense: 234 },
  ],
  installments: [
    {
      name: "Sample laptop",
      amount: 6000,
      months: 3,
      rate: 0,
      monthly: 2000,
      total: 6000,
      status: "Ongoing",
      card: "base-0",
    },
  ],
  cardCycles: cards.map((card) => ({ card, status: "Active" })),
  cardPayments: Array.from({ length: 7 }, (_, index) => ({
    month: `2026-${String(index + 4).padStart(2, "0")}`,
    total: 2100 * (index + 1),
    cards: Object.fromEntries(
      cards.map((card, cardIndex) => [card, (index + 1) * (cardIndex + 1) * 100]),
    ),
  })),
};
