export const APP_NAME = "Saldia";
export const APP_TAGLINE = "Planer budżetu domowego";
export const APP_SUBTITLE = "Kontroluj przepływy, budżety i scenariusze finansowe.";

const APP_DAILY_INSIGHTS = [
  {
    title: "Mikronawyk oszczędności",
    description: "Automatyczne odkładanie 5% przychodu często daje lepszy efekt niż jednorazowe duże cięcia."
  },
  {
    title: "Efekt małych kwot",
    description: "Regularne ograniczenie wydatków o 10 zł dziennie to ponad 3 600 zł rocznie."
  },
  {
    title: "Zasada 24 godzin",
    description: "Przy zakupach impulsowych odczekaj do jutra. Najczęściej potrzeba mija."
  },
  {
    title: "Kontrola stałych kosztów",
    description: "Przegląd subskrypcji raz w miesiącu to prosty sposób na szybkie oszczędności."
  },
  {
    title: "Budżet działa lepiej z celem",
    description: "Najłatwiej trzymać plan, gdy limit łączysz z konkretnym celem oszczędności."
  }
] as const;

export function getDailyInsight(date = new Date()) {
  const utcDay = Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86_400_000);
  const item = APP_DAILY_INSIGHTS[utcDay % APP_DAILY_INSIGHTS.length];
  return (
    item ?? {
      title: "Kontrola planu działa",
      description: "Największą różnicę daje regularność i krótki tygodniowy przegląd budżetu."
    }
  );
}
