"use client";

import { useState } from "react";
import type { DashboardInsight } from "@schedule/shared";
import { AlertTriangle, CircleAlert, Lightbulb, Siren } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type Props = {
  insights: DashboardInsight[];
};

function severityMeta(severity: DashboardInsight["severity"]) {
  if (severity === "HIGH") {
    return {
      icon: Siren,
      className: "text-rose-500",
      badge: "danger" as const,
      label: "Wysoki"
    };
  }
  if (severity === "MEDIUM") {
    return {
      icon: AlertTriangle,
      className: "text-amber-500",
      badge: "warning" as const,
      label: "Średni"
    };
  }
  return {
    icon: CircleAlert,
    className: "text-cyan-500",
    badge: "accent" as const,
    label: "Niski"
  };
}

export function InsightsPanel({ insights }: Props) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle className="flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-teal-500" />
          Insights Engine
        </CardTitle>
        <Badge variant="accent">Top {Math.min(insights.length, 3)}</Badge>
      </CardHeader>
      <CardContent className="space-y-3">
        {insights.length === 0 ? (
          <p className="text-sm text-foreground/70">
            Brak krytycznych insightów dla bieżącego okresu.
          </p>
        ) : (
          insights.map((insight) => {
            const meta = severityMeta(insight.severity);
            const Icon = meta.icon;
            const isOpen = expanded[insight.id] ?? false;

            return (
              <div key={insight.id} className="rounded-xl border border-border bg-card/75 p-3">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    <Icon className={`mt-0.5 h-4 w-4 ${meta.className}`} />
                    <div>
                      <p className="font-medium text-foreground">{insight.title}</p>
                      <p className="text-sm text-foreground/70">{insight.description}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Badge variant={meta.badge}>{meta.label}</Badge>
                    <Badge variant="default">{insight.score}/100</Badge>
                  </div>
                </div>

                <ul className="list-disc space-y-1 pl-5 text-sm text-foreground/75">
                  {insight.actions.map((action) => (
                    <li key={action}>{action}</li>
                  ))}
                </ul>

                <div className="mt-2 flex justify-end">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setExpanded((current) => ({ ...current, [insight.id]: !isOpen }))}
                  >
                    {isOpen ? "Ukryj szczegóły" : "Pokaż szczegóły"}
                  </Button>
                </div>

                {isOpen ? (
                  <div className="mt-2 overflow-x-auto rounded-lg border border-border/80 bg-muted/40 p-2">
                    <table className="w-full text-xs">
                      <tbody>
                        {Object.entries(insight.metrics).map(([key, value]) => (
                          <tr key={key} className="border-b border-border/60 last:border-b-0">
                            <td className="py-1 pr-2 font-medium text-foreground/75">{key}</td>
                            <td className="py-1 text-right text-foreground/80">{String(value)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
