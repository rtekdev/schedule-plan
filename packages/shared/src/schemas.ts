import { z } from "zod";
import {
  authMethods,
  categoryTypes,
  challengeStatuses,
  challengeTypes,
  dashboardInsightTypes,
  dashboardPeriods,
  dashboardStatusModes,
  entryStatuses,
  gamificationEventTypes,
  goalPeriodTypes,
  identityProviders,
  insightSeverities,
  leagueTiers,
  onboardingSteps,
  recurringFrequencies,
  themePreferences,
  wishlistPriorities,
  wishlistStatuses
} from "./domain";

export const isoDateSchema = z.string().datetime({ offset: true });

export const yearMonthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Expected YYYY-MM");

export const nicknameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._]{2,12}$/, "Nickname must match ^[a-z0-9._]{2,12}$");

export const passwordSchema = z
  .string()
  .min(12, "Password must have at least 12 characters")
  .regex(/[a-z]/, "Password must include lowercase letter")
  .regex(/[A-Z]/, "Password must include uppercase letter")
  .regex(/[0-9]/, "Password must include digit")
  .regex(/[^a-zA-Z0-9]/, "Password must include special character");

export const registerSchema = z.object({
  email: z.string().email().transform((v) => v.trim().toLowerCase()),
  password: passwordSchema,
  nickname: nicknameSchema
});

export const loginSchema = z.object({
  email: z.string().email().transform((v) => v.trim().toLowerCase()),
  password: z.string().min(1)
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(32).optional()
});

export const googleCompleteSchema = z.object({
  pendingToken: z.string().min(10),
  nickname: nicknameSchema
});

export const authUserSchema = z.object({
  id: z.number().int().positive(),
  email: z.string().email(),
  nickname: nicknameSchema,
  authMethod: z.enum(authMethods),
  createdAt: isoDateSchema
});

export const authSessionResponseSchema = z.object({
  user: authUserSchema,
  accessToken: z.string().min(10)
});

export const updateProfileSchema = z.object({
  nickname: nicknameSchema.optional()
});

export const authStatusSchema = z.object({
  hasAnyUser: z.boolean()
});

export const categorySchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1).max(100),
  type: z.enum(categoryTypes),
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(100),
  type: z.enum(categoryTypes)
});

export const updateCategorySchema = createCategorySchema.partial();

export const createEntrySchema = z.object({
  categoryId: z.number().int().positive(),
  type: z.enum(categoryTypes),
  status: z.enum(entryStatuses).default("ACTUAL"),
  amountCents: z.number().int().min(1),
  date: z.string().date(),
  note: z.string().max(500).optional()
});

export const updateEntrySchema = createEntrySchema.partial();

export const listEntriesQuerySchema = z.object({
  yearMonth: yearMonthSchema.optional(),
  status: z.enum(entryStatuses).optional(),
  type: z.enum(categoryTypes).optional()
});

export const createRecurringRuleSchema = z.object({
  name: z.string().trim().min(1).max(120),
  categoryId: z.number().int().positive(),
  type: z.enum(categoryTypes),
  amountCents: z.number().int().min(1),
  frequency: z.enum(recurringFrequencies),
  nextRunDate: z.string().date(),
  note: z.string().max(500).optional()
});

export const updateRecurringRuleSchema = createRecurringRuleSchema.partial();

export const createWishlistSchema = z.object({
  title: z.string().trim().min(1).max(160),
  amountCents: z.number().int().min(1),
  categoryId: z.number().int().positive().optional(),
  priority: z.enum(wishlistPriorities).default("MEDIUM"),
  targetDate: z.string().date().optional(),
  imageUrl: z.string().url().max(1000).optional(),
  note: z.string().max(500).optional()
});

export const updateWishlistSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  amountCents: z.number().int().min(1).optional(),
  categoryId: z.number().int().positive().nullable().optional(),
  priority: z.enum(wishlistPriorities).optional(),
  status: z.enum(wishlistStatuses).optional(),
  targetDate: z.string().date().nullable().optional(),
  imageUrl: z.string().url().max(1000).nullable().optional(),
  note: z.string().max(500).optional()
});

export const wishlistContributionSchema = z.object({
  amountCents: z.number().int().min(1)
});

export const scenarioItemSchema = z.object({
  name: z.string().trim().min(1).max(160),
  type: z.enum(categoryTypes),
  amountCents: z.number().int().min(1),
  note: z.string().max(500).optional()
});

export const createScenarioSchema = z.object({
  name: z.string().trim().min(1).max(120),
  yearMonth: yearMonthSchema,
  notes: z.string().max(1000).optional(),
  items: z.array(scenarioItemSchema).default([])
});

export const updateScenarioSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  notes: z.string().max(1000).optional(),
  items: z.array(scenarioItemSchema).optional()
});

