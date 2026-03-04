export const categoryTypes = ["EXPENSE", "INCOME"] as const;
export type CategoryType = (typeof categoryTypes)[number];

export const entryStatuses = ["ACTUAL", "PLANNED"] as const;
export type EntryStatus = (typeof entryStatuses)[number];

export const recurringFrequencies = ["WEEKLY", "MONTHLY", "YEARLY"] as const;
export type RecurringFrequency = (typeof recurringFrequencies)[number];

export const wishlistStatuses = ["ACTIVE", "BOUGHT", "CANCELLED"] as const;
export type WishlistStatus = (typeof wishlistStatuses)[number];

export const wishlistPriorities = ["LOW", "MEDIUM", "HIGH"] as const;
export type WishlistPriority = (typeof wishlistPriorities)[number];

export const onboardingSteps = [
  "WELCOME",
  "ACCOUNT_SETUP",
  "QUICK_SETUP",
  "HOW_IT_WORKS",
  "DONE"
] as const;
export type OnboardingStep = (typeof onboardingSteps)[number];

export const themePreferences = ["LIGHT", "DARK", "SYSTEM"] as const;
export type ThemePreference = (typeof themePreferences)[number];

export const dashboardPeriods = ["WEEK", "MONTH", "YEAR"] as const;
export type DashboardPeriod = (typeof dashboardPeriods)[number];

export const dashboardStatusModes = ["ACTUAL", "PLANNED", "COMPARE"] as const;
export type DashboardStatusMode = (typeof dashboardStatusModes)[number];

export const goalPeriodTypes = ["WEEK", "MONTH"] as const;
export type GoalPeriodType = (typeof goalPeriodTypes)[number];

export const challengeTypes = ["SAVINGS", "CATEGORY_CAP", "CONSISTENCY"] as const;
export type ChallengeType = (typeof challengeTypes)[number];

export const challengeStatuses = ["ACTIVE", "COMPLETED", "FAILED", "EXPIRED"] as const;
export type ChallengeStatus = (typeof challengeStatuses)[number];

export const gamificationEventTypes = [
  "PERIOD_WIN",
  "PERIOD_LOSS",
  "CHALLENGE_COMPLETE",
  "BADGE_UNLOCK",
  "LEVEL_UP"
] as const;
export type GamificationEventType = (typeof gamificationEventTypes)[number];

export const leagueTiers = ["BRONZE", "SILVER", "GOLD", "PLATINUM"] as const;
export type LeagueTier = (typeof leagueTiers)[number];

export const dashboardInsightTypes = [
  "BUDGET_OVERSPEND_RISK",
  "EXPENSE_SPIKE",
  "INCOME_DROP",
  "PLAN_ACTUAL_GAP",
  "CATEGORY_CONCENTRATION",
  "RECENT_RECURRING_REJECTIONS",
  "FOUNDATION_DECAY_WARNING",
  "CHALLENGE_WIN_STREAK",
  "CHALLENGE_AT_RISK"
] as const;
export type DashboardInsightType = (typeof dashboardInsightTypes)[number];

export const insightSeverities = ["LOW", "MEDIUM", "HIGH"] as const;
export type InsightSeverity = (typeof insightSeverities)[number];

export const authMethods = ["PASSWORD", "GOOGLE", "BOTH"] as const;
export type AuthMethod = (typeof authMethods)[number];

export const identityProviders = ["GOOGLE"] as const;
export type IdentityProvider = (typeof identityProviders)[number];

export interface UserSettings {
  locale: string;
  currency: string;
  onboardingStep: OnboardingStep | null;
  onboardingCompletedAt: string | null;
  themePreference: ThemePreference | null;
}

export interface OnboardingStatus {
  completed: boolean;
  step: OnboardingStep;
  completedAt: string | null;
}

export interface AuthUser {
  id: number;
  email: string;
  nickname: string;
  authMethod: AuthMethod;
  createdAt: string;
}

export interface AuthSessionResponse {
  user: AuthUser;
  accessToken: string;
}

export interface AuthStatusResponse {
  hasAnyUser: boolean;
}

export interface GooglePendingPayload {
  pendingToken: string;
  next: string | null;
}

export interface DashboardCategoryTotal {
  categoryId: number;
  categoryName: string;
  amountCents: number;
}

export interface DashboardSummary {
  yearMonth: string;
  incomeActualCents: number;
  expenseActualCents: number;
  incomePlannedCents: number;
  expensePlannedCents: number;
  actualBalanceCents: number;
  plannedBalanceCents: number;
  topExpenseCategories: DashboardCategoryTotal[];
}

export interface DashboardTrendPoint {
  bucketKey: string;
  label: string;
  incomeActualCents: number;
  expenseActualCents: number;
  incomePlannedCents: number;
  expensePlannedCents: number;
  balanceActualCents: number;
  balancePlannedCents: number;
}

export interface DashboardCategoryBreakdownItem {
  categoryId: number;
  categoryName: string;
  actualExpenseCents: number;
  plannedExpenseCents: number;
}

export interface DashboardWeekdayHeatItem {
  weekday: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  label: string;
  actualExpenseCents: number;
  plannedExpenseCents: number;
}

export interface DashboardTotals {
  incomeActualCents: number;
  expenseActualCents: number;
  balanceActualCents: number;
  incomePlannedCents: number;
  expensePlannedCents: number;
  balancePlannedCents: number;
}

export interface GoalSettings {
  weeklyTargetCents: number | null;
  monthlyTargetCents: number | null;
}

