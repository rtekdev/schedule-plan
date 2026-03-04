import type { ChallengeInstanceDto } from "@schedule/shared";
import { Flag, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Props = {
  title: string;
  challenges: ChallengeInstanceDto[];
};

export function ChallengePackCard({ title, challenges }: Props) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Flag className="h-4 w-4 text-cyan-500" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {challenges.length === 0 ? (
          <p className="text-sm text-foreground/70">Brak wyzwań w tym pakiecie.</p>
        ) : (
          challenges.map((challenge) => (
            <div key={challenge.id} className="rounded-xl border border-border/70 bg-card/70 p-3">
              <div className="mb-1 flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-foreground">{challenge.title}</p>
                <Badge variant={variantForStatus(challenge.status)}>{labelForStatus(challenge.status)}</Badge>
              </div>
              <p className="text-xs text-foreground/70">{challenge.description}</p>
              <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                <span className="text-foreground/70">Postęp: {challenge.actualValue} / {challenge.targetValue}</span>
                <span className="flex items-center gap-1 text-amber-600">
                  <Trophy className="h-3.5 w-3.5" /> +{challenge.xpReward} XP
                </span>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

function variantForStatus(status: ChallengeInstanceDto["status"]): "default" | "success" | "warning" | "accent" {
  if (status === "COMPLETED") return "success";
  if (status === "FAILED" || status === "EXPIRED") return "warning";
  return "accent";
}

function labelForStatus(status: ChallengeInstanceDto["status"]) {
  if (status === "COMPLETED") return "Ukończone";
  if (status === "FAILED") return "Nieudane";
  if (status === "EXPIRED") return "Wygasłe";
  return "Aktywne";
}
