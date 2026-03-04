import Link from "next/link";
import type { DashboardTotals } from "@schedule/shared";
import { FlaskConical, ArrowRight } from "lucide-react";
import { money } from "@/components/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type Props = {
  totals: DashboardTotals;
};

export function SimulatorsPreviewPanel({ totals }: Props) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-cyan-500" />
            Symulatory
          </span>
          <Badge variant="accent">What-if + procent składany</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="rounded-xl border border-border/70 bg-card/65 p-3">
          <p className="mb-1 text-sm font-medium text-foreground">Bieżące saldo actual</p>
          <p className="text-lg font-semibold text-foreground">{money(totals.balanceActualCents)}</p>
          <p className="mt-1 text-xs text-foreground/65">
            Przetestuj wpływ zmian procentowych i dodatkowo policz wartość kapitału przy procencie składanym.
          </p>
        </div>

        <Link href="/panel/symulatory">
          <Button variant="outline" className="w-full justify-between">
            Otwórz pełne symulatory
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}
