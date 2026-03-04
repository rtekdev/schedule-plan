import type {
  ChallengesSummary,
  DashboardCategoryBreakdownItem,
  DashboardInsight,
  DashboardTotals,
  FoundationPayload,
  SelfCompetitionDto
} from "@schedule/shared";

type InsightCandidate = Omit<DashboardInsight, "severity">;

export interface InsightEngineInput {
  totals: DashboardTotals;
  previousTotals: DashboardTotals | null;
  categoryBreakdown: DashboardCategoryBreakdownItem[];
  budgetUsage: {
    limitCents: number;
    spentCents: number;
  } | null;
  recurringNeedsReviewCount: number;
  foundation: FoundationPayload;
  challengesSummary: ChallengesSummary;
  selfCompetition: SelfCompetitionDto;
}

export function buildDashboardInsights(input: InsightEngineInput): DashboardInsight[] {
  const candidates: InsightCandidate[] = [];

  const currentExpense = input.totals.expenseActualCents;
  const prevExpense = input.previousTotals?.expenseActualCents ?? 0;
  const currentIncome = input.totals.incomeActualCents;
  const prevIncome = input.previousTotals?.incomeActualCents ?? 0;

  if (input.budgetUsage && input.budgetUsage.limitCents > 0) {
    const ratio = input.budgetUsage.spentCents / input.budgetUsage.limitCents;
    if (ratio >= 0.7) {
      const score = clamp0_100(Math.round(30 + ratio * 35));
      candidates.push({
        id: "budget-overrun-risk",
        type: "BUDGET_OVERSPEND_RISK",
        title: "Ryzyko przekroczenia budżetu",
        description: `Wydatki miesięczne osiągnęły ${Math.round(ratio * 100)}% zaplanowanego limitu.`,
        score,
        actions: ["Sprawdź największe kategorie kosztów", "Skoryguj limity lub zmniejsz wydatki zmienne"],
        metrics: {
          spentCents: input.budgetUsage.spentCents,
          limitCents: input.budgetUsage.limitCents,
          usagePct: Math.round(ratio * 100)
        }
      });
    }
  }

  if (prevExpense > 0) {
    const delta = (currentExpense - prevExpense) / prevExpense;
    if (delta >= 0.15) {
      const score = clamp0_100(Math.round(20 + delta * 100));
      candidates.push({
        id: "expense-spike",
        type: "EXPENSE_SPIKE",
        title: "Skok wydatków względem poprzedniego okresu",
        description: `Wydatki wzrosły o ${Math.round(delta * 100)}% względem poprzedniego okresu.`,
        score,
        actions: ["Porównaj wpisy z poprzednim okresem", "Ustal limit dla rosnącej kategorii"],
        metrics: {
          currentExpenseCents: currentExpense,
          previousExpenseCents: prevExpense,
          deltaPct: Math.round(delta * 100)
        }
      });
    }
  }

  if (prevIncome > 0) {
    const drop = (prevIncome - currentIncome) / prevIncome;
    if (drop >= 0.1) {
      const score = clamp0_100(Math.round(20 + drop * 90));
      candidates.push({
        id: "income-drop",
        type: "INCOME_DROP",
        title: "Spadek przychodów",
        description: `Przychody spadły o ${Math.round(drop * 100)}% względem poprzedniego okresu.`,
        score,
        actions: ["Zweryfikuj źródła przychodów", "Dopasuj plan wydatków do nowych przychodów"],
        metrics: {
          currentIncomeCents: currentIncome,
          previousIncomeCents: prevIncome,
          dropPct: Math.round(drop * 100)
        }
      });
    }
  }

  if (input.totals.balancePlannedCents !== 0) {
    const gap = Math.abs(input.totals.balanceActualCents - input.totals.balancePlannedCents);
    const gapPct = gap / Math.max(Math.abs(input.totals.balancePlannedCents), 1);
    if (gapPct >= 0.2) {
      const score = clamp0_100(Math.round(20 + gapPct * 55));
      candidates.push({
        id: "plan-actual-gap",
        type: "PLAN_ACTUAL_GAP",
        title: "Duże odchylenie plan vs actual",
        description: `Saldo rzeczywiste różni się od planu o ${Math.round(gapPct * 100)}%.`,
        score,
        actions: ["Przejrzyj planowane pozycje", "Zaktualizuj plan finansowy na bieżący okres"],
        metrics: {
          balanceActualCents: input.totals.balanceActualCents,
          balancePlannedCents: input.totals.balancePlannedCents,
          gapPct: Math.round(gapPct * 100)
        }
      });
    }
  }

  const totalCategoryExpense = input.categoryBreakdown.reduce((sum, item) => sum + item.actualExpenseCents, 0);
  const topCategory = input.categoryBreakdown[0];
  if (topCategory && totalCategoryExpense > 0) {
    const concentration = topCategory.actualExpenseCents / totalCategoryExpense;
    if (concentration >= 0.5) {
      const score = clamp0_100(Math.round(15 + concentration * 70));
      candidates.push({
        id: "category-concentration",
        type: "CATEGORY_CONCENTRATION",
        title: "Wysoka koncentracja kosztów",
        description: `Kategoria „${topCategory.categoryName}” odpowiada za ${Math.round(concentration * 100)}% kosztów.`,
        score,
        actions: ["Rozbij kategorię na mniejsze pozycje", "Szukaj oszczędności w dominującej kategorii"],
        metrics: {
          categoryName: topCategory.categoryName,
          sharePct: Math.round(concentration * 100),
          categoryExpenseCents: topCategory.actualExpenseCents
        }
      });
    }
  }

  if (input.recurringNeedsReviewCount > 0) {
    const score = clamp0_100(Math.round(15 + input.recurringNeedsReviewCount * 12));
    candidates.push({
      id: "recurring-review",
      type: "RECENT_RECURRING_REJECTIONS",
      title: "Reguły cykliczne wymagają aktualizacji",
      description: `${input.recurringNeedsReviewCount} reguł cyklicznych ma status wymagający przeglądu.`,
      score,
      actions: ["Przejdź do sekcji Budżet", "Zaktualizuj lub zaakceptuj odrzucone reguły"],
      metrics: {
        needsReviewCount: input.recurringNeedsReviewCount
      }
    });
  }

  if (input.foundation.totalLastDelta < 0 || input.foundation.weeklyLastDelta < 0 || input.foundation.monthlyLastDelta < 0) {
    const decayMagnitude = Math.abs(Math.min(input.foundation.totalLastDelta, 0));
    const score = clamp0_100(25 + decayMagnitude * 6);
    candidates.push({
      id: "foundation-decay-warning",
      type: "FOUNDATION_DECAY_WARNING",
      title: "Fundament traci Punkty Stabilności",
      description: "Ostatnie okresy osłabiły fundament. Warto skorygować plan i domknąć aktywne wyzwania.",
      score,
      actions: ["Sprawdź wyzwania z ryzykiem", "Wyrównaj budżet kategorii o największym wzroście"],
      metrics: {
        weeklyLastDelta: input.foundation.weeklyLastDelta,
        monthlyLastDelta: input.foundation.monthlyLastDelta,
        totalLastDelta: input.foundation.totalLastDelta
      }
    });
  }

  if (input.challengesSummary.activeCount > 0) {
    const pressure = Math.round((input.challengesSummary.activeCount / Math.max(1, input.challengesSummary.activeCount + input.challengesSummary.completedCount)) * 100);
    if (pressure >= 50) {
      const score = clamp0_100(20 + Math.round(pressure * 0.6));
      candidates.push({
        id: "challenge-at-risk",
        type: "CHALLENGE_AT_RISK",
        title: "Aktywne wyzwania wymagają uwagi",
        description: `Masz ${input.challengesSummary.activeCount} aktywnych wyzwań. Domknięcie ich wzmocni fundament i XP.`,
        score,
        actions: ["Otwórz Arenę celów", "Skup się na 1 wyzwaniu tygodniowym i 1 miesięcznym"],
        metrics: {
          activeCount: input.challengesSummary.activeCount,
          completedCount: input.challengesSummary.completedCount,
          failedCount: input.challengesSummary.failedCount
        }
      });
    }
  }

  if (input.challengesSummary.completedCount >= 2 && input.selfCompetition.currentPositiveRun >= 2) {
    const score = clamp0_100(25 + input.selfCompetition.currentPositiveRun * 10);
    candidates.push({
      id: "challenge-win-momentum",
      type: "CHALLENGE_WIN_STREAK",
      title: "Masz dobrą passę",
      description: "Utrzymujesz serię dodatnich okresów fundamentu i domykasz kolejne wyzwania.",
      score,
      actions: ["Podnieś poprzeczkę jednego celu", "Dodaj nową kategorię do monitoringu"],
      metrics: {
        currentPositiveRun: input.selfCompetition.currentPositiveRun,
        completedCount: input.challengesSummary.completedCount,
        league: input.selfCompetition.league
      }
    });
  }

  return candidates
    .map((item) => ({
      ...item,
      severity: toSeverity(item.score)
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

function clamp0_100(value: number) {
  return Math.max(0, Math.min(100, value));
}

function toSeverity(score: number): DashboardInsight["severity"] {
  if (score >= 70) return "HIGH";
  if (score >= 40) return "MEDIUM";
  return "LOW";
}
