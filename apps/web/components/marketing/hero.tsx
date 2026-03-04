"use client";

import Link from "next/link";
import { BadgeCheck, ChartSpline, Sparkles, Stars, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { APP_SUBTITLE } from "@/lib/brand";

type HeroProps = {
  hasSession: boolean;
};

const previewCards = [
  {
    title: "Plan vs Actual",
    text: "Porównuj planowane i rzeczywiste przepływy w jednym miejscu.",
    icon: ChartSpline
  },
  {
    title: "Wyzwania i liga",
    text: "Buduj tempo finansowe i utrzymuj stabilność bez chaosu.",
    icon: TrendingUp
  },
  {
    title: "Raport PDF 1 klik",
    text: "Generuj profesjonalny raport miesięczny gotowy do archiwizacji.",
    icon: BadgeCheck
  }
] as const;

export function Hero({ hasSession }: HeroProps) {
  return (
    <section className="grid gap-8 pb-6 pt-4 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="space-y-5"
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/70 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-foreground/80">
          <Sparkles className="h-3.5 w-3.5 text-teal-500" /> Premium local-first UX
        </span>
        <h1 className="max-w-3xl font-display text-4xl font-semibold leading-tight tracking-tight text-foreground md:text-6xl">
          Kontroluj budżet domowy jak produkt premium, nie arkusz kalkulacyjny.
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-foreground/78 md:text-lg">
          {APP_SUBTITLE} Od codziennych wpisów po symulatory finansowe i wyzwania, wszystko w jednym spójnym panelu.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/konto?tryb=rejestracja">
            <Button size="lg">Załóż konto</Button>
          </Link>
          <Link href="/konto?tryb=logowanie">
            <Button variant="outline" size="lg">Zaloguj</Button>
          </Link>
          {hasSession ? (
            <Link href="/panel">
              <Button variant="secondary" size="lg">Przejdź do panelu</Button>
            </Link>
          ) : null}
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.1 }}
        className="space-y-3"
      >
        {previewCards.map(({ title, text, icon: Icon }) => (
          <article
            key={title}
            className="premium-panel group p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-glass"
          >
            <p className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-foreground">
              <Icon className="h-4 w-4 text-teal-500" /> {title}
            </p>
            <p className="text-sm text-foreground/75">{text}</p>
          </article>
        ))}
        <div className="inline-flex items-center gap-2 rounded-xl border border-border/70 bg-card/65 px-3 py-2 text-xs text-foreground/75">
          <Stars className="h-3.5 w-3.5 text-amber-500" /> Design, który podbija zaufanie już na wejściu.
        </div>
      </motion.div>
    </section>
  );
}
