import type { CategoryType, EntryStatus } from "@prisma/client";
import type {
  DashboardCategoryBreakdownItem,
  DashboardTotals,
  DashboardPeriod,
  DashboardStatusMode,
  DashboardTrendPoint,
  DashboardWeekdayHeatItem
} from "@schedule/shared";
import {
  addDaysUTC,
  addMonthsUTC,
  addYearsUTC,
  isoWeekNumber,
  monthRangeFromDate,
  toISODate,
  toISOYearMonth,
  weekRange,
  yearRange
} from "./date";

const weekdayLabels = ["Pon", "Wt", "Śr", "Czw", "Pt", "Sob", "Nd"] as const;

export interface DashboardAnalyticsEntry {
  amountCents: number;
  type: CategoryType;
  status: EntryStatus;
  categoryId: number;
  categoryName: string;
  date: Date;
}

export interface DashboardAnalyticsRange {
  start: Date;
  end: Date;
  startDate: string;
  endDate: string;
  label: string;
  prevAnchorDate: string;
  nextAnchorDate: string;
}

export interface DashboardAnalyticsCore {
  totals: DashboardTotals;
  trendSeries: DashboardTrendPoint[];
  categoryBreakdown: DashboardCategoryBreakdownItem[];
  planVsActual: DashboardTotals;
  weekdayHeatmap: DashboardWeekdayHeatItem[];
  topExpenseCategories: DashboardCategoryBreakdownItem[];
}

export function resolveAnalyticsRange(period: DashboardPeriod, anchor: Date): DashboardAnalyticsRange {
  if (period === "WEEK") {
    const { start, end } = weekRange(anchor);
    return {
      start,
      end,
      startDate: toISODate(start),
      endDate: toISODate(addDaysUTC(end, -1)),
      label: `Tydzień ${isoWeekNumber(start)}, ${start.getUTCFullYear()}`,
      prevAnchorDate: toISODate(addDaysUTC(anchor, -7)),
      nextAnchorDate: toISODate(addDaysUTC(anchor, 7))
    };
  }

  if (period === "MONTH") {
    const { start, end } = monthRangeFromDate(anchor);
    const label = new Intl.DateTimeFormat("pl-PL", { month: "long", year: "numeric", timeZone: "UTC" }).format(start);
    return {
      start,
      end,
      startDate: toISODate(start),
      endDate: toISODate(addDaysUTC(end, -1)),
      label: label[0]?.toUpperCase() + label.slice(1),
      prevAnchorDate: toISODate(addMonthsUTC(anchor, -1)),
      nextAnchorDate: toISODate(addMonthsUTC(anchor, 1))
    };
  }

  const { start, end } = yearRange(anchor);
  return {
    start,
    end,
    startDate: toISODate(start),
    endDate: toISODate(addDaysUTC(end, -1)),
    label: `Rok ${start.getUTCFullYear()}`,
    prevAnchorDate: toISODate(addYearsUTC(anchor, -1)),
    nextAnchorDate: toISODate(addYearsUTC(anchor, 1))
  };
}

