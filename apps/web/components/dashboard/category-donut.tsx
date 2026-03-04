"use client";

import { useMemo } from "react";
import type { DashboardCategoryBreakdownItem, DashboardStatusMode } from "@schedule/shared";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { money } from "@/components/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useChartTheme } from "@/components/dashboard/use-chart-theme";

type Props = {
  items: DashboardCategoryBreakdownItem[];
  statusMode: DashboardStatusMode;
  activeCategoryId: number | null;
  onCategorySelect: (categoryId: number | null) => void;
};

const colors = ["#14b8a6", "#0ea5e9", "#f59e0b", "#10b981", "#f97316", "#6366f1", "#ec4899"];

export function CategoryDonut({ items, statusMode, activeCategoryId, onCategorySelect }: Props) {
  const theme = useChartTheme();
  const tooltipStyle = {
    background: theme.tooltipBg,
    border: `1px solid ${theme.tooltipBorder}`,
    borderRadius: "12px",
    color: theme.tooltipText
  };

  const data = useMemo(
    () =>
      items
        .map((item) => ({
          ...item,
          value:
            statusMode === "ACTUAL"
              ? item.actualExpenseCents
              : statusMode === "PLANNED"
                ? item.plannedExpenseCents
                : item.actualExpenseCents + item.plannedExpenseCents
        }))
        .filter((item) => item.value > 0)
        .slice(0, 8),
    [items, statusMode]
  );

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle>Kategorie kosztów</CardTitle>
        {activeCategoryId ? <Button size="sm" variant="outline" onClick={() => onCategorySelect(null)}>Wyczyść filtr</Button> : null}
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <p className="text-sm text-foreground/70">Brak kosztów dla wybranego okresu.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-[280px_1fr]">
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="value"
                    nameKey="categoryName"
                    innerRadius={65}
                    outerRadius={95}
                    onClick={(entry) => onCategorySelect(entry.categoryId === activeCategoryId ? null : entry.categoryId)}
                  >
                    {data.map((entry, index) => (
                      <Cell key={entry.categoryId} fill={colors[index % colors.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => money(value)}
                    contentStyle={tooltipStyle}
                    itemStyle={{ color: theme.tooltipText }}
                    labelStyle={{ color: theme.axis }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2">
              {data.map((item, index) => (
                <button
                  type="button"
                  key={item.categoryId}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition ${
                    activeCategoryId === item.categoryId
                      ? "border-teal-400 bg-teal-50 dark:border-teal-700 dark:bg-teal-900/20"
                      : "border-border hover:bg-muted/40"
                  }`}
                  onClick={() => onCategorySelect(item.categoryId === activeCategoryId ? null : item.categoryId)}
                >
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} />
                    <span className="text-sm text-foreground">{item.categoryName}</span>
                  </div>
                  <Badge variant="default">{money(item.value)}</Badge>
                </button>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
