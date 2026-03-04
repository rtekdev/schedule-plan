import type { ChallengePeriod, ChallengeStatus, LeagueTier, Prisma, PrismaClient } from "@prisma/client";
import type {
  ChallengeInstanceDto,
  GoalArenaResponse,
  LeagueTier as SharedLeagueTier,
  GoalPeriodType,
  GoalSettings,
  GoalsHistoryItem,
  SelfCompetitionDto
} from "@schedule/shared";
import { addDaysUTC, addMonthsUTC, isoWeekNumber, monthRangeFromDate, toISODate, toISOYearMonth, weekRange } from "./date";

type DbClient = PrismaClient | Prisma.TransactionClient;

type GoalSettingsRow = {
  id: number;
  weeklyTargetCents: number | null;
  monthlyTargetCents: number | null;
};

const weeklyLookback = 52;
const monthlyLookback = 24;

const WEEK_SUCCESS_BRICKS = 10;
const WEEK_FAIL_BRICKS = -3;
const MONTH_SUCCESS_BRICKS = 30;
const MONTH_FAIL_BRICKS = -9;
const WEEK_SUCCESS_XP = 15;
const MONTH_SUCCESS_XP = 40;
const WEEK_CHALLENGE_XP = 20;
const MONTH_CHALLENGE_XP = 50;
const WEEK_CHALLENGE_BRICKS = 2;
const MONTH_CHALLENGE_BRICKS = 6;
export const riskPeriodsLimit = 2;

export const leagueThresholds: Array<{
  tier: SharedLeagueTier;
  minPoints: number;
  maxPoints: number | null;
}> = [
  { tier: "BRONZE", minPoints: 0, maxPoints: 99 },
  { tier: "SILVER", minPoints: 100, maxPoints: 249 },
  { tier: "GOLD", minPoints: 250, maxPoints: 499 },
  { tier: "PLATINUM", minPoints: 500, maxPoints: null }
];

export async function getOrCreateGoalSettings(db: DbClient, userId: number): Promise<GoalSettingsRow> {
  const existing = await db.goalSettings.findUnique({ where: { userId } });
  if (existing) {
    return existing;
  }

  return db.goalSettings.create({
    data: {
      userId,
      weeklyTargetCents: null,
      monthlyTargetCents: null
    }
  });
}

export function toGoalSettingsPayload(settings: GoalSettingsRow): GoalSettings {
  return {
    weeklyTargetCents: settings.weeklyTargetCents,
    monthlyTargetCents: settings.monthlyTargetCents
  };
}

export function normalizeGoalUpdateInput(input: {
  weeklyTargetCents?: number | null;
  monthlyTargetCents?: number | null;
}) {
  return {
    weeklyTargetCents: input.weeklyTargetCents === undefined ? undefined : input.weeklyTargetCents,
    monthlyTargetCents: input.monthlyTargetCents === undefined ? undefined : input.monthlyTargetCents
  };
}

export function rangeForGoalProgress(anchor: Date): { start: Date; end: Date } {
  const weekStart = weekRange(anchor).start;
  const monthStart = monthRangeFromDate(anchor).start;
  const earliestWeekly = addDaysUTC(weekStart, -7 * (weeklyLookback + 2));
  const earliestMonthly = addMonthsUTC(monthStart, -(monthlyLookback + 2));

  const start = earliestWeekly < earliestMonthly ? earliestWeekly : earliestMonthly;
  const monthEnd = monthRangeFromDate(anchor).end;
  const weekEnd = weekRange(anchor).end;
  const end = monthEnd > weekEnd ? monthEnd : weekEnd;
  return { start, end };
}

