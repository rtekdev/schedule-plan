import type { MonthlyReportData } from "@schedule/shared";

export function renderMonthlyReportHtml(data: MonthlyReportData) {
  const rows = data.keyEntries
    .slice(0, 20)
    .map(
      (entry) => `
      <tr>
        <td>${escapeHtml(entry.date)}</td>
        <td>${escapeHtml(entry.categoryName)}</td>
        <td>${escapeHtml(entry.type)}</td>
        <td>${escapeHtml(entry.status)}</td>
        <td>${formatCents(entry.amountCents)}</td>
        <td>${escapeHtml(entry.note ?? "")}</td>
      </tr>
    `
    )
    .join("");

  const insightRows = data.insights
    .map(
      (insight) => `
      <li><strong>${escapeHtml(insight.title)}</strong> (${insight.score}/100) - ${escapeHtml(insight.description)}</li>
    `
    )
    .join("");

  const topCategories = data.topExpenseCategories
    .map(
      (item) => `
      <tr>
        <td>${escapeHtml(item.categoryName)}</td>
        <td>${formatCents(item.actualExpenseCents)}</td>
      </tr>
    `
    )
    .join("");

  const weeklyChallenges = data.challengesSummary.weekly
    .map((challenge) => `<li>${escapeHtml(challenge.title)} - ${escapeHtml(challenge.status)}</li>`)
    .join("");
  const monthlyChallenges = data.challengesSummary.monthly
    .map((challenge) => `<li>${escapeHtml(challenge.title)} - ${escapeHtml(challenge.status)}</li>`)
    .join("");

  return `
  <!doctype html>
  <html lang="pl">
    <head>
      <meta charset="utf-8" />
      <title>Raport ${escapeHtml(data.yearMonth)}</title>
      <style>
        body { font-family: Arial, sans-serif; color: #0f172a; padding: 28px; }
        h1 { margin: 0 0 8px 0; }
        h2 { margin: 24px 0 10px 0; font-size: 18px; }
        .muted { color: #475569; font-size: 12px; }
        .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 12px; }
        .kpi { border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px; }
        .kpi-label { font-size: 11px; color: #64748b; text-transform: uppercase; }
        .kpi-value { font-size: 18px; font-weight: 700; margin-top: 4px; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1px solid #cbd5e1; padding: 8px; font-size: 12px; text-align: left; vertical-align: top; }
        th { background: #f1f5f9; }
        ul { margin: 8px 0 0 16px; padding: 0; font-size: 12px; }
      </style>
    </head>
    <body>
      <h1>Raport miesięczny: ${escapeHtml(data.yearMonth)}</h1>
      <div class="muted">Wygenerowano: ${escapeHtml(data.generatedAt)}</div>

      <div class="kpi-grid">
        <div class="kpi"><div class="kpi-label">Przychód actual</div><div class="kpi-value">${formatCents(data.totals.incomeActualCents)}</div></div>
        <div class="kpi"><div class="kpi-label">Wydatek actual</div><div class="kpi-value">${formatCents(data.totals.expenseActualCents)}</div></div>
        <div class="kpi"><div class="kpi-label">Saldo actual</div><div class="kpi-value">${formatCents(data.totals.balanceActualCents)}</div></div>
      </div>

      <h2>Top kategorie kosztów</h2>
      <table>
        <thead><tr><th>Kategoria</th><th>Kwota</th></tr></thead>
        <tbody>${topCategories}</tbody>
      </table>

      <h2>Stabilność i progres</h2>
      <table>
        <thead><tr><th>Metryka</th><th>Wartość</th></tr></thead>
        <tbody>
          <tr><td>Punkty Stabilności tygodniowe</td><td>${data.foundation.weeklyBricks}</td></tr>
          <tr><td>Punkty Stabilności miesięczne</td><td>${data.foundation.monthlyBricks}</td></tr>
          <tr><td>Łącznie Punkty Stabilności</td><td>${data.foundation.totalBricks}</td></tr>
          <tr><td>XP łącznie</td><td>${data.profile.totalXp}</td></tr>
          <tr><td>Poziom</td><td>${data.profile.level}</td></tr>
        </tbody>
      </table>

      <h2>Liga</h2>
      <table>
        <thead><tr><th>Metryka</th><th>Wartość</th></tr></thead>
        <tbody>
          <tr><td>Aktualna liga</td><td>${escapeHtml(formatLeague(data.selfCompetition.league))}</td></tr>
          <tr><td>Brakujące punkty do awansu</td><td>${data.selfCompetition.pointsToNextLeague}</td></tr>
          <tr><td>Strefa ryzyka</td><td>${data.selfCompetition.riskPeriodsUsed}/${data.selfCompetition.riskPeriodsLimit}</td></tr>
          <tr><td>Możliwy spadek w kolejnym rozliczeniu</td><td>${data.selfCompetition.canDropOnNextEvaluation ? "Tak" : "Nie"}</td></tr>
        </tbody>
      </table>

      <h2>Wyzwania</h2>
      <table>
        <thead><tr><th>Typ</th><th>Status</th><th>Liczba</th></tr></thead>
        <tbody>
          <tr><td>Tygodniowe</td><td>Ukończone</td><td>${data.challengesSummary.weekly.filter((item) => item.status === "COMPLETED").length}</td></tr>
          <tr><td>Miesięczne</td><td>Ukończone</td><td>${data.challengesSummary.monthly.filter((item) => item.status === "COMPLETED").length}</td></tr>
          <tr><td>Łącznie</td><td>Aktywne</td><td>${data.challengesSummary.activeCount}</td></tr>
          <tr><td>Łącznie</td><td>Nieudane</td><td>${data.challengesSummary.failedCount}</td></tr>
        </tbody>
      </table>

      <h2>Szczegóły wyzwań</h2>
      <strong>Tygodniowe</strong>
      <ul>${weeklyChallenges}</ul>
      <strong>Miesięczne</strong>
      <ul>${monthlyChallenges}</ul>

      <h2>Top 3 insighty</h2>
      <ul>${insightRows}</ul>

      <h2>Kluczowe pozycje</h2>
      <table>
        <thead><tr><th>Data</th><th>Kategoria</th><th>Typ</th><th>Status</th><th>Kwota</th><th>Notatka</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </body>
  </html>
  `;
}

function formatCents(value: number) {
  return new Intl.NumberFormat("pl-PL", {
    style: "currency",
    currency: "PLN"
  }).format(value / 100);
}

function escapeHtml(input: string) {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatLeague(league: "BRONZE" | "SILVER" | "GOLD" | "PLATINUM") {
  if (league === "PLATINUM") return "Platyna";
  if (league === "GOLD") return "Złoto";
  if (league === "SILVER") return "Srebro";
  return "Brąz";
}
