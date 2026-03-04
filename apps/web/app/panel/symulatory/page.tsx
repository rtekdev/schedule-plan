"use client";

import Link from "next/link";
import { ArrowLeft, FlaskConical } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { WhatIfSimulator } from "@/components/dashboard/what-if-simulator";
import { CompoundInterestSimulator } from "@/components/dashboard/compound-interest-simulator";

export default function SimulatorsPage() {
  return (
    <div className="space-y-5 md:space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-cyan-500" />
              Symulatory finansowe
            </span>
            <Link href="/panel">
              <Button size="sm" variant="outline">
                <ArrowLeft className="mr-1 h-4 w-4" /> Dashboard
              </Button>
            </Link>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-foreground/75">
            Sekcja testowa do modelowania przyszłości: scenariusze what-if i kapitał oparty o procent składany.
          </p>
        </CardContent>
      </Card>

      <WhatIfSimulator />
      <CompoundInterestSimulator />
    </div>
  );
}
