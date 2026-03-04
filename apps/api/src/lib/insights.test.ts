import { describe, expect, it } from "vitest";
import { buildDashboardInsights } from "./insights";

describe("buildDashboardInsights", () => {
  it("returns top 3 insights sorted by score", () => {
    const result = buildDashboardInsights({
      totals: {
        incomeActualCents: 100000,
        expenseActualCents: 150000,
        balanceActualCents: -50000,
        incomePlannedCents: 120000,
        expensePlannedCents: 90000,
        balancePlannedCents: 30000
      },
      previousTotals: {
        incomeActualCents: 200000,
        expenseActualCents: 100000,
        balanceActualCents: 100000,
        incomePlannedCents: 180000,
        expensePlannedCents: 80000,
        balancePlannedCents: 100000
      },
      categoryBreakdown: [
        {
          categoryId: 2,
          categoryName: "Mieszkanie",
          actualExpenseCents: 120000,
          plannedExpenseCents: 100000
        },
        {
          categoryId: 3,
          categoryName: "Jedzenie",
          actualExpenseCents: 30000,
          plannedExpenseCents: 20000
        }
      ],
      budgetUsage: {
        limitCents: 160000,
        spentCents: 150000
      },
      recurringNeedsReviewCount: 4,
      foundation: {
        weeklyBricks: 14,
        monthlyBricks: 34,
        totalBricks: 48,
        weeklyLastDelta: -3,
        monthlyLastDelta: 30,
        totalLastDelta: -3,
        recentChanges: []
      },
      challengesSummary: {
        weekly: [],
        monthly: [],
        completedCount: 2,
        failedCount: 1,
        activeCount: 3
      },
      selfCompetition: {
        league: "BRONZE",
        bestWeekDeltaBricks: 10,
        bestMonthDeltaBricks: 30,
        bestPositiveRun: 2,
        currentPositiveRun: 2,
        bestTotalBricks: 48,
        currentLeagueMinPoints: 0,
        currentLeagueMaxPoints: 99,
        nextLeague: "SILVER",
        pointsToNextLeague: 52,
        riskPeriodsUsed: 0,
        riskPeriodsLimit: 2,
        inRiskZone: false,
        pointsBelowCurrentLeagueMin: 0,
        canDropOnNextEvaluation: false,
        ladder: [
          { tier: "BRONZE", minPoints: 0, maxPoints: 99 },
          { tier: "SILVER", minPoints: 100, maxPoints: 249 },
          { tier: "GOLD", minPoints: 250, maxPoints: 499 },
          { tier: "PLATINUM", minPoints: 500, maxPoints: null }
        ]
      }
    });

    expect(result).toHaveLength(3);
    expect(result[0]?.score).toBeGreaterThanOrEqual(result[1]?.score ?? 0);
    expect(result[1]?.score).toBeGreaterThanOrEqual(result[2]?.score ?? 0);
    expect(result.every((item) => item.title.length > 0)).toBe(true);
    expect(result.every((item) => item.actions.length > 0)).toBe(true);
    expect(result.some((item) => item.severity === "HIGH")).toBe(true);
  });
});
