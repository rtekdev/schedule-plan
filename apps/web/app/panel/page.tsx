"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  DashboardAnalyticsResponse,
  DashboardPeriod,
  DashboardStatusMode,
} from "@schedule/shared";
import { BarChart3 } from "lucide-react";
import { apiRequest } from "@/components/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardControls } from "@/components/dashboard/dashboard-controls";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { CategoryDonut } from "@/components/dashboard/category-donut";
import { PlanVsActualChart } from "@/components/dashboard/plan-vs-actual-chart";
import { WeekdayHeatmap } from "@/components/dashboard/weekday-heatmap";
import { ReportDownloadButton } from "@/components/dashboard/report-download-button";
import { GoalsPreviewPanel } from "@/components/dashboard/goals-preview-panel";
import { SimulatorsPreviewPanel } from "@/components/dashboard/simulators-preview-panel";
import { toastError } from "@/lib/toast";

const today = new Date().toISOString().slice(0, 10);

export default function DashboardPage() {
  const [period, setPeriod] = useState<DashboardPeriod>("MONTH");
  const [statusMode, setStatusMode] = useState<DashboardStatusMode>("ACTUAL");
  const [anchorDate, setAnchorDate] = useState(today);
  const [analytics, setAnalytics] = useState<DashboardAnalyticsResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const query = new URLSearchParams({
        period,
        anchorDate,
        statusMode,
        includeInsights: "false"
      });
      const data = await apiRequest<DashboardAnalyticsResponse>(
        `/dashboard/analytics?${query.toString()}`,
      );
      setAnalytics(data);
    } catch (err) {
      toastError(
        err instanceof Error
          ? err.message
          : "Nie udało się pobrać dashboardu",
      );
    } finally {
      setLoading(false);
    }
  }, [period, anchorDate, statusMode]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    setActiveCategoryId(null);
  }, [period, anchorDate, statusMode]);

  const activeCategory = useMemo(
    () =>
      analytics?.categoryBreakdown.find(
        (item) => item.categoryId === activeCategoryId,
      ) ?? null,
    [analytics, activeCategoryId],
  );

  const titleSuffix = activeCategory
    ? ` · filtr: ${activeCategory.categoryName}`
    : "";

  return (
    <div className="space-y-5 md:space-y-6">
      <Card>
        <CardHeader className="gap-5">
          <div>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-teal-600" /> Dashboard
              finansowy{titleSuffix}
            </CardTitle>
            <p className="my-3 text-sm leading-relaxed text-foreground/70">
              Interaktywny panel analityczny z agregacją tygodniową, miesięczną
              i roczną.
            </p>
          </div>
          <DashboardControls
            period={period}
            statusMode={statusMode}
            label={analytics?.range.label ?? "Ładowanie okresu..."}
            onPeriodChange={setPeriod}
            onStatusModeChange={setStatusMode}
            onPrev={() =>
              analytics && setAnchorDate(analytics.range.prevAnchorDate)
            }
            onNext={() =>
              analytics && setAnchorDate(analytics.range.nextAnchorDate)
            }
            onToday={() => setAnchorDate(today)}
          />
          <div className="flex justify-end">
            <ReportDownloadButton yearMonth={anchorDate.slice(0, 7)} />
          </div>
        </CardHeader>
      </Card>

      {loading || !analytics ? (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-28" />
            ))}
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <Skeleton className="h-[220px]" />
            <Skeleton className="h-[220px]" />
          </div>
          <Skeleton className="h-[320px]" />
          <div className="grid gap-4 xl:grid-cols-2">
            <Skeleton className="h-[320px]" />
            <Skeleton className="h-[320px]" />
          </div>
        </div>
      ) : (
        <>
          <KpiCards totals={analytics.totals} statusMode={statusMode} />

          <div className="grid gap-4 xl:grid-cols-2">
            <GoalsPreviewPanel arena={analytics.goalArena} />
            <SimulatorsPreviewPanel totals={analytics.totals} />
          </div>
          {analytics.trendSeries.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-sm text-foreground/70">
                Brak danych w wybranym okresie. Dodaj wpis, aby zobaczyć trendy.
              </CardContent>
            </Card>
          ) : (
            <TrendChart
              series={analytics.trendSeries}
              statusMode={statusMode}
            />
          )}

          <div className="grid gap-4 xl:grid-cols-2">
            <CategoryDonut
              items={analytics.categoryBreakdown}
              statusMode={statusMode}
              activeCategoryId={activeCategoryId}
              onCategorySelect={setActiveCategoryId}
            />
            <PlanVsActualChart
              totals={analytics.planVsActual}
              activeCategory={activeCategory}
            />
          </div>

          <WeekdayHeatmap
            items={analytics.weekdayHeatmap}
            statusMode={statusMode}
          />
        </>
      )}
    </div>
  );
}
