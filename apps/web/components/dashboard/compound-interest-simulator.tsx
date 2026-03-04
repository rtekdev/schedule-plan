"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { TrendingUp } from "lucide-react";
import { money } from "@/components/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useChartTheme } from "@/components/dashboard/use-chart-theme";

type ProjectionPoint = {
  year: number;
  balanceCents: number;
};

export function CompoundInterestSimulator() {
  const [initialCapitalPln, setInitialCapitalPln] = useState(10000);
  const [monthlyContributionPln, setMonthlyContributionPln] = useState(500);
  const [annualRatePct, setAnnualRatePct] = useState(8);
  const [years, setYears] = useState(10);
  const theme = useChartTheme();

  const projection = useMemo(() => {
    const initialCents = Math.max(0, Math.round(initialCapitalPln * 100));
    const monthlyContributionCents = Math.max(0, Math.round(monthlyContributionPln * 100));
    const months = Math.max(1, Math.round(years * 12));
    const monthlyRate = annualRatePct / 100 / 12;

    let balance = initialCents;
    let totalContributions = initialCents;

    const series: ProjectionPoint[] = [];

    for (let month = 1; month <= months; month += 1) {
      balance = Math.round(balance * (1 + monthlyRate));
      balance += monthlyContributionCents;
      totalContributions += monthlyContributionCents;

      if (month % 12 === 0 || month === months) {
        series.push({
          year: Math.ceil(month / 12),
          balanceCents: balance
        });
      }
    }

    return {
      finalBalanceCents: balance,
      contributionsCents: totalContributions,
      interestCents: balance - totalContributions,
      series
    };
  }, [annualRatePct, initialCapitalPln, monthlyContributionPln, years]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-emerald-500" />
          Symulator procentu składanego
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Kapitał początkowy (PLN)">
            <Input
              type="number"
              min={0}
              step="100"
              value={initialCapitalPln}
              onChange={(event) => setInitialCapitalPln(Number(event.target.value))}
            />
          </Field>

          <Field label="Dopłata miesięczna (PLN)">
            <Input
              type="number"
              min={0}
              step="50"
              value={monthlyContributionPln}
              onChange={(event) => setMonthlyContributionPln(Number(event.target.value))}
            />
          </Field>

          <Field label="Średnia stopa roczna (%)">
            <Input
              type="number"
              min={0}
              max={100}
              step="0.1"
              value={annualRatePct}
              onChange={(event) => setAnnualRatePct(Number(event.target.value))}
            />
          </Field>

          <Field label="Horyzont (lata)">
            <Input
              type="number"
              min={1}
              max={50}
              step={1}
              value={years}
              onChange={(event) => setYears(Number(event.target.value))}
            />
          </Field>
        </div>

        <div className="grid gap-2 md:grid-cols-3">
          <Stat title="Wartość końcowa" value={money(projection.finalBalanceCents)} />
          <Stat title="Wpłacony kapitał" value={money(projection.contributionsCents)} />
          <Stat title="Wypracowany zysk" value={money(projection.interestCents)} />
        </div>

        <div className="h-[240px] rounded-xl border border-border/70 bg-card/70 p-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={projection.series}>
              <XAxis dataKey="year" stroke={theme.grid} tick={{ fill: theme.axis, fontSize: 12 }} />
              <YAxis
                stroke={theme.grid}
                tick={{ fill: theme.axis, fontSize: 12 }}
                tickFormatter={(value) => `${Math.round(value / 100)} zł`}
              />
              <Tooltip
                formatter={(value: number) => money(value)}
                labelFormatter={(label) => `Rok ${label}`}
                contentStyle={{
                  background: theme.tooltipBg,
                  border: `1px solid ${theme.tooltipBorder}`,
                  borderRadius: "12px",
                  color: theme.tooltipText
                }}
                itemStyle={{ color: theme.tooltipText }}
                labelStyle={{ color: theme.axis }}
              />
              <Line
                type="monotone"
                dataKey="balanceCents"
                stroke="#10b981"
                strokeWidth={2.5}
                dot={{ r: 3 }}
                name="Kapitał"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">{label}</label>
      {children}
    </div>
  );
}

function Stat({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/70 bg-card/65 p-3">
      <p className="text-xs uppercase text-foreground/60">{title}</p>
      <p className="text-lg font-semibold text-foreground">{value}</p>
    </div>
  );
}
