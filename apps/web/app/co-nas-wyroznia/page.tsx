"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChartSpline, CircleGauge, Gem, LockKeyhole, Orbit, ShieldCheck, Sparkles, WandSparkles } from "lucide-react";
import { hasAccessToken, refreshAccessToken } from "@/components/api";
import { TopNav } from "@/components/marketing/top-nav";
import { Button } from "@/components/ui/button";

const differentiators = [
  {
    title: "Finanse w języku człowieka",
    text: "Komunikaty i podpowiedzi są pisane prosto: bez księgowego żargonu i bez chaosu.",
    icon: Sparkles
  },
  {
    title: "Analityka, która pomaga działać",
    text: "Wykresy i podsumowania mają prowadzić do decyzji, a nie tylko ładnie wyglądać.",
    icon: ChartSpline
  },
  {
    title: "Lokal-first i pełna kontrola",
    text: "Priorytetem jest prywatność użytkownika oraz kontrola nad własnymi danymi.",
    icon: ShieldCheck
  },
  {
    title: "System motywacyjny bez presji",
    text: "Cele, wyzwania i liga wspierają regularność, ale nie karzą brutalnym resetem postępu.",
    icon: CircleGauge
  },
  {
    title: "Symulatory finansowe",
    text: "What-if i procent składany pozwalają testować decyzje, zanim wpłyną na budżet.",
    icon: WandSparkles
  },
  {
    title: "Premium design z funkcją",
    text: "Estetyka podbija zaufanie i skraca czas nauki aplikacji od pierwszego wejścia.",
    icon: Gem
  }
] as const;

const principles = [
  {
    title: "Jeden panel, wiele perspektyw",
    text: "Tydzień, miesiąc i rok masz dostępne bez przełączania między osobnymi narzędziami."
  },
  {
    title: "Najpierw decyzja, potem automatyzacja",
    text: "Wspieramy świadome planowanie i dopiero potem dokładamy automaty, by nie zgubić kontroli."
  },
  {
    title: "Spójność web + mobile-ready API",
    text: "Rozwój idzie w kierunku jednego doświadczenia niezależnie od urządzenia."
  }
] as const;

export default function CoNasWyrozniaPage() {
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

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <section className="premium-panel p-6 md:p-8">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-teal-600 dark:text-teal-300">
            <Orbit className="h-3.5 w-3.5" /> Co nas wyróżnia
          </p>
          <h1 className="mt-3 max-w-4xl font-display text-3xl font-semibold leading-tight text-foreground md:text-5xl">
            Saldia łączy premium UX, realną analitykę i prywatność local-first w jednym produkcie.
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-foreground/76 md:text-base">
            Budujemy aplikację, która nie tylko wygląda profesjonalnie, ale faktycznie poprawia codzienne decyzje finansowe.
          </p>
        </section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {differentiators.map(({ title, text, icon: Icon }) => (
            <article key={title} className="premium-panel p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-glass">
              <p className="inline-flex items-center gap-2 font-semibold text-foreground">
                <Icon className="h-4 w-4 text-cyan-500" /> {title}
              </p>
              <p className="mt-2 text-sm text-foreground/76">{text}</p>
            </article>
          ))}
        </section>

        <section className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <article className="premium-panel p-5 md:p-6">
            <h2 className="font-display text-2xl font-semibold text-foreground">Nasze zasady projektowe</h2>
            <div className="mt-4 space-y-3">
              {principles.map((item) => (
                <div key={item.title} className="rounded-xl border border-border/70 bg-card/65 p-4">
                  <p className="font-semibold text-foreground">{item.title}</p>
                  <p className="mt-1 text-sm text-foreground/74">{item.text}</p>
                </div>
              ))}
            </div>
          </article>

          <article className="premium-panel p-5 md:p-6">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-300">
              <LockKeyhole className="h-3.5 w-3.5" /> Transparentność
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-foreground">Obiecujemy tylko to, co dowozimy</h2>
            <p className="mt-2 text-sm text-foreground/76">
              Rozwój prowadzimy iteracyjnie: publikujemy funkcje, które działają end-to-end i realnie poprawiają workflow użytkownika.
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/konto?tryb=rejestracja">
                <Button>
                  Załóż konto <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/#roadmapa">
                <Button variant="outline">Zobacz roadmapę</Button>
              </Link>
              {hasSession ? (
                <Link href="/panel">
                  <Button variant="secondary">Przejdź do panelu</Button>
                </Link>
              ) : null}
            </div>
          </article>
        </section>
      </div>
    </main>
  );
}
