import type { SelfCompetitionDto } from "@schedule/shared";
import { AlertTriangle, ArrowUp, Award, Medal, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

type Props = {
  data: SelfCompetitionDto;
};

export function SelfCompetitionCard({ data }: Props) {
  const ladder = data.ladder;
  const nextTier = data.nextLeague ? labelForLeague(data.nextLeague) : null;
  const progressValue = computeLeagueProgress(data);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Award className="h-5 w-5 text-amber-500" />
          Liga i progres
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-xl border border-border/70 bg-card/70 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs uppercase text-foreground/60">Aktualna liga</p>
            <Badge variant="accent">{labelForLeague(data.league)}</Badge>
          </div>
          <p className="mt-1 text-sm text-foreground/75">
            Zakres ligi: {data.currentLeagueMinPoints}
            {data.currentLeagueMaxPoints === null ? "+" : ` - ${data.currentLeagueMaxPoints}`} Punktów Stabilności
          </p>

          {nextTier ? (
            <>
              <Progress className="mt-3" value={progressValue} />
              <p className="mt-2 flex items-center gap-1 text-xs text-foreground/75">
                <ArrowUp className="h-3.5 w-3.5 text-emerald-600" />
                Do ligi {nextTier} brakuje: {data.pointsToNextLeague} Punktów Stabilności
              </p>
            </>
          ) : (
            <p className="mt-2 text-xs text-foreground/75">Najwyższa liga osiągnięta. Utrzymuj tempo.</p>
          )}
        </div>

        <div className="rounded-xl border border-border/70 bg-card/70 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs uppercase text-foreground/60">Strefa ryzyka</p>
            <Badge variant={data.inRiskZone ? "warning" : "success"}>
              {data.riskPeriodsUsed}/{data.riskPeriodsLimit}
            </Badge>
          </div>

          {data.inRiskZone ? (
            <div className="mt-2 space-y-1 text-xs">
              <p className="flex items-center gap-1 text-amber-600">
                <ShieldAlert className="h-3.5 w-3.5" />
                Jesteś w strefie ryzyka. Utrzymaj minimum {data.currentLeagueMinPoints} Punktów Stabilności.
              </p>
              {data.canDropOnNextEvaluation ? (
                <p className="flex items-center gap-1 text-rose-500">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Kolejny słaby okres może oznaczać spadek ligi.
                </p>
              ) : null}
            </div>
          ) : (
            <p className="mt-2 text-xs text-foreground/75">Poza strefą ryzyka. Obecnie liga jest bezpieczna.</p>
          )}
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <Tile label="Najlepszy tydzień" value={`${withSign(data.bestWeekDeltaBricks)} Punktów Stabilności`} />
          <Tile label="Najlepszy miesiąc" value={`${withSign(data.bestMonthDeltaBricks)} Punktów Stabilności`} />
          <Tile label="Najlepsza passa" value={`${data.bestPositiveRun} okresów`} />
          <Tile label="Obecna passa" value={`${data.currentPositiveRun} okresów`} />
        </div>

        <div className="space-y-2">
          <p className="text-xs uppercase text-foreground/60">Drabinka lig</p>
          <div className="space-y-1">
            {ladder.map((item) => {
              const isCurrent = item.tier === data.league;
              return (
                <div
                  key={item.tier}
                  className={cn(
                    "flex items-center justify-between rounded-lg border px-2 py-1 text-xs",
                    isCurrent ? "border-teal-400 bg-teal-500/10 text-teal-600" : "border-border/70 bg-card/60 text-foreground/75"
                  )}
                >
                  <span>{labelForLeague(item.tier)}</span>
                  <span>
                    {item.minPoints}
                    {item.maxPoints === null ? "+" : ` - ${item.maxPoints}`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-xs text-foreground/70">Rekord stabilności: {data.bestTotalBricks} Punktów Stabilności.</p>
      </CardContent>
    </Card>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/70 bg-card/60 p-2">
      <p className="text-xs uppercase text-foreground/60">{label}</p>
      <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-foreground">
        <Medal className="h-3.5 w-3.5 text-cyan-500" />
        {value}
      </p>
    </div>
  );
}

function labelForLeague(league: SelfCompetitionDto["league"]) {
  if (league === "PLATINUM") return "Platyna";
  if (league === "GOLD") return "Złoto";
  if (league === "SILVER") return "Srebro";
  return "Brąz";
}

function withSign(value: number) {
  return value > 0 ? `+${value}` : String(value);
}

function computeLeagueProgress(data: SelfCompetitionDto) {
  if (data.nextLeague === null) {
    return 100;
  }
  const currentRange = data.currentLeagueMaxPoints === null
    ? 1
    : Math.max(1, data.currentLeagueMaxPoints + 1 - data.currentLeagueMinPoints);
  const pointsInRange = Math.max(0, data.currentLeagueMaxPoints === null ? currentRange : data.currentLeagueMaxPoints + 1 - data.pointsToNextLeague - data.currentLeagueMinPoints);
  return Math.max(0, Math.min(100, Math.round((pointsInRange / currentRange) * 100)));
}