export const upsertBudgetSchema = z.object({
  limits: z.array(
    z.object({
      categoryId: z.number().int().positive(),
      limitCents: z.number().int().min(0)
    })
  )
});

export const userSettingsSchema = z.object({
  locale: z.string().min(2).max(16),
  currency: z.string().min(3).max(8),
  onboardingStep: z.enum(onboardingSteps).nullable(),
  onboardingCompletedAt: isoDateSchema.nullable(),
  themePreference: z.enum(themePreferences).nullable()
});

export const updateUserSettingsSchema = z.object({
  locale: z.string().min(2).max(16).optional(),
  currency: z.string().min(3).max(8).optional(),
  themePreference: z.enum(themePreferences).nullable().optional()
});

export const updateOnboardingStepSchema = z.object({
  step: z.enum(onboardingSteps)
});

export const dashboardPeriodSchema = z.enum(dashboardPeriods);
export const dashboardStatusModeSchema = z.enum(dashboardStatusModes);
export const goalPeriodTypeSchema = z.enum(goalPeriodTypes);
export const challengeTypeSchema = z.enum(challengeTypes);
export const challengeStatusSchema = z.enum(challengeStatuses);
export const gamificationEventTypeSchema = z.enum(gamificationEventTypes);
export const identityProviderSchema = z.enum(identityProviders);

export const goalSettingsSchema = z.object({
  weeklyTargetCents: z.number().int().min(0).nullable(),
  monthlyTargetCents: z.number().int().min(0).nullable()
});

export const updateGoalSettingsSchema = z.object({
  weeklyTargetCents: z.number().int().min(0).nullable().optional(),
  monthlyTargetCents: z.number().int().min(0).nullable().optional()
});

const insightMetricsSchema = z.record(z.union([z.string(), z.number(), z.boolean(), z.null()]));

export const dashboardInsightSchema = z.object({
  id: z.string().min(1),
  type: z.enum(dashboardInsightTypes),
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(500),
  score: z.number().int().min(0).max(100),
  severity: z.enum(insightSeverities),
  actions: z.array(z.string().min(1).max(200)).max(5),
  metrics: insightMetricsSchema
});

export const foundationDeltaSchema = z.object({
  periodType: goalPeriodTypeSchema,
  periodKey: z.string().min(1).max(20),
  label: z.string().min(1).max(120),
  deltaBricks: z.number().int(),
  deltaXp: z.number().int(),
  outcome: z.enum(["SUCCESS", "FAIL", "NO_TARGET"]),
  createdAt: isoDateSchema
});

export const foundationSchema = z.object({
  weeklyBricks: z.number().int().min(0),
  monthlyBricks: z.number().int().min(0),
  totalBricks: z.number().int().min(0),
  weeklyLastDelta: z.number().int(),
  monthlyLastDelta: z.number().int(),
  totalLastDelta: z.number().int(),
  recentChanges: z.array(foundationDeltaSchema)
});

export const challengeInstanceSchema = z.object({
  id: z.number().int().positive(),
  periodType: goalPeriodTypeSchema,
  periodKey: z.string().min(1).max(20),
  challengeType: challengeTypeSchema,
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(500),
  targetValue: z.number().int().nonnegative(),
  actualValue: z.number().int().nonnegative(),
  status: challengeStatusSchema,
  xpReward: z.number().int().nonnegative(),
  brickReward: z.number().int().nonnegative(),
  meta: z.record(z.union([z.string(), z.number(), z.boolean(), z.null()])).nullable(),
  createdAt: isoDateSchema,
  evaluatedAt: isoDateSchema.nullable(),
  claimedAt: isoDateSchema.nullable()
});

export const challengesSummarySchema = z.object({
  weekly: z.array(challengeInstanceSchema),
  monthly: z.array(challengeInstanceSchema),
  completedCount: z.number().int().min(0),
  failedCount: z.number().int().min(0),
  activeCount: z.number().int().min(0)
});

export const badgeUnlockSchema = z.object({
  badgeCode: z.string().min(1).max(64),
  title: z.string().min(1).max(120),
  description: z.string().min(1).max(300),
  unlockedAt: isoDateSchema
});

export const gamificationProfileSchema = z.object({
  weeklyBricks: z.number().int().min(0),
  monthlyBricks: z.number().int().min(0),
  totalBricks: z.number().int().min(0),
  totalXp: z.number().int().min(0),
  level: z.number().int().min(1),
  currentLevelXp: z.number().int().min(0),
  nextLevelXp: z.number().int().min(0),
  levelProgressPct: z.number().min(0),
  bestWeeklyBricks: z.number().int().min(0),
  bestMonthlyBricks: z.number().int().min(0),
  bestTotalBricks: z.number().int().min(0)
});