export async function buildGoalArena(db: DbClient, userId: number, anchor: Date): Promise<GoalArenaResponse> {
  const settings = toGoalSettingsPayload(await getOrCreateGoalSettings(db, userId));

  await refreshPeriodOutcomes(db, userId, anchor, settings);
  await ensureChallengePacks(db, userId, anchor, settings);
  await evaluateChallenges(db, userId, anchor);
  await unlockBadges(db, userId);

  const profile = await getOrCreateGamificationProfile(db, userId);
  const weekWindow = weekRange(anchor);
  const monthWindow = monthRangeFromDate(anchor);
  const weeklyKey = toWeekKey(weekWindow.start);
  const monthlyKey = toISOYearMonth(monthWindow.start);

  const [weeklyChallenges, monthlyChallenges, recentEvents, badges, completedChallenges] = await Promise.all([
    db.challengeInstance.findMany({
      where: { userId, periodType: "WEEK", periodKey: weeklyKey },
      orderBy: { id: "asc" }
    }),
    db.challengeInstance.findMany({
      where: { userId, periodType: "MONTH", periodKey: monthlyKey },
      orderBy: { id: "asc" }
    }),
    db.gamificationEvent.findMany({
      where: {
        userId,
        eventType: {
          in: ["PERIOD_WIN", "PERIOD_LOSS", "CHALLENGE_COMPLETE"]
        }
      },
      orderBy: { createdAt: "desc" },
      take: 16
    }),
    db.badgeUnlock.findMany({ where: { userId }, orderBy: { unlockedAt: "desc" } }),
    db.challengeInstance.count({ where: { userId, status: "COMPLETED" } })
  ]);

  const allCurrentChallenges = [...weeklyChallenges, ...monthlyChallenges];
  const completedCount = allCurrentChallenges.filter((item) => item.status === "COMPLETED").length;
  const failedCount = allCurrentChallenges.filter((item) => item.status === "FAILED" || item.status === "EXPIRED").length;
  const activeCount = allCurrentChallenges.filter((item) => item.status === "ACTIVE").length;

  const weeklyLastDelta = latestDelta(recentEvents, "WEEK");
  const monthlyLastDelta = latestDelta(recentEvents, "MONTH");
  const totalLastDelta = recentEvents.slice(0, 5).reduce((sum, event) => sum + event.deltaBricks, 0);

  const selfCompetition = buildSelfCompetition(profile, recentEvents);
  const levelMeta = buildLevelMeta(profile.totalXp);

  return {
    anchorDate: toISODate(anchor),
    settings,
    foundation: {
      weeklyBricks: profile.weeklyBricks,
      monthlyBricks: profile.monthlyBricks,
      totalBricks: profile.totalBricks,
      weeklyLastDelta,
      monthlyLastDelta,
      totalLastDelta,
      recentChanges: recentEvents.map((event) => ({
        periodType: (event.periodType as GoalPeriodType | null) ?? "WEEK",
        periodKey: event.periodKey ?? "n/a",
        label: buildEventLabel(event.periodType, event.periodKey),
        deltaBricks: event.deltaBricks,
        deltaXp: event.deltaXp,
        outcome: event.deltaBricks > 0 ? "SUCCESS" : event.deltaBricks < 0 ? "FAIL" : "NO_TARGET",
        createdAt: event.createdAt.toISOString()
      }))
    },
    challengesSummary: {
      weekly: weeklyChallenges.map(mapChallenge),
      monthly: monthlyChallenges.map(mapChallenge),
      completedCount,
      failedCount,
      activeCount
    },
    profile: {
      weeklyBricks: profile.weeklyBricks,
      monthlyBricks: profile.monthlyBricks,
      totalBricks: profile.totalBricks,
      totalXp: profile.totalXp,
      level: profile.level,
      currentLevelXp: levelMeta.currentLevelXp,
      nextLevelXp: levelMeta.nextLevelXp,
      levelProgressPct: levelMeta.levelProgressPct,
      bestWeeklyBricks: profile.bestWeeklyBricks,
      bestMonthlyBricks: profile.bestMonthlyBricks,
      bestTotalBricks: profile.bestTotalBricks
    },
    selfCompetition,
    badges: badges.map((badge) => ({
      badgeCode: badge.badgeCode,
      title: badge.title,
      description: badge.description,
      unlockedAt: badge.unlockedAt.toISOString()
    }))
  };
}

export async function getGoalProfile(db: DbClient, userId: number) {
  const profile = await getOrCreateGamificationProfile(db, userId);
  const levelMeta = buildLevelMeta(profile.totalXp);
  return {
    weeklyBricks: profile.weeklyBricks,
    monthlyBricks: profile.monthlyBricks,
    totalBricks: profile.totalBricks,
    leagueTier: profile.leagueTier,
    leagueRiskPeriods: profile.leagueRiskPeriods,
    totalXp: profile.totalXp,
    level: profile.level,
    currentLevelXp: levelMeta.currentLevelXp,
    nextLevelXp: levelMeta.nextLevelXp,
    levelProgressPct: levelMeta.levelProgressPct,
    bestWeeklyBricks: profile.bestWeeklyBricks,
    bestMonthlyBricks: profile.bestMonthlyBricks,
    bestTotalBricks: profile.bestTotalBricks
  };
}

