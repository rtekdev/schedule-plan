import type { Metadata } from "next";
import Image from "next/image";
import { ChartSpline, Sparkles } from "lucide-react";
import { Nav } from "@/components/nav";
import { PanelAuthGate } from "@/components/auth/panel-auth-gate";
import { RecurringReviewModal } from "@/components/recurring/recurring-review-modal";
import { APP_NAME, APP_SUBTITLE, APP_TAGLINE, getDailyInsight } from "@/lib/brand";

export const metadata: Metadata = {
  title: {
    default: "Panel",
    template: "%s"
  }
};

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  const dailyInsight = getDailyInsight();

  return (
    <PanelAuthGate>
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4 md:p-8">
        <header className="premium-panel overflow-hidden p-6 md:p-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-teal-700 dark:bg-teal-500/20 dark:text-teal-200">
                <ChartSpline className="h-3.5 w-3.5" /> {APP_TAGLINE}
              </p>
              <h1 className="font-display text-3xl font-semibold text-foreground md:text-4xl">
                <span className="inline-flex items-center gap-3">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-border/80 bg-card/85 shadow-soft">
                    <Image src="/icon.png" alt={`${APP_NAME} icon`} width={36} height={36} />
                  </span>
                  {APP_NAME}
                </span>
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-foreground/80 md:text-base">{APP_SUBTITLE}</p>
            </div>
            <div className="max-w-xs rounded-xl border border-border/70 bg-card/80 px-4 py-3 text-sm text-foreground/85 shadow-soft">
              <p className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-teal-600 dark:text-teal-300">
                <Sparkles className="h-3.5 w-3.5" /> Ciekawostka dnia
              </p>
              <p className="mt-1 font-semibold text-foreground">{dailyInsight.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-foreground/75">{dailyInsight.description}</p>
            </div>
          </div>
        </header>

        <Nav />

        <section className="animate-fade-up">{children}</section>
      </main>

      <RecurringReviewModal />
    </PanelAuthGate>
  );
}