export interface FoundationDeltaItem {
  periodType: GoalPeriodType;
  periodKey: string;
  label: string;
  deltaBricks: number;
  deltaXp: number;
  outcome: "SUCCESS" | "FAIL" | "NO_TARGET";
  createdAt: string;
}

export interface FoundationPayload {
  weeklyBricks: number;
  monthlyBricks: number;
  totalBricks: number;
  weeklyLastDelta: number;
  monthlyLastDelta: number;
  totalLastDelta: number;
  recentChanges: FoundationDeltaItem[];
}

export interface ChallengeInstanceDto {
  id: number;
  periodType: GoalPeriodType;
  periodKey: string;
  challengeType: ChallengeType;
  title: string;
  description: string;
  targetValue: number;
  actualValue: number;
  status: ChallengeStatus;
  xpReward: number;
  brickReward: number;
  meta: Record<string, string | number | boolean | null> | null;
  createdAt: string;
  evaluatedAt: string | null;
  claimedAt: string | null;
}

export interface ChallengesSummary {
  weekly: ChallengeInstanceDto[];
  monthly: ChallengeInstanceDto[];
  completedCount: number;
  failedCount: number;
  activeCount: number;
}

export interface BadgeUnlockDto {
  badgeCode: string;
  title: string;
  description: string;
  unlockedAt: string;
}

export interface GamificationProfileDto {
  weeklyBricks: number;
  monthlyBricks: number;
  totalBricks: number;
  totalXp: number;
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  levelProgressPct: number;
  bestWeeklyBricks: number;
  bestMonthlyBricks: number;
  bestTotalBricks: number;
}

export interface SelfCompetitionDto {
  league: LeagueTier;
  bestWeekDeltaBricks: number;
  bestMonthDeltaBricks: number;
  bestPositiveRun: number;
  currentPositiveRun: number;
  bestTotalBricks: number;
  currentLeagueMinPoints: number;
  currentLeagueMaxPoints: number | null;
  nextLeague: LeagueTier | null;
  pointsToNextLeague: number;
  riskPeriodsUsed: number;
  riskPeriodsLimit: number;
  inRiskZone: boolean;
  pointsBelowCurrentLeagueMin: number;
  canDropOnNextEvaluation: boolean;
  ladder: Array<{
    tier: LeagueTier;
    minPoints: number;
    maxPoints: number | null;
  }>;
}

export interface GoalArenaResponse {
  anchorDate: string;
  settings: GoalSettings;
  foundation: FoundationPayload;
  challengesSummary: ChallengesSummary;
  profile: GamificationProfileDto;
  selfCompetition: SelfCompetitionDto;
  badges: BadgeUnlockDto[];
}

export interface GoalsHistoryItem {
  id: number;
  eventType: GamificationEventType;
  periodType: GoalPeriodType | null;
  periodKey: string | null;
  deltaBricks: number;
  deltaXp: number;
  createdAt: string;
}

export interface DashboardInsight {
  id: string;
  type: DashboardInsightType;
  title: string;
  description: string;
  score: number;
  severity: InsightSeverity;
  actions: string[];
  metrics: Record<string, string | number | boolean | null>;
}

export interface SimulationRequest {
  horizonMonths: 3 | 6 | 12;
  incomeDeltaPct: number;
  variableExpenseDeltaPct: number;
  recurringExpenseDeltaPct: number;
  oneOffIncomeCents: number;
  oneOffExpenseCents: number;
}

export interface SimulationSeriesPoint {
  yearMonth: string;
  projectedIncomeCents: number;
  projectedVariableExpenseCents: number;
  projectedRecurringExpenseCents: number;
  projectedBalanceCents: number;
}

export interface SimulationResponse {
  horizonMonths: 3 | 6 | 12;
  baselineWindowMonths: number;
  baseline: {
    incomeCents: number;
    variableExpenseCents: number;
    recurringExpenseCents: number;
  };
  series: SimulationSeriesPoint[];
  totals: {
    incomeCents: number;
    variableExpenseCents: number;
    recurringExpenseCents: number;
    balanceCents: number;
  };
}

export interface MonthlyReportData {
  yearMonth: string;
  generatedAt: string;
  totals: DashboardTotals;
  topExpenseCategories: DashboardCategoryBreakdownItem[];
  foundation: FoundationPayload;
  challengesSummary: ChallengesSummary;
  profile: GamificationProfileDto;
  selfCompetition: SelfCompetitionDto;
  insights: DashboardInsight[];
  keyEntries: Array<{
    date: string;
    categoryName: string;
    type: CategoryType;
    status: EntryStatus;
    amountCents: number;
    note: string | null;
  }>;
}

export interface DashboardAnalyticsResponse {
  period: DashboardPeriod;
  statusMode: DashboardStatusMode;
  anchorDate: string;
  range: {
    startDate: string;
    endDate: string;
    label: string;
    prevAnchorDate: string;
    nextAnchorDate: string;
  };
  totals: DashboardTotals;
  trendSeries: DashboardTrendPoint[];
  categoryBreakdown: DashboardCategoryBreakdownItem[];
  planVsActual: DashboardTotals;
  weekdayHeatmap: DashboardWeekdayHeatItem[];
  topExpenseCategories: DashboardCategoryBreakdownItem[];
  goalArena: GoalArenaResponse;
  foundation: FoundationPayload;
  challengesSummary: ChallengesSummary;
  selfCompetition: SelfCompetitionDto;
  insights: DashboardInsight[];
  meta: {
    generatedAt: string;
    baselineWindowMonths: number;
  };
}
