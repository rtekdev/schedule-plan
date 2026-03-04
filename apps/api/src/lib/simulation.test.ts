import { describe, expect, it } from "vitest";
import { baselineWindowMonths, buildSimulation } from "./simulation";

describe("buildSimulation", () => {
  it("returns requested horizon and applies one-off values to first bucket only", () => {
    const result = buildSimulation(
      new Date("2026-04-15T00:00:00.000Z"),
      {
        horizonMonths: 3,
        incomeDeltaPct: 10,
        variableExpenseDeltaPct: -10,
        recurringExpenseDeltaPct: 50,
        oneOffIncomeCents: 10000,
        oneOffExpenseCents: 5000
      },
      [
        { date: new Date("2026-01-10T00:00:00.000Z"), type: "INCOME", amountCents: 100000, recurringRuleId: null },
        { date: new Date("2026-01-11T00:00:00.000Z"), type: "EXPENSE", amountCents: 50000, recurringRuleId: null },
        { date: new Date("2026-01-12T00:00:00.000Z"), type: "EXPENSE", amountCents: 10000, recurringRuleId: 1 },
        { date: new Date("2026-02-10T00:00:00.000Z"), type: "INCOME", amountCents: 200000, recurringRuleId: null },
        { date: new Date("2026-02-11T00:00:00.000Z"), type: "EXPENSE", amountCents: 70000, recurringRuleId: null },
        { date: new Date("2026-02-12T00:00:00.000Z"), type: "EXPENSE", amountCents: 30000, recurringRuleId: 1 }
      ]
    );

    expect(result.horizonMonths).toBe(3);
    expect(result.baselineWindowMonths).toBe(baselineWindowMonths);
    expect(result.series).toHaveLength(3);
    expect(result.series[0]?.projectedIncomeCents).toBe(175000);
    expect(result.series[0]?.projectedVariableExpenseCents).toBe(59000);
    expect(result.series[0]?.projectedRecurringExpenseCents).toBe(30000);
    expect(result.series[0]?.projectedBalanceCents).toBe(86000);
    expect(result.series[1]?.projectedIncomeCents).toBe(165000);
    expect(result.series[1]?.projectedVariableExpenseCents).toBe(54000);
    expect(result.totals.balanceCents).toBe(248000);
  });
});
