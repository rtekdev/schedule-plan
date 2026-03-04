"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { hasAccessToken, refreshAccessToken } from "@/components/api";
import { Hero } from "@/components/marketing/hero";
import { TopNav } from "@/components/marketing/top-nav";
import { FeaturesSection } from "@/components/marketing/sections/features-section";
import { RoadmapSection } from "@/components/marketing/sections/roadmap-section";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    const sessionNow = hasAccessToken();
    setHasSession(sessionNow);
    if (!sessionNow) {
      void refreshAccessToken().then((token) => {
        if (token) {
          setHasSession(true);
        }
      });
    }
  }, []);

  return (
    <main className="marketing-shell min-h-screen px-4 pb-10">
      <TopNav hasSession={hasSession} />

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
        <Hero hasSession={hasSession} />

        <FeaturesSection />
        <RoadmapSection />
        <section id="co-nas-wyroznia" className="premium-panel scroll-mt-28 p-6 md:p-7">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-teal-600 dark:text-teal-300">
            <Sparkles className="h-3.5 w-3.5" /> Co nas wyróżnia
          </p>
          <h2 className="mt-2 font-display text-2xl font-semibold text-foreground md:text-3xl">
            Krótko: Saldia łączy premium design z praktyczną analityką i podejściem local-first.
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-foreground/76 md:text-base">
            Jeśli chcesz zobaczyć pełny obraz wartości produktu, przejdź do dedykowanej strony wyróżników.
          </p>
          <div className="mt-4">
            <Link href="/co-nas-wyroznia">
              <Button variant="outline">
                Zobacz wszystkie wyróżniki <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </section>

        <footer className="premium-panel flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-foreground/70">
              <Sparkles className="h-3.5 w-3.5 text-teal-500" /> Saldia
            </p>
            <p className="mt-2 font-display text-2xl font-semibold text-foreground">Gotowy, żeby przejąć kontrolę nad budżetem?</p>
            <p className="mt-1 text-sm text-foreground/75">Załóż konto i uruchom panel w kilka minut.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/konto?tryb=logowanie">
              <Button variant="outline">Zaloguj</Button>
            </Link>
            <Link href="/konto?tryb=rejestracja">
              <Button>
                Załóż konto <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
