"use client";

import type { DashboardStatusMode, DashboardTrendPoint } from "@schedule/shared";
import {
  Area,
  AreaChart,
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
  series: DashboardTrendPoint[];
  statusMode: DashboardStatusMode;
};

export function TrendChart({ series, statusMode }: Props) {
  const theme = useChartTheme();
  const tooltipStyle = {
    background: theme.tooltipBg,
    border: `1px solid ${theme.tooltipBorder}`,
    borderRadius: "12px",
    color: theme.tooltipText
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Trend: przychody, wydatki i saldo</CardTitle>
      </CardHeader>
      <CardContent className="h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series}>
            <CartesianGrid strokeDasharray="3 3" stroke={theme.grid} />
            <XAxis dataKey="label" tick={{ fontSize: 12, fill: theme.axis }} stroke={theme.grid} />
            <YAxis tickFormatter={(value) => `${Math.round(value / 100)} zł`} tick={{ fontSize: 12, fill: theme.axis }} stroke={theme.grid} />
            <Tooltip
              formatter={(value: number) => money(value)}
              contentStyle={tooltipStyle}
              itemStyle={{ color: theme.tooltipText }}
              labelStyle={{ color: theme.axis }}
            />
            <Legend wrapperStyle={{ color: theme.legend }} />
            {statusMode !== "PLANNED" ? (
              <>
                <Area type="monotone" dataKey="incomeActualCents" name="Przychód actual" fillOpacity={0.2} fill="#10b981" stroke="#059669" />
                <Area type="monotone" dataKey="expenseActualCents" name="Wydatek actual" fillOpacity={0.2} fill="#f59e0b" stroke="#d97706" />
                <Area type="monotone" dataKey="balanceActualCents" name="Saldo actual" fillOpacity={0.2} fill="#14b8a6" stroke="#0f766e" />
              </>
            ) : null}
            {statusMode !== "ACTUAL" ? (
              <>
                <Area type="monotone" dataKey="incomePlannedCents" name="Przychód planned" fillOpacity={0.15} fill="#60a5fa" stroke="#2563eb" />
                <Area type="monotone" dataKey="expensePlannedCents" name="Wydatek planned" fillOpacity={0.15} fill="#f472b6" stroke="#db2777" />
                <Area type="monotone" dataKey="balancePlannedCents" name="Saldo planned" fillOpacity={0.15} fill="#818cf8" stroke="#4f46e5" />
              </>
            ) : null}
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
