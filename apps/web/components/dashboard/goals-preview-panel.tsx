import Link from "next/link";
import type { ComponentType } from "react";
import type { GoalArenaResponse } from "@schedule/shared";
import { ArrowRight, Award, BrickWall, Flag, Trophy } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type Props = {
  arena: GoalArenaResponse;
};

export function GoalsPreviewPanel({ arena }: Props) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <BrickWall className="h-5 w-5 text-amber-500" />
            Stabilność i wyzwania
          </span>
          <Badge variant="accent">Podgląd</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Tile label="Punkty Stabilności" value={String(arena.foundation.totalBricks)} icon={BrickWall} />
        <Tile label="Liga" value={leagueLabel(arena.selfCompetition.league)} icon={Award} />
        <Tile label="Poziom" value={`${arena.profile.level} · ${arena.profile.totalXp} XP`} icon={Trophy} />
        <Tile
          label="Aktywne wyzwania"
          value={String(arena.challengesSummary.activeCount)}
          icon={Flag}
        />

        <div className="pt-1">
          <Link href="/panel/cele">
            <Button variant="outline" className="w-full justify-between">
              Otwórz Arenę celów
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

function Tile({
  label,
  value,
  icon: Icon
}: {
  label: string;
  value: string;
  icon: ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-xl border border-border/70 bg-card/65 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <Icon className="h-4 w-4 text-foreground/70" />
      </div>
      <p className="text-sm text-foreground/80">{value}</p>
    </div>
  );
}

function leagueLabel(league: GoalArenaResponse["selfCompetition"]["league"]) {
  if (league === "PLATINUM") return "Platyna";
  if (league === "GOLD") return "Złoto";
  if (league === "SILVER") return "Srebro";
  return "Brąz";
}