export async function refreshGoalChallenges(db: DbClient, userId: number, anchor: Date): Promise<GoalArenaResponse> {
  const settings = toGoalSettingsPayload(await getOrCreateGoalSettings(db, userId));
  await ensureChallengePacks(db, userId, anchor, settings);
  await evaluateChallenges(db, userId, anchor);
  await unlockBadges(db, userId);
  return buildGoalArena(db, userId, anchor);
}

export async function claimGoalChallenge(db: DbClient, userId: number, id: number): Promise<ChallengeInstanceDto | null> {
  const challenge = await db.challengeInstance.findFirst({ where: { id, userId } });
  if (!challenge) return null;

  if (challenge.status !== "COMPLETED" || challenge.claimedAt) {
    return mapChallenge(challenge);
  }

  await applyChallengeReward(db, userId, challenge, false);
  const reloaded = await db.challengeInstance.findFirst({ where: { id, userId } });
  return reloaded ? mapChallenge(reloaded) : null;
}

export async function getGoalsHistory(db: DbClient, userId: number, period: GoalPeriodType | undefined, limit: number): Promise<GoalsHistoryItem[]> {
  const events = await db.gamificationEvent.findMany({
    where: {
      userId,
      eventType: {
        in: ["PERIOD_WIN", "PERIOD_LOSS", "CHALLENGE_COMPLETE", "LEVEL_UP", "BADGE_UNLOCK"]
      },
      periodType: period ? period : undefined
    },
    orderBy: { createdAt: "desc" },
    take: limit
  });

  return events.map((event) => ({
    id: event.id,
    eventType: event.eventType,
    periodType: (event.periodType as GoalPeriodType | null) ?? null,
    periodKey: event.periodKey ?? null,
    deltaBricks: event.deltaBricks,
    deltaXp: event.deltaXp,
    createdAt: event.createdAt.toISOString()
  }));
}

async function refreshPeriodOutcomes(db: DbClient, userId: number, anchor: Date, settings: GoalSettings) {
  const currentWeek = weekRange(anchor);
  const previousWeek = { start: addDaysUTC(currentWeek.start, -7), end: currentWeek.start };
  const currentMonth = monthRangeFromDate(anchor);
  const previousMonth = { start: addMonthsUTC(currentMonth.start, -1), end: currentMonth.start };

  await evaluatePeriodOutcome(db, userId, "WEEK", previousWeek.start, previousWeek.end, settings.weeklyTargetCents);
  await evaluatePeriodOutcome(db, userId, "MONTH", previousMonth.start, previousMonth.end, settings.monthlyTargetCents);
}

async function evaluatePeriodOutcome(
  db: DbClient,
  userId: number,
  periodType: GoalPeriodType,
  start: Date,
  end: Date,
  targetCents: number | null
) {
  if (!targetCents || targetCents <= 0) {
    return;
  }

  const periodKey = periodType === "WEEK" ? toWeekKey(start) : toISOYearMonth(start);
  const alreadyEvaluated = await db.gamificationEvent.findFirst({
    where: {
      userId,
      periodType,
      periodKey,
      eventType: {
        in: ["PERIOD_WIN", "PERIOD_LOSS"]
      }
    },
    select: { id: true }
  });

  if (alreadyEvaluated) {
    return;
  }

  const entries = await db.entry.findMany({
    where: {
      userId,
      status: "ACTUAL",
      date: { gte: start, lt: end }
    },
    select: {
      type: true,
      amountCents: true
    }
  });

  const balance = entries.reduce((sum, entry) => sum + (entry.type === "INCOME" ? entry.amountCents : -entry.amountCents), 0);
  const success = balance >= targetCents;

  const deltaBricks = periodType === "WEEK" ? (success ? WEEK_SUCCESS_BRICKS : WEEK_FAIL_BRICKS) : success ? MONTH_SUCCESS_BRICKS : MONTH_FAIL_BRICKS;
  const deltaXp = success ? (periodType === "WEEK" ? WEEK_SUCCESS_XP : MONTH_SUCCESS_XP) : 0;

  await applyProgressEvent(db, userId, {
    eventType: success ? "PERIOD_WIN" : "PERIOD_LOSS",
    periodType,
    periodKey,
    deltaBricks,
    deltaXp,
    payloadJson: {
      balanceCents: balance,
      targetCents,
      startDate: toISODate(start),
      endDate: toISODate(addDaysUTC(end, -1))
    }
  });
}

