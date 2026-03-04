import { Cpu, Gem, Shield, Users } from "lucide-react";

const points = [
  {
    title: "Produktowo i praktycznie",
    text: "Projektujemy doświadczenie dla zwykłych użytkowników, bez finansowego żargonu.",
    icon: Users
  },
  {
    title: "Premium bez przesady",
    text: "Nowoczesny interfejs wspiera decyzje, zamiast odciągać uwagę od danych.",
    icon: Gem
  },
  {
    title: "Local-first",
    text: "Dane i kontrola zostają po Twojej stronie, a chmura jest opcją na przyszłość.",
    icon: Shield
  },
  {
    title: "Iteracyjny rozwój",
    text: "Każdą iterację budujemy na realnych scenariuszach i feedbacku.",
    icon: Cpu
  }
] as const;

export function AboutSection() {
  return (
    <section id="o-nas" className="space-y-4 scroll-mt-28">
      <div>
        <h2 className="font-display text-3xl font-semibold text-foreground md:text-4xl">Co wyróżnia Saldię</h2>
        <p className="mt-2 max-w-3xl text-sm text-foreground/76 md:text-base">
          Budujemy narzędzie, które daje poczucie kontroli i pewności finansowej już od pierwszego dnia.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {points.map(({ title, text, icon: Icon }) => (
          <article key={title} className="premium-panel p-5">
            <p className="inline-flex items-center gap-2 font-semibold text-foreground">
              <Icon className="h-4 w-4 text-amber-500" /> {title}
            </p>
            <p className="mt-2 text-sm text-foreground/76">{text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
