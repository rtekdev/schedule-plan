"use client";

import { useCallback, useEffect, useState } from "react";
import type { DashboardAnalyticsResponse, GoalPeriodType, GoalsHistoryItem } from "@schedule/shared";
import Link from "next/link";
import { ArrowLeft, BrickWall, RefreshCw, Target } from "lucide-react";
import { apiRequest, money } from "@/components/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InsightsPanel } from "@/components/dashboard/insights-panel";
import { Skeleton } from "@/components/ui/skeleton";
import { toastError, toastSuccess } from "@/lib/toast";
import { FoundationCard } from "@/components/dashboard/foundation-card";
import { ChallengePackCard } from "@/components/dashboard/challenge-pack-card";
import { ProfileLevelCard } from "@/components/dashboard/profile-level-card";
import { SelfCompetitionCard } from "@/components/dashboard/self-competition-card";

const today = new Date().toISOString().slice(0, 10);

export default function GoalsPage() {
  const [anchorDate, setAnchorDate] = useState(today);
  const [analytics, setAnalytics] = useState<DashboardAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [savingGoal, setSavingGoal] = useState(false);
  const [history, setHistory] = useState<GoalsHistoryItem[]>([]);

  const loadGoals = useCallback(async () => {
    try {
      setLoading(true);
      const query = new URLSearchParams({
        period: "MONTH",
        statusMode: "ACTUAL",
        anchorDate,
        includeInsights: "true"
      });
      const [analyticsData, historyData] = await Promise.all([
        apiRequest<DashboardAnalyticsResponse>(`/dashboard/analytics?${query.toString()}`),
        apiRequest<GoalsHistoryItem[]>("/goals/history?limit=12")
      ]);
      setAnalytics(analyticsData);
      setHistory(historyData);
    } catch (error) {
      toastError(error instanceof Error ? error.message : "Nie udało się pobrać Areny celów");
    } finally {
      setLoading(false);
    }
  }, [anchorDate]);

  useEffect(() => {
    void loadGoals();
  }, [loadGoals]);

  async function saveGoalTarget(periodType: GoalPeriodType, targetCents: number | null) {
    try {
      setSavingGoal(true);
      await apiRequest("/goals/settings", {
        method: "PATCH",
        body: JSON.stringify(
          periodType === "WEEK" ? { weeklyTargetCents: targetCents } : { monthlyTargetCents: targetCents }
        )
      });
      toastSuccess("Cel wyzwania został zapisany.");
      await loadGoals();
    } catch (error) {
      toastError(error instanceof Error ? error.message : "Nie udało się zapisać celu.");
    } finally {
      setSavingGoal(false);
    }
  }

  async function refreshChallenges() {
    try {
      await apiRequest("/goals/challenges/refresh", {
        method: "POST",
        body: JSON.stringify({ anchorDate })
      });
      toastSuccess("Pakiet wyzwań został odświeżony.");
      await loadGoals();
    } catch (error) {
      toastError(error instanceof Error ? error.message : "Nie udało się odświeżyć wyzwań.");
    }
  }

  return (
    <div className="space-y-5 md:space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <BrickWall className="h-5 w-5 text-amber-500" />
              Arena Stabilności
            </span>
            <Link href="/panel">
              <Button size="sm" variant="outline">
                <ArrowLeft className="mr-1 h-4 w-4" /> Dashboard
              </Button>
            </Link>
          </CardTitle>
          <p className="text-sm text-foreground/75">
            Buduj stabilność finansową Punktami Stabilności, realizuj wyzwania i awansuj w ligach.
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-1">
              <label className="block text-xs font-medium uppercase tracking-wide text-foreground/65">Data odniesienia</label>
              <Input type="date" value={anchorDate} onChange={(event) => setAnchorDate(event.target.value)} />
            </div>
            <Button variant="secondary" onClick={() => void loadGoals()} disabled={loading}>
              <RefreshCw className="mr-1 h-4 w-4" />
              {loading ? "Odświeżanie..." : "Odśwież Arenę"}
            </Button>
            <Button variant="outline" onClick={() => void refreshChallenges()}>
              Odśwież wyzwania
            </Button>
            <Button variant="ghost" onClick={() => setAnchorDate(today)}>Dziś</Button>
          </div>
        </CardContent>
      </Card>

      {loading || !analytics ? (
        <div className="space-y-4">
          <div className="grid gap-4 xl:grid-cols-2">
            <Skeleton className="h-[300px]" />
            <Skeleton className="h-[300px]" />
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <Skeleton className="h-[320px]" />
            <Skeleton className="h-[320px]" />
          </div>
        </div>
      ) : (
        <>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Target className="h-4 w-4 text-teal-500" /> Cele bazowe wyzwań
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 md:grid-cols-2">
                <GoalInput
                  label="Cel tygodniowy"
                  valueCents={analytics.goalArena.settings.weeklyTargetCents}
                  saving={savingGoal}
                  onSave={(value) => saveGoalTarget("WEEK", value)}
                />
                <GoalInput
                  label="Cel miesięczny"
                  valueCents={analytics.goalArena.settings.monthlyTargetCents}
                  saving={savingGoal}
                  onSave={(value) => saveGoalTarget("MONTH", value)}
                />
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 xl:grid-cols-2">
            <FoundationCard foundation={analytics.goalArena.foundation} />
            <ProfileLevelCard profile={analytics.goalArena.profile} badges={analytics.goalArena.badges} />
          </div>

          <SelfCompetitionCard data={analytics.goalArena.selfCompetition} />

          <div className="grid gap-4 xl:grid-cols-2">
            <ChallengePackCard title="Wyzwania tygodniowe" challenges={analytics.goalArena.challengesSummary.weekly} />
            <ChallengePackCard title="Wyzwania miesięczne" challenges={analytics.goalArena.challengesSummary.monthly} />
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Historia zdarzeń</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {history.length === 0 ? (
                <p className="text-sm text-foreground/70">Brak historii.</p>
              ) : (
                history.map((item) => (
                  <div key={item.id} className="rounded-xl border border-border/70 bg-card/60 px-3 py-2 text-sm">
                    <span className="font-medium text-foreground/85">{item.eventType}</span>
                    <span className="ml-2 text-foreground/70">{item.periodKey ?? "-"}</span>
                    <span className="ml-2 text-emerald-600">{item.deltaBricks >= 0 ? `+${item.deltaBricks}` : item.deltaBricks} Punktów Stabilności</span>
                    <span className="ml-2 text-amber-600">{item.deltaXp >= 0 ? `+${item.deltaXp}` : item.deltaXp} XP</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <InsightsPanel insights={analytics.insights} />
        </>
      )}
    </div>
  );
}

function GoalInput({
  label,
  valueCents,
  saving,
  onSave
}: {
  label: string;
  valueCents: number | null;
  saving: boolean;
  onSave: (next: number | null) => Promise<void>;
}) {
  const [draft, setDraft] = useState(valueCents ? String(valueCents / 100) : "");

  useEffect(() => {
    setDraft(valueCents ? String(valueCents / 100) : "");
  }, [valueCents]);

  return (
    <div className="rounded-xl border border-border/70 bg-card/70 p-3">
      <p className="text-sm font-medium text-foreground">{label}</p>
      <p className="mt-1 text-xs text-foreground/65">Aktualnie: {money(valueCents ?? 0)}</p>
      <div className="mt-2 flex gap-2">
        <Input
          type="number"
          min="0"
          step="0.01"
          value={draft}
          placeholder="0.00"
          onChange={(event) => setDraft(event.target.value)}
        />
        <Button
          variant="secondary"
          disabled={saving}
          onClick={async () => {
            const parsed = draft.trim() === "" ? null : Math.max(0, Math.round(Number(draft) * 100));
            await onSave(parsed);
          }}
        >
          Zapisz
        </Button>
      </div>
    </div>
  );
}