async function ensureChallengePacks(db: DbClient, userId: number, anchor: Date, settings: GoalSettings) {
  const weekWindow = weekRange(anchor);
  const monthWindow = monthRangeFromDate(anchor);

  await ensurePackForPeriod(db, userId, "WEEK", toWeekKey(weekWindow.start), weekWindow.start, weekWindow.end, settings.weeklyTargetCents);
  await ensurePackForPeriod(db, userId, "MONTH", toISOYearMonth(monthWindow.start), monthWindow.start, monthWindow.end, settings.monthlyTargetCents);
}

async function ensurePackForPeriod(
  db: DbClient,
  userId: number,
  periodType: GoalPeriodType,
  periodKey: string,
  start: Date,
  end: Date,
  targetCents: number | null
) {
  const existingCount = await db.challengeInstance.count({ where: { userId, periodType, periodKey } });
  if (existingCount >= 3) {
    return;
  }

  const challengeRows = await createChallengePack(db, userId, periodType, periodKey, start, end, targetCents);
  if (challengeRows.length === 0) {
    return;
  }

  await db.challengeInstance.createMany({ data: challengeRows });
}

async function createChallengePack(
  db: DbClient,
  userId: number,
  periodType: GoalPeriodType,
  periodKey: string,
  start: Date,
  end: Date,
  targetCents: number | null
): Promise<Prisma.ChallengeInstanceCreateManyInput[]> {
  const savingsTarget = Math.max(
    1,
    targetCents ?? (periodType === "WEEK" ? 10_000 : 40_000)
  );

  const categoryBaseline = await db.entry.groupBy({
    by: ["categoryId"],
    where: {
      userId,
      status: "ACTUAL",
      type: "EXPENSE",
      date: {
        gte: periodType === "WEEK" ? addDaysUTC(start, -28) : addMonthsUTC(start, -3),
        lt: start
      }
    },
    _sum: { amountCents: true },
    orderBy: { _sum: { amountCents: "desc" } },
    take: 1
  });

  const categoryId = categoryBaseline[0]?.categoryId ?? null;
  const categoryExpense = categoryBaseline[0]?._sum.amountCents ?? (periodType === "WEEK" ? 25_000 : 80_000);
  const categoryCapTarget = Math.max(1_000, Math.round(categoryExpense * 0.9));

  const categoryName = categoryId
    ? (await db.category.findFirst({ where: { id: categoryId, userId }, select: { name: true } }))?.name ?? "Wybrana kategoria"
    : "Wydatki zmienne";

  const consistencyTarget = periodType === "WEEK" ? 4 : 16;
  const xpReward = periodType === "WEEK" ? WEEK_CHALLENGE_XP : MONTH_CHALLENGE_XP;
  const brickReward = periodType === "WEEK" ? WEEK_CHALLENGE_BRICKS : MONTH_CHALLENGE_BRICKS;

  const baseMeta = {
    periodStart: toISODate(start),
    periodEnd: toISODate(end)
  };

  return [
    {
      userId,
      periodType,
      periodKey,
      challengeType: "SAVINGS",
      title: periodType === "WEEK" ? "Wyzwanie: Tygodniowa poduszka" : "Wyzwanie: Miesięczna poduszka",
      description: `Osiągnij saldo co najmniej ${(savingsTarget / 100).toFixed(2)} PLN.`,
      targetValue: savingsTarget,
      actualValue: 0,
      status: "ACTIVE",
      xpReward,
      brickReward,
      metaJson: baseMeta
    },
    {
      userId,
      periodType,
      periodKey,
      challengeType: "CATEGORY_CAP",
      title: "Wyzwanie: Limit kategorii",
      description: `Utrzymaj koszty kategorii \"${categoryName}\" poniżej ${(categoryCapTarget / 100).toFixed(2)} PLN.`,
      targetValue: categoryCapTarget,
      actualValue: 0,
      status: "ACTIVE",
      xpReward,
      brickReward,
      metaJson: {
        ...baseMeta,
        categoryId,
        categoryName
      }
    },
    {
      userId,
      periodType,
      periodKey,
      challengeType: "CONSISTENCY",
      title: "Wyzwanie: Regularność",
      description: `Dodawaj wpisy co najmniej przez ${consistencyTarget} dni w tym okresie.`,
      targetValue: consistencyTarget,
      actualValue: 0,
      status: "ACTIVE",
      xpReward,
      brickReward,
      metaJson: baseMeta
    }
  ];
}

