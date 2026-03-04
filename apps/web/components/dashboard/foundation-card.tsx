import type { FoundationPayload } from "@schedule/shared";
import { BrickWall, TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Props = {
  foundation: FoundationPayload;
};

export function FoundationCard({ foundation }: Props) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <BrickWall className="h-5 w-5 text-amber-500" />
            Punkty Stabilności
          </span>
          <Badge variant={foundation.totalLastDelta >= 0 ? "success" : "warning"}>
            {foundation.totalLastDelta >= 0 ? "Stabilny" : "Wymaga uwagi"}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Tile label="Tygodniowe" value={foundation.weeklyBricks} delta={foundation.weeklyLastDelta} />
          <Tile label="Miesięczne" value={foundation.monthlyBricks} delta={foundation.monthlyLastDelta} />
          <Tile label="Łącznie" value={foundation.totalBricks} delta={foundation.totalLastDelta} />
        </div>

        <div className="space-y-2">
          <p className="text-xs uppercase text-foreground/60">Ostatnie zmiany stabilności</p>
          <div className="space-y-2">
            {foundation.recentChanges.slice(0, 6).map((item) => (
              <div key={`${item.periodKey}-${item.createdAt}`} className="rounded-xl border border-border/70 bg-card/60 p-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-foreground/80">{item.label}</span>
                  <span className={cn("font-semibold", item.deltaBricks >= 0 ? "text-emerald-600" : "text-rose-500")}>
                    {item.deltaBricks >= 0 ? `+${item.deltaBricks}` : item.deltaBricks} Punktów Stabilności
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function Tile({
  label,
  value,
  delta
}: {
  label: string;
  value: number;
  delta: number;
}) {
  return (
    <div className="rounded-xl border border-border/70 bg-card/70 p-3">
      <p className="text-xs uppercase text-foreground/60">{label}</p>
      <p className="mt-1 text-xl font-semibold text-foreground">{value}</p>
      <p className={cn("mt-1 flex items-center gap-1 text-xs", delta >= 0 ? "text-emerald-600" : "text-rose-500")}>
        {delta >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
        {delta >= 0 ? `+${delta}` : delta}
      </p>
    </div>
  );
}
