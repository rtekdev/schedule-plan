"use client";

import type { DashboardPeriod, DashboardStatusMode } from "@schedule/shared";
import { CalendarClock, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type Props = {
  period: DashboardPeriod;
  statusMode: DashboardStatusMode;
  label: string;
  onPeriodChange: (period: DashboardPeriod) => void;
  onStatusModeChange: (statusMode: DashboardStatusMode) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
};

const periods: DashboardPeriod[] = ["WEEK", "MONTH", "YEAR"];
const statusModes: DashboardStatusMode[] = ["ACTUAL", "PLANNED", "COMPARE"];

const periodLabel: Record<DashboardPeriod, string> = {
  WEEK: "Tydzień",
  MONTH: "Miesiąc",
  YEAR: "Rok"
};

const statusLabel: Record<DashboardStatusMode, string> = {
  ACTUAL: "Actual",
  PLANNED: "Planned",
  COMPARE: "Compare"
};

export function DashboardControls(props: Props) {
  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center gap-2.5">
        {periods.map((item) => (
          <Button
            key={item}
            size="sm"
            variant={props.period === item ? "secondary" : "outline"}
            onClick={() => props.onPeriodChange(item)}
          >
            {periodLabel[item]}
          </Button>
        ))}

        <div className="mx-2 hidden h-6 w-px bg-border md:block" />

        {statusModes.map((item) => (
          <Button
            key={item}
            size="sm"
            variant={props.statusMode === item ? "default" : "outline"}
            onClick={() => props.onStatusModeChange(item)}
          >
            {statusLabel[item]}
          </Button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <Badge variant="accent"><CalendarClock className="mr-1 h-3.5 w-3.5" /> {props.label}</Badge>
        <Button size="sm" variant="outline" onClick={props.onPrev}><ChevronLeft className="h-4 w-4" /> Poprzedni</Button>
        <Button size="sm" variant="outline" onClick={props.onNext}>Następny <ChevronRight className="h-4 w-4" /></Button>
        <Button size="sm" variant="ghost" onClick={props.onToday}><RotateCcw className="mr-1 h-4 w-4" /> Dziś</Button>
      </div>
    </div>
  );
}
