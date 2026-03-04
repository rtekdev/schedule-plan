"use client";

import { useEffect, useMemo, useState } from "react";
import type { SimulationRequest, SimulationResponse } from "@schedule/shared";
import { SlidersHorizontal } from "lucide-react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { apiRequest, money } from "@/components/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { toastError } from "@/lib/toast";
import { useChartTheme } from "@/components/dashboard/use-chart-theme";

const defaultPayload: SimulationRequest = {
  horizonMonths: 6,
  incomeDeltaPct: 0,
  variableExpenseDeltaPct: 0,
  recurringExpenseDeltaPct: 0,
  oneOffIncomeCents: 0,
  oneOffExpenseCents: 0
};

export function WhatIfSimulator() {
  const [payload, setPayload] = useState<SimulationRequest>(defaultPayload);
  const [result, setResult] = useState<SimulationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const theme = useChartTheme();

  async function calculate(next: SimulationRequest) {
    try {
      setLoading(true);
      const data = await apiRequest<SimulationResponse>("/dashboard/simulate", {
        method: "POST",
        body: JSON.stringify(next)
      });
      setResult(data);
    } catch (error) {
      toastError(error instanceof Error ? error.message : "Nie udało się przeliczyć symulatora");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void calculate(defaultPayload);
  }, []);

  const chartData = useMemo(
    () => result?.series.map((item) => ({ ...item, label: item.yearMonth })) ?? [],
    [result]
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5 text-cyan-500" />
          What-If Symulator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">
              Horyzont
            </label>
            <Select
              value={payload.horizonMonths}
              onChange={(event) =>
                setPayload((current) => ({
                  ...current,
                  horizonMonths: Number(event.target.value) as 3 | 6 | 12
                }))
              }
            >
              <option value={3}>3 miesiące</option>
              <option value={6}>6 miesięcy</option>
              <option value={12}>12 miesięcy</option>
            </Select>
          </div>
          <NumberDeltaInput
            label="Przychód %"
            value={payload.incomeDeltaPct}
            onChange={(value) => setPayload((current) => ({ ...current, incomeDeltaPct: value }))}
          />
          <NumberDeltaInput
            label="Wydatki zmienne %"
            value={payload.variableExpenseDeltaPct}
            onChange={(value) => setPayload((current) => ({ ...current, variableExpenseDeltaPct: value }))}
          />
          <NumberDeltaInput
            label="Opłaty stałe %"
            value={payload.recurringExpenseDeltaPct}
            onChange={(value) => setPayload((current) => ({ ...current, recurringExpenseDeltaPct: value }))}
          />
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">
              One-off przychód (PLN)
            </label>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={payload.oneOffIncomeCents / 100}
              onChange={(event) =>
                setPayload((current) => ({
                  ...current,
                  oneOffIncomeCents: Math.max(0, Math.round(Number(event.target.value) * 100))
                }))
              }
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">
              One-off wydatek (PLN)
            </label>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={payload.oneOffExpenseCents / 100}
              onChange={(event) =>
                setPayload((current) => ({
                  ...current,
                  oneOffExpenseCents: Math.max(0, Math.round(Number(event.target.value) * 100))
                }))
              }
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button variant="secondary" disabled={loading} onClick={() => void calculate(payload)}>
            {loading ? "Przeliczanie..." : "Przelicz symulację"}
          </Button>
        </div>

        {result ? (
          <>
            <div className="grid gap-2 md:grid-cols-3">
              <StatChip label="Suma przychodów" value={money(result.totals.incomeCents)} />
              <StatChip
                label="Suma wydatków"
                value={money(result.totals.variableExpenseCents + result.totals.recurringExpenseCents)}
              />
              <StatChip label="Saldo horyzontu" value={money(result.totals.balanceCents)} />
            </div>

            <div className="h-[240px] rounded-xl border border-border/70 bg-card/70 p-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <XAxis dataKey="label" stroke={theme.grid} tick={{ fill: theme.axis, fontSize: 12 }} />
                  <YAxis
                    stroke={theme.grid}
                    tick={{ fill: theme.axis, fontSize: 12 }}
                    tickFormatter={(value) => `${Math.round(value / 100)} zł`}
                  />
                  <Tooltip
                    formatter={(value: number) => money(value)}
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
                    dataKey="projectedBalanceCents"
                    stroke="#14b8a6"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                    name="Saldo projekcji"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}

function NumberDeltaInput({
  label,
  value,
  onChange
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-foreground/65">{label}</label>
      <Input
        type="number"
        min={-100}
        max={500}
        step={1}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

function StatChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border/70 bg-card/70 p-2">
      <p className="text-xs uppercase text-foreground/60">{label}</p>
      <p className="font-semibold text-foreground">{value}</p>
    </div>
  );
}