function buildTrendSeed(period: DashboardPeriod, start: Date, end: Date): DashboardTrendPoint[] {
  if (period === "YEAR") {
    const result: DashboardTrendPoint[] = [];
    let cursor = new Date(start);
    while (cursor < end) {
      const key = toISOYearMonth(cursor);
      const label = new Intl.DateTimeFormat("pl-PL", { month: "short", timeZone: "UTC" }).format(cursor);
      result.push({
        bucketKey: key,
        label,
        incomeActualCents: 0,
        expenseActualCents: 0,
        incomePlannedCents: 0,
        expensePlannedCents: 0,
        balanceActualCents: 0,
        balancePlannedCents: 0
      });
      cursor = addMonthsUTC(cursor, 1);
    }
    return result;
  }

  const result: DashboardTrendPoint[] = [];
  let cursor = new Date(start);
  while (cursor < end) {
    const key = toISODate(cursor);
    const label = period === "WEEK"
      ? new Intl.DateTimeFormat("pl-PL", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(cursor)
      : new Intl.DateTimeFormat("pl-PL", { day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(cursor);
    result.push({
      bucketKey: key,
      label,
      incomeActualCents: 0,
      expenseActualCents: 0,
      incomePlannedCents: 0,
      expensePlannedCents: 0,
      balanceActualCents: 0,
      balancePlannedCents: 0
    });
    cursor = addDaysUTC(cursor, 1);
  }

  return result;
}

export function buildDashboardAnalytics(
  period: DashboardPeriod,
  statusMode: DashboardStatusMode,
  entries: DashboardAnalyticsEntry[],
  range: DashboardAnalyticsRange
): DashboardAnalyticsCore {
  const trendSeed = buildTrendSeed(period, range.start, range.end);
  const trendMap = new Map(trendSeed.map((point) => [point.bucketKey, point]));

  const categoryBreakdownMap = new Map<number, DashboardCategoryBreakdownItem>();
  const weekdayMap = new Map<number, DashboardWeekdayHeatItem>(
    weekdayLabels.map((label, index) => [
      index + 1,
      { weekday: (index + 1) as DashboardWeekdayHeatItem["weekday"], label, actualExpenseCents: 0, plannedExpenseCents: 0 }
    ])
  );

  const totals = {
    incomeActualCents: 0,
    expenseActualCents: 0,
    balanceActualCents: 0,
    incomePlannedCents: 0,
    expensePlannedCents: 0,
    balancePlannedCents: 0
  };

  for (const entry of entries) {
    const bucketKey = period === "YEAR" ? toISOYearMonth(entry.date) : toISODate(entry.date);
    const bucket = trendMap.get(bucketKey);
    if (!bucket) {
      continue;
    }

    const isIncome = entry.type === "INCOME";
    const isActual = entry.status === "ACTUAL";

    if (isIncome) {
      if (isActual) {
        totals.incomeActualCents += entry.amountCents;
        bucket.incomeActualCents += entry.amountCents;
      } else {
        totals.incomePlannedCents += entry.amountCents;
        bucket.incomePlannedCents += entry.amountCents;
      }
      continue;
    }

    if (isActual) {
      totals.expenseActualCents += entry.amountCents;
      bucket.expenseActualCents += entry.amountCents;
    } else {
      totals.expensePlannedCents += entry.amountCents;
      bucket.expensePlannedCents += entry.amountCents;
    }

    const currentCategory = categoryBreakdownMap.get(entry.categoryId) ?? {
      categoryId: entry.categoryId,
      categoryName: entry.categoryName,
      actualExpenseCents: 0,
      plannedExpenseCents: 0
    };
    if (isActual) {
      currentCategory.actualExpenseCents += entry.amountCents;
    } else {
      currentCategory.plannedExpenseCents += entry.amountCents;
    }
    categoryBreakdownMap.set(entry.categoryId, currentCategory);

    const weekday = ((entry.date.getUTCDay() + 6) % 7) + 1;
    const weekdayPoint = weekdayMap.get(weekday);
    if (weekdayPoint) {
      if (isActual) {
        weekdayPoint.actualExpenseCents += entry.amountCents;
      } else {
        weekdayPoint.plannedExpenseCents += entry.amountCents;
      }
    }
  }

  totals.balanceActualCents = totals.incomeActualCents - totals.expenseActualCents;
  totals.balancePlannedCents = totals.incomePlannedCents - totals.expensePlannedCents;

  const trendSeries = trendSeed.map((point) => ({
    ...point,
    balanceActualCents: point.incomeActualCents - point.expenseActualCents,
    balancePlannedCents: point.incomePlannedCents - point.expensePlannedCents
  }));

  const categoryBreakdown = Array.from(categoryBreakdownMap.values()).sort((a, b) => {
    const left = statusMode === "ACTUAL"
      ? a.actualExpenseCents
      : statusMode === "PLANNED"
        ? a.plannedExpenseCents
        : a.actualExpenseCents + a.plannedExpenseCents;
    const right = statusMode === "ACTUAL"
      ? b.actualExpenseCents
      : statusMode === "PLANNED"
        ? b.plannedExpenseCents
        : b.actualExpenseCents + b.plannedExpenseCents;
    return right - left;
  });

  return {
    totals,
    trendSeries,
    categoryBreakdown,
    planVsActual: totals,
    weekdayHeatmap: Array.from(weekdayMap.values()),
    topExpenseCategories: categoryBreakdown.slice(0, 5)
  };
}
