import { describe, expect, it } from "vitest";
import { dashboardAnalyticsQuerySchema } from "@schedule/shared";
import { buildDashboardAnalytics, resolveAnalyticsRange } from "./dashboard-analytics";
import { addMonthsUTC } from "./date";

describe("resolveAnalyticsRange", () => {
  it("builds monday-sunday range for week", () => {
    const anchor = new Date("2026-03-04T00:00:00.000Z");
    const range = resolveAnalyticsRange("WEEK", anchor);
    expect(range.startDate).toBe("2026-03-02");
    expect(range.endDate).toBe("2026-03-08");
  });

  it("builds full month range", () => {
    const anchor = new Date("2026-02-11T00:00:00.000Z");
    const range = resolveAnalyticsRange("MONTH", anchor);
    expect(range.startDate).toBe("2026-02-01");
    expect(range.endDate).toBe("2026-02-28");
  });

  it("builds full year range", () => {
    const anchor = new Date("2026-10-11T00:00:00.000Z");
    const range = resolveAnalyticsRange("YEAR", anchor);
    expect(range.startDate).toBe("2026-01-01");
    expect(range.endDate).toBe("2026-12-31");
  });

  it("navigates month anchors safely from end-of-month dates", () => {
    const anchor = new Date("2026-01-31T00:00:00.000Z");
    const next = addMonthsUTC(anchor, 1);
    const previous = addMonthsUTC(next, -1);
    expect(next.toISOString().slice(0, 10)).toBe("2026-02-28");
    expect(previous.toISOString().slice(0, 10)).toBe("2026-01-28");
  });
});

describe("buildDashboardAnalytics", () => {
  it("aggregates totals, buckets and top categories for selected status mode", () => {
    const range = resolveAnalyticsRange("WEEK", new Date("2026-03-04T00:00:00.000Z"));
    const result = buildDashboardAnalytics(
      "WEEK",
      "ACTUAL",
      [
        {
          amountCents: 500000,
          type: "INCOME",
          status: "ACTUAL",
          categoryId: 1,
          categoryName: "Pensja",
          date: new Date("2026-03-03T00:00:00.000Z")
        },
        {
          amountCents: 120000,
          type: "EXPENSE",
          status: "ACTUAL",
          categoryId: 2,
          categoryName: "Mieszkanie",
          date: new Date("2026-03-03T00:00:00.000Z")
        },
        {
          amountCents: 50000,
          type: "EXPENSE",
          status: "PLANNED",
          categoryId: 3,
          categoryName: "Jedzenie",
          date: new Date("2026-03-04T00:00:00.000Z")
        }
      ],
      range
    );

    expect(result.totals.incomeActualCents).toBe(500000);
    expect(result.totals.expenseActualCents).toBe(120000);
    expect(result.totals.expensePlannedCents).toBe(50000);
    expect(result.totals.balanceActualCents).toBe(380000);
    expect(result.trendSeries).toHaveLength(7);
    expect(result.topExpenseCategories[0]?.categoryName).toBe("Mieszkanie");
    expect(result.weekdayHeatmap.find((day) => day.weekday === 2)?.actualExpenseCents).toBe(120000);
  });

  it("sorts top categories by planned values in PLANNED mode", () => {
    const range = resolveAnalyticsRange("MONTH", new Date("2026-03-04T00:00:00.000Z"));
    const result = buildDashboardAnalytics(
      "MONTH",
      "PLANNED",
      [
        {
          amountCents: 150000,
          type: "EXPENSE",
          status: "PLANNED",
          categoryId: 2,
          categoryName: "Mieszkanie",
          date: new Date("2026-03-10T00:00:00.000Z")
        },
        {
          amountCents: 50000,
          type: "EXPENSE",
          status: "PLANNED",
          categoryId: 3,
          categoryName: "Jedzenie",
          date: new Date("2026-03-11T00:00:00.000Z")
        }
      ],
      range
    );

    expect(result.topExpenseCategories[0]?.categoryName).toBe("Mieszkanie");
    expect(result.totals.expensePlannedCents).toBe(200000);
    expect(result.totals.expenseActualCents).toBe(0);
  });

  it("sorts top categories by combined values in COMPARE mode", () => {
    const range = resolveAnalyticsRange("MONTH", new Date("2026-03-04T00:00:00.000Z"));
    const result = buildDashboardAnalytics(
      "MONTH",
      "COMPARE",
      [
        {
          amountCents: 60000,
          type: "EXPENSE",
          status: "ACTUAL",
          categoryId: 2,
          categoryName: "Mieszkanie",
          date: new Date("2026-03-05T00:00:00.000Z")
        },
        {
          amountCents: 50000,
          type: "EXPENSE",
          status: "PLANNED",
          categoryId: 2,
          categoryName: "Mieszkanie",
          date: new Date("2026-03-06T00:00:00.000Z")
        },
        {
          amountCents: 80000,
          type: "EXPENSE",
          status: "ACTUAL",
          categoryId: 3,
          categoryName: "Jedzenie",
          date: new Date("2026-03-06T00:00:00.000Z")
        }
      ],
      range
    );

    expect(result.topExpenseCategories[0]?.categoryName).toBe("Mieszkanie");
    expect(result.topExpenseCategories[0]?.actualExpenseCents).toBe(60000);
    expect(result.topExpenseCategories[0]?.plannedExpenseCents).toBe(50000);
  });
});

describe("dashboardAnalyticsQuerySchema", () => {
  it("accepts valid query with defaults", () => {
    const parsed = dashboardAnalyticsQuerySchema.parse({ period: "WEEK" });
    expect(parsed.period).toBe("WEEK");
    expect(parsed.statusMode).toBe("ACTUAL");
  });

  it("rejects invalid period and anchorDate", () => {
    expect(() => dashboardAnalyticsQuerySchema.parse({ period: "DAILY" })).toThrow();
    expect(() => dashboardAnalyticsQuerySchema.parse({ period: "MONTH", anchorDate: "2026-02-31" })).toThrow();
  });
});
