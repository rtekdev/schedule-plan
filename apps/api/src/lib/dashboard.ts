import { CategoryType, EntryStatus } from "@prisma/client";

export interface DashboardInputEntry {
  amountCents: number;
  type: CategoryType;
  status: EntryStatus;
  categoryId: number;
  categoryName: string;
}

export function buildDashboardSummary(entries: DashboardInputEntry[]) {
  let incomeActualCents = 0;
  let expenseActualCents = 0;
  let incomePlannedCents = 0;
  let expensePlannedCents = 0;

  const categoryTotals = new Map<number, { categoryId: number; categoryName: string; amountCents: number }>();

  for (const entry of entries) {
    if (entry.type === "INCOME") {
      if (entry.status === "ACTUAL") {
        incomeActualCents += entry.amountCents;
      } else {
        incomePlannedCents += entry.amountCents;
      }
      continue;
    }

    if (entry.status === "ACTUAL") {
      expenseActualCents += entry.amountCents;
    } else {
      expensePlannedCents += entry.amountCents;
    }

    const current = categoryTotals.get(entry.categoryId) ?? {
      categoryId: entry.categoryId,
      categoryName: entry.categoryName,
      amountCents: 0
    };
    current.amountCents += entry.amountCents;
    categoryTotals.set(entry.categoryId, current);
  }

  const topExpenseCategories = Array.from(categoryTotals.values())
    .sort((a, b) => b.amountCents - a.amountCents)
    .slice(0, 5);

  return {
    incomeActualCents,
    expenseActualCents,
    incomePlannedCents,
    expensePlannedCents,
    actualBalanceCents: incomeActualCents - expenseActualCents,
    plannedBalanceCents: incomePlannedCents - expensePlannedCents,
    topExpenseCategories
  };
}
