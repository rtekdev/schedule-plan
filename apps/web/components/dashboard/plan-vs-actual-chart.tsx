"use client";

import type { DashboardCategoryBreakdownItem, DashboardTotals } from "@schedule/shared";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { money } from "@/components/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useChartTheme } from "@/components/dashboard/use-chart-theme";

type Props = {
  totals: DashboardTotals;
  activeCategory: DashboardCategoryBreakdownItem | null;
};

export function PlanVsActualChart({ totals, activeCategory }: Props) {
  const theme = useChartTheme();
  const tooltipStyle = {
    background: theme.tooltipBg,
    border: `1px solid ${theme.tooltipBorder}`,
    borderRadius: "12px",
    color: theme.tooltipText
  };

  const data = [
    {
      metric: "Przychód",
      actual: totals.incomeActualCents,
      planned: totals.incomePlannedCents
    },
    {
      metric: "Wydatek",
      actual: activeCategory ? activeCategory.actualExpenseCents : totals.expenseActualCents,
      planned: activeCategory ? activeCategory.plannedExpenseCents : totals.expensePlannedCents
    },
    {
      metric: "Saldo",
      actual: totals.balanceActualCents,
      planned: totals.balancePlannedCents
    }
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Plan vs Actual</CardTitle>
      </CardHeader>
      <CardContent className="h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
            <XAxis dataKey="metric" tick={{ fill: theme.axis }} stroke={theme.grid} />
            <YAxis tickFormatter={(value) => `${Math.round(value / 100)} zł`} tick={{ fill: theme.axis }} stroke={theme.grid} />
            <Tooltip
              formatter={(value: number) => money(value)}
              contentStyle={tooltipStyle}
              itemStyle={{ color: theme.tooltipText }}
              labelStyle={{ color: theme.axis }}
            />
            <Legend wrapperStyle={{ color: theme.legend }} />
            <Bar dataKey="actual" name="Actual" fill="#14b8a6" radius={[6, 6, 0, 0]} />
            <Bar dataKey="planned" name="Planned" fill="#6366f1" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