async function evaluateChallenges(db: DbClient, userId: number, anchor: Date) {
  const active = await db.challengeInstance.findMany({
    where: { userId, status: "ACTIVE" },
    orderBy: { id: "asc" }
  });

  for (const challenge of active) {
    const meta = toMeta(challenge.metaJson);
    const periodStart = parseMetaDate(meta.periodStart);
    const periodEnd = parseMetaDate(meta.periodEnd);
    if (!periodStart || !periodEnd) {
      continue;
    }

    const actualValue = await computeChallengeActual(
      db,
      userId,
      challenge.challengeType,
      periodStart,
      periodEnd,
      parseMetaNumber(meta.categoryId)
    );
    const completed = isChallengeCompleted(challenge.challengeType, actualValue, challenge.targetValue);
    const expired = anchor >= periodEnd;

    let status: ChallengeStatus = "ACTIVE";
    if (completed) {
      status = "COMPLETED";
    } else if (expired) {
      status = "FAILED";
    }

    if (status !== "ACTIVE") {
      const updated = await db.challengeInstance.update({
        where: { id: challenge.id },
        data: {
          actualValue,
          status,
          evaluatedAt: new Date()
        }
      });

      if (status === "COMPLETED" && !updated.claimedAt) {
        await applyChallengeReward(db, userId, updated, true);
      }
    } else if (actualValue !== challenge.actualValue) {
      await db.challengeInstance.update({
        where: { id: challenge.id },
        data: { actualValue }
      });
    }
  }
}

async function applyChallengeReward(db: DbClient, userId: number, challenge: {
  id: number;
  periodType: GoalPeriodType;
  periodKey: string;
  challengeType: string;
  xpReward: number;
  brickReward: number;
  claimedAt: Date | null;
}, setClaimedAt: boolean) {
  if (challenge.claimedAt) return;

  await applyProgressEvent(db, userId, {
    eventType: "CHALLENGE_COMPLETE",
    periodType: challenge.periodType,
    periodKey: challenge.periodKey,
    deltaBricks: challenge.brickReward,
    deltaXp: challenge.xpReward,
    payloadJson: {
      challengeId: challenge.id,
      challengeType: challenge.challengeType
    }
  });

  if (setClaimedAt) {
    await db.challengeInstance.update({
      where: { id: challenge.id },
      data: { claimedAt: new Date() }
    });
  }
}

async function computeChallengeActual(
  db: DbClient,
  userId: number,
  challengeType: "SAVINGS" | "CATEGORY_CAP" | "CONSISTENCY",
  start: Date,
  end: Date,
  categoryId: number | null
) {
  if (challengeType === "SAVINGS") {
    const rows = await db.entry.findMany({
      where: {
        userId,
        status: "ACTUAL",
        date: { gte: start, lt: end }
      },
      select: {
        type: true,
        amountCents: true
      }
    });

    return rows.reduce((sum, entry) => sum + (entry.type === "INCOME" ? entry.amountCents : -entry.amountCents), 0);
  }

  if (challengeType === "CATEGORY_CAP") {
    const aggregate = await db.entry.aggregate({
      _sum: { amountCents: true },
      where: {
        userId,
        status: "ACTUAL",
        type: "EXPENSE",
        categoryId: categoryId && categoryId > 0 ? categoryId : undefined,
        date: { gte: start, lt: end }
      }
    });

    return aggregate._sum.amountCents ?? 0;
  }

  const rows = await db.entry.findMany({
    where: {
      userId,
      status: "ACTUAL",
      date: { gte: start, lt: end }
    },
    select: { date: true },
    distinct: ["date"]
  });

  const distinctDays = new Set(rows.map((row) => toISODate(row.date))).size;
  return distinctDays;
}

function isChallengeCompleted(challengeType: "SAVINGS" | "CATEGORY_CAP" | "CONSISTENCY", actualValue: number, targetValue: number) {
  if (challengeType === "CATEGORY_CAP") {
    return actualValue <= targetValue;
  }
  return actualValue >= targetValue;
}

