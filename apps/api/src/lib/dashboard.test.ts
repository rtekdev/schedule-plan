import { describe, expect, it } from "vitest";
import { buildDashboardSummary } from "./dashboard";

describe("buildDashboardSummary", () => {
  it("calculates totals and balances", () => {
    const summary = buildDashboardSummary([
      {
        amountCents: 800000,
        type: "INCOME",
        status: "ACTUAL",
        categoryId: 1,
        categoryName: "Pensja"
      },
      {
        amountCents: 150000,
        type: "EXPENSE",
        status: "ACTUAL",
        categoryId: 2,
        categoryName: "Mieszkanie"
      },
      {
        amountCents: 100000,
        type: "EXPENSE",
        status: "PLANNED",
        categoryId: 3,
        categoryName: "Jedzenie"
      }
    ]);

    expect(summary.incomeActualCents).toBe(800000);
    expect(summary.expenseActualCents).toBe(150000);
    expect(summary.expensePlannedCents).toBe(100000);
    expect(summary.actualBalanceCents).toBe(650000);
    expect(summary.plannedBalanceCents).toBe(-100000);
    expect(summary.topExpenseCategories[0]?.categoryName).toBe("Mieszkanie");
  });
});
