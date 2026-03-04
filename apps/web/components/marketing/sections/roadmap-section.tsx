const roadmap = [
  {
    phase: "Q2 2026",
    title: "Mobile parity",
    text: "Pełne wyrównanie flow web/mobile wraz z nowym auth UX."
  },
  {
    phase: "Q3 2026",
    title: "Automatyzacje i coach",
    text: "Kontekstowe rekomendacje działań finansowych z poziomu panelu."
  },
  {
    phase: "Q4 2026",
    title: "Import danych v2",
    text: "Szybszy start dzięki importowi historii i kategoryzacji."
  },
  {
    phase: "2027+",
    title: "Opcjonalny sync chmurowy",
    text: "Wersja multi-device dla użytkowników, którzy chcą synchronizacji."
  }
] as const;

export function RoadmapSection() {
  return (
    <section id="roadmapa" className="space-y-4 scroll-mt-28">
      <div>
        <h2 className="font-display text-3xl font-semibold text-foreground md:text-4xl">Roadmapa rozwoju</h2>
        <p className="mt-2 max-w-3xl text-sm text-foreground/76 md:text-base">
          Rozwijamy Saldię etapami, z naciskiem na jakość UX i praktyczną wartość.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {roadmap.map((item) => (
          <article key={item.phase + item.title} className="premium-panel border-l-4 border-l-teal-500/70 p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-600 dark:text-teal-300">{item.phase}</p>
            <h3 className="mt-1 font-display text-xl font-semibold text-foreground">{item.title}</h3>
            <p className="mt-2 text-sm text-foreground/76">{item.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