async function applyProgressEvent(
  db: DbClient,
  userId: number,
  event: {
    eventType: "PERIOD_WIN" | "PERIOD_LOSS" | "CHALLENGE_COMPLETE";
    periodType: GoalPeriodType;
    periodKey: string;
    deltaBricks: number;
    deltaXp: number;
    payloadJson: Prisma.InputJsonValue;
  }
) {
  const profile = await getOrCreateGamificationProfile(db, userId);

  const nextWeeklyBricks = event.periodType === "WEEK" ? clampMin0(profile.weeklyBricks + event.deltaBricks) : profile.weeklyBricks;
  const nextMonthlyBricks = event.periodType === "MONTH" ? clampMin0(profile.monthlyBricks + event.deltaBricks) : profile.monthlyBricks;
  const nextTotalBricks = nextWeeklyBricks + nextMonthlyBricks;
  const nextTotalXp = clampMin0(profile.totalXp + event.deltaXp);

  const previousLevel = profile.level;
  const nextLevel = levelFromXp(nextTotalXp);
  const leagueUpdate = applyLeagueRiskAndDemotion(
    profile.leagueTier,
    profile.leagueRiskPeriods,
    nextTotalBricks,
    event.eventType === "PERIOD_WIN" || event.eventType === "PERIOD_LOSS"
  );

  await db.gamificationProfile.update({
    where: { id: profile.id },
    data: {
      weeklyBricks: nextWeeklyBricks,
      monthlyBricks: nextMonthlyBricks,
      totalBricks: nextTotalBricks,
      leagueTier: leagueUpdate.leagueTier,
      leagueRiskPeriods: leagueUpdate.leagueRiskPeriods,
      totalXp: nextTotalXp,
      level: nextLevel,
      bestWeeklyBricks: Math.max(profile.bestWeeklyBricks, nextWeeklyBricks),
      bestMonthlyBricks: Math.max(profile.bestMonthlyBricks, nextMonthlyBricks),
      bestTotalBricks: Math.max(profile.bestTotalBricks, nextTotalBricks)
    }
  });
  await db.gamificationEvent.create({
    data: {
      userId,
      eventType: event.eventType,
      periodType: event.periodType,
      periodKey: event.periodKey,
      deltaBricks: event.deltaBricks,
      deltaXp: event.deltaXp,
      payloadJson: event.payloadJson
    }
  });

  if (nextLevel > previousLevel) {
    await db.gamificationEvent.create({
      data: {
        userId,
        eventType: "LEVEL_UP",
        periodType: event.periodType,
        periodKey: event.periodKey,
        deltaBricks: 0,
        deltaXp: 0,
        payloadJson: {
          fromLevel: previousLevel,
          toLevel: nextLevel
        }
      }
    });
  }
}

async function unlockBadges(db: DbClient, userId: number) {
  const [profile, completedChallenges] = await Promise.all([
    getOrCreateGamificationProfile(db, userId),
    db.challengeInstance.count({ where: { userId, status: "COMPLETED" } })
  ]);

  const badgeCandidates = [
    {
      code: "FIRST_BRICK",
      title: "Pierwsze punkty stabilności",
      description: "Zdobądź pierwsze Punkty Stabilności.",
      condition: profile.totalBricks >= 1
    },
    {
      code: "FOUNDATION_100",
      title: "Stabilność 100",
      description: "Uzbieraj 100 Punktów Stabilności.",
      condition: profile.totalBricks >= 100
    },
    {
      code: "LEVEL_5",
      title: "Poziom 5",
      description: "Osiągnij 5 poziom doświadczenia.",
      condition: profile.level >= 5
    },
    {
      code: "CHALLENGE_10",
      title: "Weteran wyzwań",
      description: "Ukończ 10 wyzwań.",
      condition: completedChallenges >= 10
    }
  ];

  for (const candidate of badgeCandidates) {
    if (!candidate.condition) continue;

    const existing = await db.badgeUnlock.findUnique({ where: { userId_badgeCode: { userId, badgeCode: candidate.code } } });
    if (existing) continue;

    await db.badgeUnlock.create({
      data: {
        userId,
        badgeCode: candidate.code,
        title: candidate.title,
        description: candidate.description
      }
    });
    await db.gamificationEvent.create({
      data: {
        userId,
        eventType: "BADGE_UNLOCK",
        deltaBricks: 0,
        deltaXp: 0,
        payloadJson: {
          badgeCode: candidate.code,
          title: candidate.title
        }
      }
    });
  }
}

