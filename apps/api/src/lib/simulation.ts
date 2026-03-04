import type { CategoryType } from "@prisma/client";
import type { SimulationRequest, SimulationResponse } from "@schedule/shared";
import { addMonthsUTC, monthRangeFromDate, toISOYearMonth } from "./date";

export interface SimulationEntry {
  date: Date;
  type: CategoryType;
  amountCents: number;
  recurringRuleId: number | null;
}

export const baselineWindowMonths = 3;

export function buildSimulation(
  anchor: Date,
  request: SimulationRequest,
  entries: SimulationEntry[]
): SimulationResponse {
  const currentMonthStart = monthRangeFromDate(anchor).start;
  const closedMonthStarts = Array.from({ length: baselineWindowMonths }, (_, index) =>
    addMonthsUTC(currentMonthStart, -(index + 1))
  );

  const monthStats = closedMonthStarts.map((monthStart) => {
    const monthEnd = addMonthsUTC(monthStart, 1);
    let incomeCents = 0;
    let variableExpenseCents = 0;
    let recurringExpenseCents = 0;

    for (const entry of entries) {
      if (entry.date < monthStart || entry.date >= monthEnd) continue;
      if (entry.type === "INCOME") {
        incomeCents += entry.amountCents;
        continue;
      }

      if (entry.recurringRuleId) {
        recurringExpenseCents += entry.amountCents;
      } else {
        variableExpenseCents += entry.amountCents;
      }
    }

    return {
      incomeCents,
      variableExpenseCents,
      recurringExpenseCents,
      hasData: incomeCents + variableExpenseCents + recurringExpenseCents > 0
    };
  });

  const monthsWithData = monthStats.filter((item) => item.hasData).length;
  const divisor = monthsWithData > 0 ? monthsWithData : baselineWindowMonths;
  const baseline = {
    incomeCents: Math.round(monthStats.reduce((sum, item) => sum + item.incomeCents, 0) / divisor),
    variableExpenseCents: Math.round(monthStats.reduce((sum, item) => sum + item.variableExpenseCents, 0) / divisor),
    recurringExpenseCents: Math.round(monthStats.reduce((sum, item) => sum + item.recurringExpenseCents, 0) / divisor)
  };

  const series = Array.from({ length: request.horizonMonths }, (_, index) => {
    const monthStart = addMonthsUTC(currentMonthStart, index);
    const projectedIncomeCents = Math.round(baseline.incomeCents * (1 + request.incomeDeltaPct / 100));
    const projectedVariableExpenseCents = Math.round(
      baseline.variableExpenseCents * (1 + request.variableExpenseDeltaPct / 100)
    );
    const projectedRecurringExpenseCents = Math.round(
      baseline.recurringExpenseCents * (1 + request.recurringExpenseDeltaPct / 100)
    );

    const oneOffIncome = index === 0 ? request.oneOffIncomeCents : 0;
    const oneOffExpense = index === 0 ? request.oneOffExpenseCents : 0;

    const projectedBalanceCents =
      projectedIncomeCents + oneOffIncome - projectedVariableExpenseCents - projectedRecurringExpenseCents - oneOffExpense;

    return {
      yearMonth: toISOYearMonth(monthStart),
      projectedIncomeCents: projectedIncomeCents + oneOffIncome,
      projectedVariableExpenseCents: projectedVariableExpenseCents + oneOffExpense,
      projectedRecurringExpenseCents,
      projectedBalanceCents
    };
  });

  const totals = {
    incomeCents: series.reduce((sum, item) => sum + item.projectedIncomeCents, 0),
    variableExpenseCents: series.reduce((sum, item) => sum + item.projectedVariableExpenseCents, 0),
    recurringExpenseCents: series.reduce((sum, item) => sum + item.projectedRecurringExpenseCents, 0),
    balanceCents: series.reduce((sum, item) => sum + item.projectedBalanceCents, 0)
  };

  return {
    horizonMonths: request.horizonMonths,
    baselineWindowMonths,
    baseline,
    series,
    totals
  };
}
