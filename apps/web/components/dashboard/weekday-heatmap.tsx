"use client";

import type { DashboardStatusMode, DashboardWeekdayHeatItem } from "@schedule/shared";
import { money } from "@/components/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useChartTheme } from "@/components/dashboard/use-chart-theme";

type Props = {
  items: DashboardWeekdayHeatItem[];
  statusMode: DashboardStatusMode;
};

export function WeekdayHeatmap({ items, statusMode }: Props) {
  const theme = useChartTheme();
  const values = items.map((item) =>
    statusMode === "PLANNED"
      ? item.plannedExpenseCents
      : statusMode === "ACTUAL"
        ? item.actualExpenseCents
        : item.actualExpenseCents + item.plannedExpenseCents
  );
  const max = Math.max(1, ...values);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Heatmapa wydatków (dni tygodnia)</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-2">
          {items.map((item) => {
            const value =
              statusMode === "PLANNED"
                ? item.plannedExpenseCents
                : statusMode === "ACTUAL"
                  ? item.actualExpenseCents
                  : item.actualExpenseCents + item.plannedExpenseCents;

            const opacity = theme.isDark ? 0.2 + (value / max) * 0.55 : 0.12 + (value / max) * 0.62;
            return (
              <div
                key={item.weekday}
                className="group rounded-lg border border-border p-2 text-center"
                style={{
                  backgroundColor: theme.isDark
                    ? `rgba(45,212,191,${opacity.toFixed(2)})`
                    : `rgba(20,184,166,${opacity.toFixed(2)})`
                }}
                title={`${item.label}: ${money(value)}`}
              >
                <p className="text-xs font-medium text-foreground">{item.label}</p>
                <p className="mt-1 text-[11px] text-foreground/80">{money(value)}</p>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