async function getOrCreateGamificationProfile(db: DbClient, userId: number) {
  const existing = await db.gamificationProfile.findUnique({ where: { userId } });
  if (existing) {
    return existing;
  }

  return db.gamificationProfile.create({
    data: {
      userId,
      weeklyBricks: 0,
      monthlyBricks: 0,
      totalBricks: 0,
      leagueTier: "BRONZE",
      leagueRiskPeriods: 0,
      totalXp: 0,
      level: 1,
      bestWeeklyBricks: 0,
      bestMonthlyBricks: 0,
      bestTotalBricks: 0
    }
  });
}

function mapChallenge(challenge: {
  id: number;
  periodType: ChallengePeriod;
  periodKey: string;
  challengeType: string;
  title: string;
  description: string;
  targetValue: number;
  actualValue: number;
  status: ChallengeStatus;
  xpReward: number;
  brickReward: number;
  metaJson: Prisma.JsonValue | null;
  createdAt: Date;
  evaluatedAt: Date | null;
  claimedAt: Date | null;
}): ChallengeInstanceDto {
  return {
    id: challenge.id,
    periodType: challenge.periodType,
    periodKey: challenge.periodKey,
    challengeType: challenge.challengeType as ChallengeInstanceDto["challengeType"],
    title: challenge.title,
    description: challenge.description,
    targetValue: challenge.targetValue,
    actualValue: challenge.actualValue,
    status: challenge.status,
    xpReward: challenge.xpReward,
    brickReward: challenge.brickReward,
    meta: toMeta(challenge.metaJson),
    createdAt: challenge.createdAt.toISOString(),
    evaluatedAt: challenge.evaluatedAt?.toISOString() ?? null,
    claimedAt: challenge.claimedAt?.toISOString() ?? null
  };
}

function buildSelfCompetition(profile: {
  leagueTier: LeagueTier;
  leagueRiskPeriods: number;
  totalBricks: number;
  bestTotalBricks: number;
}, events: Array<{ deltaBricks: number; periodType: ChallengePeriod | null }>): SelfCompetitionDto {
  const preview = computeLeaguePreview(profile.leagueTier, profile.totalBricks, profile.leagueRiskPeriods);

  const weekDeltas = events.filter((event) => event.periodType === "WEEK").map((event) => event.deltaBricks);
  const monthDeltas = events.filter((event) => event.periodType === "MONTH").map((event) => event.deltaBricks);

  let bestPositiveRun = 0;
  let currentPositiveRun = 0;
  let rolling = 0;

  for (let i = events.length - 1; i >= 0; i -= 1) {
    const event = events[i];
    if (!event || event.deltaBricks <= 0) {
      rolling = 0;
    } else {
      rolling += 1;
      bestPositiveRun = Math.max(bestPositiveRun, rolling);
    }
  }

  for (let i = 0; i < events.length; i += 1) {
    const event = events[i];
    if (!event || event.deltaBricks <= 0) {
      break;
    }
    currentPositiveRun += 1;
  }

  return {
    league: preview.currentLeague,
    bestWeekDeltaBricks: weekDeltas.length > 0 ? Math.max(...weekDeltas) : 0,
    bestMonthDeltaBricks: monthDeltas.length > 0 ? Math.max(...monthDeltas) : 0,
    bestPositiveRun,
    currentPositiveRun,
    bestTotalBricks: profile.bestTotalBricks,
    currentLeagueMinPoints: preview.currentLeagueMinPoints,
    currentLeagueMaxPoints: preview.currentLeagueMaxPoints,
    nextLeague: preview.nextLeague,
    pointsToNextLeague: preview.pointsToNextLeague,
    riskPeriodsUsed: preview.riskPeriodsUsed,
    riskPeriodsLimit: preview.riskPeriodsLimit,
    inRiskZone: preview.inRiskZone,
    pointsBelowCurrentLeagueMin: preview.pointsBelowCurrentLeagueMin,
    canDropOnNextEvaluation: preview.canDropOnNextEvaluation,
    ladder: preview.ladder
  };
}

function toWeekKey(date: Date) {
  const week = String(isoWeekNumber(date)).padStart(2, "0");
  return `${date.getUTCFullYear()}-W${week}`;
}

function buildEventLabel(periodType: ChallengePeriod | null, periodKey: string | null) {
  if (!periodType || !periodKey) return "Zmiana";
  if (periodType === "WEEK") {
    return `Tydzień ${periodKey}`;
  }
  return `Miesiąc ${periodKey}`;
}

