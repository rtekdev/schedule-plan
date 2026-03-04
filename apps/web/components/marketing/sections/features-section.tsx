import { CheckCircle2, Gauge, Layers3, ShieldCheck, Sparkles, WandSparkles } from "lucide-react";

const items = [
  {
    title: "Dashboard analityczny",
    text: "Przegląd tygodnia, miesiąca i roku z plan-vs-actual i czytelnym trendem.",
    icon: Gauge
  },
  {
    title: "Budżety i opłaty stałe",
    text: "Limity kategorii, reguły cykliczne i szybka decyzja przy rozliczeniu.",
    icon: Layers3
  },
  {
    title: "Cele i liga",
    text: "System wyzwań, poziomy i motywacja oparta o realny progres.",
    icon: Sparkles
  },
  {
    title: "Symulatory przyszłości",
    text: "What-if i procent składany do podejmowania decyzji bez ryzyka.",
    icon: WandSparkles
  },
  {
    title: "Raporty PDF",
    text: "Miesięczne podsumowanie gotowe do pobrania i archiwizacji w 1 kliknięcie.",
    icon: CheckCircle2
  },
  {
    title: "Prywatność local-first",
    text: "Kontrolujesz dane i sposób działania aplikacji bez vendor lock-in.",
    icon: ShieldCheck
  }
] as const;

export function FeaturesSection() {
  return (
    <section id="funkcje" className="space-y-4 scroll-mt-28">
      <div>
        <h2 className="font-display text-3xl font-semibold text-foreground md:text-4xl">Funkcje, które realnie pomagają</h2>
        <p className="mt-2 max-w-3xl text-sm text-foreground/76 md:text-base">
          Saldia łączy codzienną wygodę z analityką premium, dzięki czemu łatwiej utrzymać kierunek finansowy.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map(({ title, text, icon: Icon }) => (
          <article key={title} className="premium-panel p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-glass">
            <p className="mb-2 inline-flex items-center gap-2 font-semibold text-foreground">
              <Icon className="h-4 w-4 text-cyan-500" /> {title}
            </p>
            <p className="text-sm text-foreground/75">{text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