export const selfCompetitionSchema = z.object({
  league: z.enum(leagueTiers),
  bestWeekDeltaBricks: z.number().int(),
  bestMonthDeltaBricks: z.number().int(),
  bestPositiveRun: z.number().int().min(0),
  currentPositiveRun: z.number().int().min(0),
  bestTotalBricks: z.number().int().min(0),
  currentLeagueMinPoints: z.number().int().min(0),
  currentLeagueMaxPoints: z.number().int().nullable(),
  nextLeague: z.enum(leagueTiers).nullable(),
  pointsToNextLeague: z.number().int().min(0),
  riskPeriodsUsed: z.number().int().min(0),
  riskPeriodsLimit: z.number().int().min(1),
  inRiskZone: z.boolean(),
  pointsBelowCurrentLeagueMin: z.number().int().min(0),
  canDropOnNextEvaluation: z.boolean(),
  ladder: z.array(
    z.object({
      tier: z.enum(leagueTiers),
      minPoints: z.number().int().min(0),
      maxPoints: z.number().int().nullable()
    })
  )
});

export const goalArenaSchema = z.object({
  anchorDate: z.string().date(),
  settings: goalSettingsSchema,
  foundation: foundationSchema,
  challengesSummary: challengesSummarySchema,
  profile: gamificationProfileSchema,
  selfCompetition: selfCompetitionSchema,
  badges: z.array(badgeUnlockSchema)
});

export const goalsHistoryItemSchema = z.object({
  id: z.number().int().positive(),
  eventType: gamificationEventTypeSchema,
  periodType: goalPeriodTypeSchema.nullable(),
  periodKey: z.string().nullable(),
  deltaBricks: z.number().int(),
  deltaXp: z.number().int(),
  createdAt: isoDateSchema
});

export const goalsArenaQuerySchema = z.object({
  anchorDate: z.string().date().optional()
});

export const goalsHistoryQuerySchema = z.object({
  period: goalPeriodTypeSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30)
});

export const goalsRefreshSchema = z.object({
  anchorDate: z.string().date().optional()
});

export const simulateRequestSchema = z.object({
  horizonMonths: z.union([z.literal(3), z.literal(6), z.literal(12)]),
  incomeDeltaPct: z.number().min(-100).max(500),
  variableExpenseDeltaPct: z.number().min(-100).max(500),
  recurringExpenseDeltaPct: z.number().min(-100).max(500),
  oneOffIncomeCents: z.number().int().min(0).default(0),
  oneOffExpenseCents: z.number().int().min(0).default(0)
});

export const simulateSeriesPointSchema = z.object({
  yearMonth: yearMonthSchema,
  projectedIncomeCents: z.number().int(),
  projectedVariableExpenseCents: z.number().int(),
  projectedRecurringExpenseCents: z.number().int(),
  projectedBalanceCents: z.number().int()
});

export const simulateResponseSchema = z.object({
  horizonMonths: z.union([z.literal(3), z.literal(6), z.literal(12)]),
  baselineWindowMonths: z.number().int().positive(),
  baseline: z.object({
    incomeCents: z.number().int(),
    variableExpenseCents: z.number().int(),
    recurringExpenseCents: z.number().int()
  }),
  series: z.array(simulateSeriesPointSchema),
  totals: z.object({
    incomeCents: z.number().int(),
    variableExpenseCents: z.number().int(),
    recurringExpenseCents: z.number().int(),
    balanceCents: z.number().int()
  })
});

export const monthlyReportDataSchema = z.object({
  yearMonth: yearMonthSchema,
  generatedAt: isoDateSchema,
  totals: z.object({
    incomeActualCents: z.number().int(),
    expenseActualCents: z.number().int(),
    balanceActualCents: z.number().int(),
    incomePlannedCents: z.number().int(),
    expensePlannedCents: z.number().int(),
    balancePlannedCents: z.number().int()
  }),
  topExpenseCategories: z.array(
    z.object({
      categoryId: z.number().int().positive(),
      categoryName: z.string().min(1).max(160),
      actualExpenseCents: z.number().int().min(0),
      plannedExpenseCents: z.number().int().min(0)
    })
  ),
  foundation: foundationSchema,
  challengesSummary: challengesSummarySchema,
  profile: gamificationProfileSchema,
  selfCompetition: selfCompetitionSchema,
  insights: z.array(dashboardInsightSchema),
  keyEntries: z.array(
    z.object({
      date: z.string().date(),
      categoryName: z.string().min(1).max(160),
      type: z.enum(categoryTypes),
      status: z.enum(entryStatuses),
      amountCents: z.number().int(),
      note: z.string().max(500).nullable()
    })
  )
});

export const dashboardAnalyticsQuerySchema = z.object({
  period: dashboardPeriodSchema,
  anchorDate: z.string().date().optional(),
  statusMode: dashboardStatusModeSchema.default("ACTUAL"),
  includeInsights: z
    .union([z.boolean(), z.enum(["true", "false"])])
    .optional()
    .transform((value) => {
      if (value === undefined) return true;
      if (typeof value === "boolean") return value;
      return value === "true";
    })
});