function latestDelta(events: Array<{ periodType: ChallengePeriod | null; deltaBricks: number }>, periodType: GoalPeriodType) {
  const found = events.find((event) => event.periodType === periodType);
  return found?.deltaBricks ?? 0;
}

function levelFromXp(totalXp: number) {
  return Math.max(1, Math.floor(totalXp / 100) + 1);
}

export function resolveLeagueByPoints(points: number): SharedLeagueTier {
  if (points >= 500) return "PLATINUM";
  if (points >= 250) return "GOLD";
  if (points >= 100) return "SILVER";
  return "BRONZE";
}

export function computeLeaguePreview(currentLeague: SharedLeagueTier, points: number, riskPeriodsUsed: number) {
  const currentIndex = leagueThresholds.findIndex((item) => item.tier === currentLeague);
  const current = leagueThresholds[currentIndex] ?? leagueThresholds[0];
  const next = currentIndex >= 0 && currentIndex < leagueThresholds.length - 1 ? leagueThresholds[currentIndex + 1] : null;
  const pointsToNextLeague = next ? Math.max(0, next.minPoints - points) : 0;
  const pointsBelowCurrentLeagueMin = Math.max(0, current ? current.minPoints - points : 0);

  return {
    currentLeague,
    currentLeagueMinPoints: current?.minPoints ?? 0,
    currentLeagueMaxPoints: current?.maxPoints ?? null,
    nextLeague: next?.tier ?? null,
    pointsToNextLeague,
    riskPeriodsUsed,
    riskPeriodsLimit,
    inRiskZone: currentLeague !== "BRONZE" && riskPeriodsUsed > 0,
    pointsBelowCurrentLeagueMin,
    canDropOnNextEvaluation: currentLeague !== "BRONZE" && riskPeriodsUsed >= riskPeriodsLimit - 1 && pointsBelowCurrentLeagueMin > 0,
    ladder: leagueThresholds
  };
}

export function applyLeagueRiskAndDemotion(
  currentLeague: SharedLeagueTier,
  currentRiskPeriods: number,
  points: number,
  isPeriodEvaluation: boolean
): { leagueTier: SharedLeagueTier; leagueRiskPeriods: number } {
  const pointsLeague = resolveLeagueByPoints(points);
  const currentIndex = leagueThresholds.findIndex((item) => item.tier === currentLeague);
  const pointsIndex = leagueThresholds.findIndex((item) => item.tier === pointsLeague);
  const currentThreshold = leagueThresholds[currentIndex] ?? leagueThresholds[0];

  if (pointsIndex > currentIndex) {
    return { leagueTier: pointsLeague, leagueRiskPeriods: 0 };
  }

  if (!isPeriodEvaluation) {
    return { leagueTier: currentLeague, leagueRiskPeriods: currentRiskPeriods };
  }

  if (currentLeague === "BRONZE") {
    return { leagueTier: "BRONZE", leagueRiskPeriods: 0 };
  }

  if (points >= (currentThreshold?.minPoints ?? 0)) {
    return { leagueTier: currentLeague, leagueRiskPeriods: 0 };
  }

  const nextRisk = currentRiskPeriods + 1;
  if (nextRisk >= riskPeriodsLimit) {
    const demotedIndex = Math.max(0, currentIndex - 1);
    const demotedTier = leagueThresholds[demotedIndex]?.tier ?? "BRONZE";
    return { leagueTier: demotedTier, leagueRiskPeriods: 0 };
  }

  return {
    leagueTier: currentLeague,
    leagueRiskPeriods: nextRisk
  };
}

function buildLevelMeta(totalXp: number) {
  const level = levelFromXp(totalXp);
  const currentLevelXp = totalXp - (level - 1) * 100;
  const nextLevelXp = level * 100;
  const levelProgressPct = Math.round((currentLevelXp / 100) * 100);
  return {
    level,
    currentLevelXp,
    nextLevelXp,
    levelProgressPct
  };
}

function clampMin0(value: number) {
  return Math.max(0, value);
}

function toMeta(input: Prisma.JsonValue | null): Record<string, string | number | boolean | null> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {};
  }

  const out: Record<string, string | number | boolean | null> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean" || value === null) {
      out[key] = value;
    }
  }

  return out;
}

function parseMetaDate(value: string | number | boolean | null | undefined) {
  if (typeof value !== "string") {
    return null;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return parsed;
}

function parseMetaNumber(value: string | number | boolean | null | undefined) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.round(value);
  }
  return null;
}
