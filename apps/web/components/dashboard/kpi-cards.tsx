"use client";

import type { DashboardStatusMode, DashboardTotals } from "@schedule/shared";
import { Coins, HandCoins, Wallet } from "lucide-react";
import { motion } from "framer-motion";
import { money } from "@/components/api";
import { Card, CardTitle } from "@/components/ui/card";

type Props = {
  totals: DashboardTotals;
  statusMode: DashboardStatusMode;
};

export function KpiCards({ totals, statusMode }: Props) {
  const income = statusMode === "PLANNED" ? totals.incomePlannedCents : totals.incomeActualCents;
  const expense = statusMode === "PLANNED" ? totals.expensePlannedCents : totals.expenseActualCents;
  const balance = statusMode === "PLANNED" ? totals.balancePlannedCents : totals.balanceActualCents;
  const compareDelta = totals.balanceActualCents - totals.balancePlannedCents;

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="h-full">
        <Card className="metric-card flex h-full min-h-[132px] flex-col justify-between">
          <CardTitle className="mb-2 flex items-center gap-2 text-base"><Wallet className="h-4 w-4 text-teal-600" /> Saldo</CardTitle>
          <p className="text-2xl font-semibold text-foreground">{money(balance)}</p>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="h-full">
        <Card className="metric-card flex h-full min-h-[132px] flex-col justify-between">
          <CardTitle className="mb-2 flex items-center gap-2 text-base"><HandCoins className="h-4 w-4 text-emerald-600" /> Przychody</CardTitle>
          <p className="text-2xl font-semibold text-foreground">{money(income)}</p>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="h-full">
        <Card className="metric-card flex h-full min-h-[132px] flex-col justify-between">
          <CardTitle className="mb-2 flex items-center gap-2 text-base"><Coins className="h-4 w-4 text-amber-500" /> Wydatki</CardTitle>
          <p className="text-2xl font-semibold text-foreground">{money(expense)}</p>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="h-full">
        <Card className="metric-card flex h-full min-h-[132px] flex-col justify-between">
          <CardTitle className="mb-2 flex items-center gap-2 text-base"><Coins className="h-4 w-4 text-cyan-600" /> Plan vs Actual</CardTitle>
          <p className="text-2xl font-semibold text-foreground">{money(compareDelta)}</p>
        </Card>
      </motion.div>
    </div>
  );
}
