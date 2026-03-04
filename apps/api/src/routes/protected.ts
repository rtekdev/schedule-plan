import {
  createCategorySchema,
  createEntrySchema,
  createRecurringRuleSchema,
  createScenarioSchema,
  createWishlistSchema,
  dashboardAnalyticsQuerySchema,
  goalsArenaQuerySchema,
  goalsHistoryQuerySchema,
  goalsRefreshSchema,
  listEntriesQuerySchema,
  simulateRequestSchema,
  updateOnboardingStepSchema,
  updateGoalSettingsSchema,
  updateCategorySchema,
  updateEntrySchema,
  updateRecurringRuleSchema,
  updateScenarioSchema,
  updateUserSettingsSchema,
  updateWishlistSchema,
  wishlistContributionSchema,
  upsertBudgetSchema,
  yearMonthSchema
} from "@schedule/shared";
import { Prisma } from "@prisma/client";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z, ZodError } from "zod";
import {
  addDaysUTC,
  addMonthsUTC,
  addYearsUTC,
  monthRangeFromDate,
  monthRange,
  parseISODate,
  parseYearMonth,
  toISODate,
  toISOYearMonth
} from "../lib/date";
import { prisma } from "../lib/prisma";
import { nextDate } from "../lib/recurring";
import { buildDashboardSummary } from "../lib/dashboard";
import { buildDashboardAnalytics, resolveAnalyticsRange } from "../lib/dashboard-analytics";
import { buildDashboardInsights } from "../lib/insights";
import { baselineWindowMonths, buildSimulation } from "../lib/simulation";
import {
  buildGoalArena,
  claimGoalChallenge,
  getGoalProfile,
  getGoalsHistory,
  getOrCreateGoalSettings,
  refreshGoalChallenges,
  toGoalSettingsPayload
} from "../lib/goals";
import { renderMonthlyReportHtml } from "../lib/report";

const idParamsSchema = z.object({ id: z.coerce.number().int().positive() });
const yearMonthParamsSchema = z.object({ yearMonth: yearMonthSchema });
const dashboardQuerySchema = z.object({ yearMonth: yearMonthSchema });
const recurringGenerateSchema = z.object({ yearMonth: yearMonthSchema.optional() });
const recurringDueQuerySchema = z.object({ date: z.string().date().optional() });
const recurringDecisionSchema = z.object({
  action: z.enum(["ACCEPT", "REJECT"]),
  note: z.string().trim().max(300).optional(),
  adjustment: z
    .object({
      name: z.string().trim().min(1).max(120).optional(),
      categoryId: z.number().int().positive().optional(),
      type: z.enum(["EXPENSE", "INCOME"]).optional(),
      amountCents: z.number().int().min(1).optional(),
      frequency: z.enum(["WEEKLY", "MONTHLY", "YEARLY"]).optional(),
      nextRunDate: z.string().date().optional(),
      note: z.string().max(500).nullable().optional()
    })
    .optional()
});
const defaultExpenseCategories = [
  "Mieszkanie",
  "Jedzenie",
  "Transport",
  "Zdrowie",
  "Rozrywka",
  "Subskrypcje"
] as const;
const defaultIncomeCategories = ["Pensja", "Premia", "Dodatkowe zlecenia"] as const;

async function getOrCreateUserSettings(userId: number) {
  const current = await prisma.userSettings.findUnique({ where: { userId } });
  if (current) {
    return current;
  }

  return prisma.userSettings.create({
    data: {
      userId,
      locale: "pl-PL",
      currency: "PLN",
      onboardingStep: "WELCOME"
    }
  });
}

function parseBody<S extends z.ZodTypeAny>(schema: S, value: unknown): z.output<S> {
  return schema.parse(value);
}

function parseParams<S extends z.ZodTypeAny>(schema: S, value: unknown): z.output<S> {
  return schema.parse(value);
}

function parseQuery<S extends z.ZodTypeAny>(schema: S, value: unknown): z.output<S> {
  return schema.parse(value);
}

function previousAnchorForPeriod(period: "WEEK" | "MONTH" | "YEAR", anchor: Date) {
  if (period === "WEEK") return addDaysUTC(anchor, -7);
  if (period === "MONTH") return addMonthsUTC(anchor, -1);
  return addYearsUTC(anchor, -1);
}

async function buildMonthlyReportData(userId: number, yearMonth: string) {
  const { year, month } = parseYearMonth(yearMonth);
  const anchor = new Date(Date.UTC(year, month - 1, 15));
  const monthAnalyticsRange = resolveAnalyticsRange("MONTH", anchor);

  const entries = await prisma.entry.findMany({
    where: {
      userId,
      date: { gte: monthAnalyticsRange.start, lt: monthAnalyticsRange.end }
    },
    include: { category: true },
    orderBy: [{ amountCents: "desc" }, { date: "desc" }]
  });

  const analytics = buildDashboardAnalytics(
    "MONTH",
    "COMPARE",
    entries.map((entry) => ({
      amountCents: entry.amountCents,
      type: entry.type,
      status: entry.status,
      categoryId: entry.categoryId,
      categoryName: entry.category.name,
      date: entry.date
    })),
    monthAnalyticsRange
  );

  const previousRange = resolveAnalyticsRange("MONTH", addMonthsUTC(anchor, -1));
  const previousEntries = await prisma.entry.findMany({
    where: {
      userId,
      date: { gte: previousRange.start, lt: previousRange.end }
    },
    include: { category: true }
  });
  const previousAnalytics = buildDashboardAnalytics(
    "MONTH",
    "ACTUAL",
    previousEntries.map((entry) => ({
      amountCents: entry.amountCents,
      type: entry.type,
      status: entry.status,
      categoryId: entry.categoryId,
      categoryName: entry.category.name,
      date: entry.date
    })),
    previousRange
  );

  const goalArena = await buildGoalArena(prisma, userId, anchor);

  const budgetMonth = await prisma.budgetMonth.findUnique({
    where: { year_month: { userId, year, month } },
    include: { limits: true }
  });
  const budgetLimitCents = budgetMonth?.limits.reduce((sum, item) => sum + item.limitCents, 0) ?? 0;
  const budgetSpent = await prisma.entry.aggregate({
    _sum: { amountCents: true },
    where: {
      userId,
      type: "EXPENSE",
      status: "ACTUAL",
      date: { gte: monthAnalyticsRange.start, lt: monthAnalyticsRange.end }
    }
  });
  const recurringNeedsReviewCount = await prisma.recurringRule.count({ where: { userId, needsReview: true } });

  const insights = buildDashboardInsights({
    totals: analytics.totals,
    previousTotals: previousAnalytics.totals,
    categoryBreakdown: analytics.categoryBreakdown,
    budgetUsage: budgetLimitCents > 0 ? { limitCents: budgetLimitCents, spentCents: budgetSpent._sum.amountCents ?? 0 } : null,
    recurringNeedsReviewCount,
    foundation: goalArena.foundation,
    challengesSummary: goalArena.challengesSummary,
    selfCompetition: goalArena.selfCompetition
  });

  return {
    yearMonth,
    generatedAt: new Date().toISOString(),
    totals: analytics.totals,
    topExpenseCategories: analytics.topExpenseCategories,
    foundation: goalArena.foundation,
    challengesSummary: goalArena.challengesSummary,
    profile: goalArena.profile,
    selfCompetition: goalArena.selfCompetition,
    insights,
    keyEntries: entries.slice(0, 20).map((entry) => ({
      date: toISODate(entry.date),
      categoryName: entry.category.name,
      type: entry.type,
      status: entry.status,
      amountCents: entry.amountCents,
      note: entry.note ?? null
    }))
  };
}

export async function registerProtectedRoutes(app: FastifyInstance) {
  app.addHook("preHandler", app.authenticate);

  app.get("/categories", async (request) => {
    const userId = request.authUser.userId;
    return prisma.category.findMany({ where: { userId }, orderBy: [{ type: "asc" }, { name: "asc" }] });
  });

  app.post("/categories", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const input = parseBody(createCategorySchema, request.body);
      const created = await prisma.category.create({ data: { ...input, userId } });
      reply.code(201);
      return created;
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane kategorii", issues: error.issues };
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        reply.code(409);
        return { message: "Kategoria już istnieje" };
      }
      throw error;
    }
  });

  app.patch("/categories/:id", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const { id } = parseParams(idParamsSchema, request.params);
      const input = parseBody(updateCategorySchema, request.body);
      const owned = await prisma.category.findFirst({ where: { id, userId } });
      if (!owned) {
        reply.code(404);
        return { message: "Nie znaleziono kategorii" };
      }
      const updated = await prisma.category.update({
        where: { id },
        data: input
      });
      return updated;
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane kategorii", issues: error.issues };
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        reply.code(404);
        return { message: "Nie znaleziono kategorii" };
      }
      throw error;
    }
  });

  app.delete("/categories/:id", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const { id } = parseParams(idParamsSchema, request.params);
      const result = await prisma.category.deleteMany({ where: { id, userId } });
      if (result.count === 0) {
        reply.code(404);
        return { message: "Nie znaleziono kategorii" };
      }
      reply.code(204);
      return null;
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawny identyfikator kategorii", issues: error.issues };
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
        reply.code(409);
        return { message: "Kategoria jest używana przez inne rekordy" };
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        reply.code(404);
        return { message: "Nie znaleziono kategorii" };
      }
      throw error;
    }
  });

  app.get("/entries", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const query = parseQuery(listEntriesQuerySchema, request.query);
      const where: Prisma.EntryWhereInput = { userId };

      if (query.status) where.status = query.status;
      if (query.type) where.type = query.type;
      if (query.yearMonth) {
        const { start, end } = monthRange(query.yearMonth);
        where.date = {
          gte: start,
          lt: end
        };
      }

      return prisma.entry.findMany({
        where,
        include: { category: true },
        orderBy: [{ date: "desc" }, { createdAt: "desc" }]
      });
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne parametry zapytania wpisów", issues: error.issues };
      }
      throw error;
    }
  });

  app.post("/entries", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const input = parseBody(createEntrySchema, request.body);
      const created = await prisma.entry.create({
        data: {
          ...input,
          userId,
          date: new Date(`${input.date}T00:00:00.000Z`)
        },
        include: { category: true }
      });
      reply.code(201);
      return created;
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane wpisu", issues: error.issues };
      }
      throw error;
    }
  });

  app.patch("/entries/:id", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const { id } = parseParams(idParamsSchema, request.params);
      const input = parseBody(updateEntrySchema, request.body);
      const owned = await prisma.entry.findFirst({ where: { id, userId } });
      if (!owned) {
        reply.code(404);
        return { message: "Nie znaleziono wpisu" };
      }
      const updated = await prisma.entry.update({
        where: { id },
        data: {
          ...input,
          date: input.date ? new Date(`${input.date}T00:00:00.000Z`) : undefined
        },
        include: { category: true }
      });
      return updated;
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane wpisu", issues: error.issues };
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        reply.code(404);
        return { message: "Nie znaleziono wpisu" };
      }
      throw error;
    }
  });

  app.delete("/entries/:id", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const { id } = parseParams(idParamsSchema, request.params);
      const result = await prisma.entry.deleteMany({ where: { id, userId } });
      if (result.count === 0) {
        reply.code(404);
        return { message: "Nie znaleziono wpisu" };
      }
      reply.code(204);
      return null;
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawny identyfikator wpisu", issues: error.issues };
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        reply.code(404);
        return { message: "Nie znaleziono wpisu" };
      }
      throw error;
    }
  });

  app.get("/recurring-rules", async (request) => {
    const userId = request.authUser.userId;
    return prisma.recurringRule.findMany({ where: { userId }, include: { category: true }, orderBy: { createdAt: "desc" } });
  });

  app.get("/recurring-rules/due", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const query = parseQuery(recurringDueQuerySchema, request.query);
      const targetDate = query.date ?? new Date().toISOString().slice(0, 10);
      const until = new Date(`${targetDate}T23:59:59.999Z`);

      return prisma.recurringRule.findMany({
        where: {
          userId,
          nextRunDate: { lte: until },
          needsReview: false
        },
        include: { category: true },
        orderBy: { nextRunDate: "asc" }
      });
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne parametry zapytania reguł cyklicznych", issues: error.issues };
      }
      throw error;
    }
  });

  app.post("/recurring-rules", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const input = parseBody(createRecurringRuleSchema, request.body);
      const created = await prisma.recurringRule.create({
        data: {
          ...input,
          userId,
          nextRunDate: new Date(`${input.nextRunDate}T00:00:00.000Z`)
        },
        include: { category: true }
      });
      reply.code(201);
      return created;
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane reguły cyklicznej", issues: error.issues };
      }
      throw error;
    }
  });

  app.patch("/recurring-rules/:id", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const { id } = parseParams(idParamsSchema, request.params);
      const input = parseBody(updateRecurringRuleSchema, request.body);
      const hasInput = Object.keys(input).length > 0;
      const owned = await prisma.recurringRule.findFirst({ where: { id, userId } });
      if (!owned) {
        reply.code(404);
        return { message: "Nie znaleziono reguły cyklicznej" };
      }
      const updated = await prisma.recurringRule.update({
        where: { id },
        data: {
          ...input,
          nextRunDate: input.nextRunDate ? new Date(`${input.nextRunDate}T00:00:00.000Z`) : undefined,
          needsReview: hasInput ? false : undefined,
          lastRejectedAt: hasInput ? null : undefined,
          lastDecisionNote: hasInput ? null : undefined
        },
        include: { category: true }
      });
      return updated;
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane reguły cyklicznej", issues: error.issues };
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        reply.code(404);
        return { message: "Nie znaleziono reguły cyklicznej" };
      }
      throw error;
    }
  });

  app.delete("/recurring-rules/:id", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const { id } = parseParams(idParamsSchema, request.params);
      const result = await prisma.recurringRule.deleteMany({ where: { id, userId } });
      if (result.count === 0) {
        reply.code(404);
        return { message: "Nie znaleziono reguły cyklicznej" };
      }
      reply.code(204);
      return null;
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawny identyfikator reguły cyklicznej", issues: error.issues };
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        reply.code(404);
        return { message: "Nie znaleziono reguły cyklicznej" };
      }
      throw error;
    }
  });

  app.post("/recurring-rules/:id/generate", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const { id } = parseParams(idParamsSchema, request.params);
      const query = parseQuery(recurringGenerateSchema, request.query);

      const rule = await prisma.recurringRule.findFirst({ where: { id, userId } });
      if (!rule) {
        reply.code(404);
        return { message: "Nie znaleziono reguły cyklicznej" };
      }

      const targetMonth = query.yearMonth ?? rule.nextRunDate.toISOString().slice(0, 7);
      const { start, end } = monthRange(targetMonth);
      let cursor = new Date(rule.nextRunDate);

      const rows: Array<{
        userId: number;
        categoryId: number;
        type: typeof rule.type;
        status: "PLANNED";
        amountCents: number;
        date: Date;
        note?: string;
        recurringRuleId: number;
      }> = [];

      while (cursor < end) {
        if (cursor >= start) {
          rows.push({
            categoryId: rule.categoryId,
            type: rule.type,
            status: "PLANNED",
            amountCents: rule.amountCents,
            userId,
            date: new Date(cursor),
            note: rule.note ?? undefined,
            recurringRuleId: rule.id
          });
        }
        cursor = nextDate(cursor, rule.frequency);
      }

      if (rows.length > 0) {
        await prisma.entry.createMany({ data: rows });
      }

      await prisma.recurringRule.update({
        where: { id: rule.id },
        data: { nextRunDate: cursor }
      });

      return { generatedCount: rows.length, nextRunDate: cursor.toISOString() };
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane generowania wpisów cyklicznych", issues: error.issues };
      }
      throw error;
    }
  });

  app.post("/recurring-rules/:id/decision", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const { id } = parseParams(idParamsSchema, request.params);
      const input = parseBody(recurringDecisionSchema, request.body);

      const rule = await prisma.recurringRule.findFirst({ where: { id, userId } });
      if (!rule) {
        reply.code(404);
        return { message: "Nie znaleziono reguły cyklicznej" };
      }

      if (input.action === "REJECT") {
        const rejected = await prisma.recurringRule.update({
          where: { id },
          data: {
            needsReview: true,
            lastRejectedAt: new Date(),
            lastDecisionNote: input.note || "Odrzucono podczas logowania"
          },
          include: { category: true }
        });
        return { action: "REJECT", rule: rejected };
      }

      const adjusted = input.adjustment ?? {};
      const initialRunDate = adjusted.nextRunDate
        ? new Date(`${adjusted.nextRunDate}T00:00:00.000Z`)
        : rule.nextRunDate;

      const accepted = await prisma.$transaction(async (trx) => {
        const patched = await trx.recurringRule.update({
          where: { id },
          data: {
            name: adjusted.name,
            categoryId: adjusted.categoryId,
            type: adjusted.type,
            amountCents: adjusted.amountCents,
            frequency: adjusted.frequency,
            note: adjusted.note === undefined ? undefined : adjusted.note,
            nextRunDate: initialRunDate,
            needsReview: false,
            lastRejectedAt: null,
            lastDecisionNote: null
          }
        });

        await trx.entry.create({
          data: {
            userId,
            categoryId: patched.categoryId,
            type: patched.type,
            status: "PLANNED",
            amountCents: patched.amountCents,
            date: initialRunDate,
            note: patched.note ?? undefined,
            recurringRuleId: patched.id
          }
        });

        const nextRun = nextDate(initialRunDate, patched.frequency);
        return trx.recurringRule.update({
          where: { id: patched.id },
          data: { nextRunDate: nextRun },
          include: { category: true }
        });
      });

      return { action: "ACCEPT", generated: true, rule: accepted };
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane decyzji dla reguły cyklicznej", issues: error.issues };
      }
      throw error;
    }
  });

  app.get("/budgets/:yearMonth", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const { yearMonth } = parseParams(yearMonthParamsSchema, request.params);
      const { year, month } = parseYearMonth(yearMonth);
      const { start, end } = monthRange(yearMonth);

      const monthBudget = await prisma.budgetMonth.findUnique({
        where: { year_month: { userId, year, month } },
        include: { limits: { include: { category: true } } }
      });

      const expenses = await prisma.entry.groupBy({
        by: ["categoryId"],
        where: {
          userId,
          type: "EXPENSE",
          status: "ACTUAL",
          date: { gte: start, lt: end }
        },
        _sum: { amountCents: true }
      });

      const spentByCategory = Object.fromEntries(
        expenses.map((item) => [item.categoryId, item._sum.amountCents ?? 0])
      );

      return {
        yearMonth,
        exists: Boolean(monthBudget),
        limits:
          monthBudget?.limits.map((limit) => ({
            id: limit.id,
            categoryId: limit.categoryId,
            categoryName: limit.category.name,
            limitCents: limit.limitCents,
            spentCents: spentByCategory[limit.categoryId] ?? 0
          })) ?? []
      };
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne parametry budżetu", issues: error.issues };
      }
      throw error;
    }
  });

  const upsertBudgetHandler = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const userId = request.authUser.userId;
      const { yearMonth } = parseParams(yearMonthParamsSchema, request.params);
      const { year, month } = parseYearMonth(yearMonth);
      const input = parseBody(upsertBudgetSchema, request.body);

      const budget = await prisma.budgetMonth.upsert({
        where: { year_month: { userId, year, month } },
        create: { userId, year, month },
        update: {}
      });

      await prisma.$transaction([
        prisma.budgetLimit.deleteMany({ where: { userId, budgetMonthId: budget.id } }),
        ...(input.limits.length > 0
          ? [
              prisma.budgetLimit.createMany({
                data: input.limits.map((limit) => ({
                  userId,
                  budgetMonthId: budget.id,
                  categoryId: limit.categoryId,
                  limitCents: limit.limitCents
                }))
              })
            ]
          : [])
      ]);

      reply.code(200);
      return { yearMonth, updated: true };
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane budżetu", issues: error.issues };
      }
      throw error;
    }
  };

  app.post("/budgets/:yearMonth", upsertBudgetHandler);
  app.patch("/budgets/:yearMonth", upsertBudgetHandler);

  app.get("/goals/settings", async (request) => {
    const settings = await getOrCreateGoalSettings(prisma, request.authUser.userId);
    return toGoalSettingsPayload(settings);
  });

  app.patch("/goals/settings", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const settings = await getOrCreateGoalSettings(prisma, userId);
      const input = parseBody(updateGoalSettingsSchema, request.body);
      const updated = await prisma.goalSettings.update({
        where: { id: settings.id },
        data: {
          weeklyTargetCents: input.weeklyTargetCents,
          monthlyTargetCents: input.monthlyTargetCents
        }
      });
      return toGoalSettingsPayload(updated);
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane ustawień celów", issues: error.issues };
      }
      throw error;
    }
  });

  app.get("/goals/arena", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const query = parseQuery(goalsArenaQuerySchema, request.query);
      const anchor = parseISODate(query.anchorDate ?? toISODate(new Date()));
      return buildGoalArena(prisma, userId, anchor);
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne parametry Areny Celów", issues: error.issues };
      }
      throw error;
    }
  });

  app.get("/goals/profile", async (request) => {
    return getGoalProfile(prisma, request.authUser.userId);
  });

  app.get("/goals/history", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const query = parseQuery(goalsHistoryQuerySchema, request.query);
      return getGoalsHistory(prisma, userId, query.period, query.limit);
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne parametry historii celów", issues: error.issues };
      }
      throw error;
    }
  });

  app.post("/goals/challenges/refresh", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const input = parseBody(goalsRefreshSchema, request.body ?? {});
      const anchor = parseISODate(input.anchorDate ?? toISODate(new Date()));
      return refreshGoalChallenges(prisma, userId, anchor);
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane odświeżenia wyzwań", issues: error.issues };
      }
      throw error;
    }
  });

  app.post("/goals/challenges/:id/claim", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const { id } = parseParams(idParamsSchema, request.params);
      const claimed = await claimGoalChallenge(prisma, userId, id);
      if (!claimed) {
        reply.code(404);
        return { message: "Nie znaleziono wyzwania" };
      }
      return claimed;
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawny identyfikator wyzwania", issues: error.issues };
      }
      throw error;
    }
  });

  app.post("/dashboard/simulate", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const input = parseBody(simulateRequestSchema, request.body);
      const anchor = new Date();
      const currentMonthStart = monthRangeFromDate(anchor).start;
      const baselineStart = addMonthsUTC(currentMonthStart, -baselineWindowMonths);

      const entries = await prisma.entry.findMany({
        where: {
          userId,
          status: "ACTUAL",
          date: { gte: baselineStart, lt: currentMonthStart }
        },
        select: {
          date: true,
          type: true,
          amountCents: true,
          recurringRuleId: true
        }
      });

      return buildSimulation(anchor, input, entries);
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane symulacji", issues: error.issues };
      }
      throw error;
    }
  });

  app.get("/wishlist", async (request) => {
    const userId = request.authUser.userId;
    return prisma.wishlistItem.findMany({
      where: { userId },
      include: { category: true },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }]
    });
  });

  app.post("/wishlist", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const input = parseBody(createWishlistSchema, request.body);
      const created = await prisma.wishlistItem.create({
        data: {
          userId,
          ...input,
          targetDate: input.targetDate ? new Date(`${input.targetDate}T00:00:00.000Z`) : null
        },
        include: { category: true }
      });
      reply.code(201);
      return created;
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane listy życzeń", issues: error.issues };
      }
      throw error;
    }
  });

  app.patch("/wishlist/:id", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const { id } = parseParams(idParamsSchema, request.params);
      const input = parseBody(updateWishlistSchema, request.body);
      const existing = await prisma.wishlistItem.findFirst({ where: { id, userId } });
      if (!existing) {
        reply.code(404);
        return { message: "Nie znaleziono pozycji listy życzeń" };
      }

      const nextGoal = input.amountCents ?? existing.amountCents;
      const nextSaved = Math.min(existing.savedCents, nextGoal);

      const updated = await prisma.wishlistItem.update({
        where: { id },
        data: {
          ...input,
          savedCents: input.amountCents ? nextSaved : undefined,
          targetDate:
            input.targetDate === undefined
              ? undefined
              : input.targetDate === null
                ? null
                : new Date(`${input.targetDate}T00:00:00.000Z`)
        },
        include: { category: true }
      });
      return updated;
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane listy życzeń", issues: error.issues };
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        reply.code(404);
        return { message: "Nie znaleziono pozycji listy życzeń" };
      }
      throw error;
    }
  });

  app.post("/wishlist/:id/contributions", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const { id } = parseParams(idParamsSchema, request.params);
      const input = parseBody(wishlistContributionSchema, request.body);
      const item = await prisma.wishlistItem.findFirst({ where: { id, userId } });
      if (!item) {
        reply.code(404);
        return { message: "Nie znaleziono pozycji listy życzeń" };
      }

      const savedCents = Math.min(item.savedCents + input.amountCents, item.amountCents);
      const status = savedCents >= item.amountCents ? "BOUGHT" : item.status === "CANCELLED" ? "ACTIVE" : item.status;

      const updated = await prisma.wishlistItem.update({
        where: { id },
        data: {
          savedCents,
          status
        },
        include: { category: true }
      });

      return updated;
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane wpłaty do listy życzeń", issues: error.issues };
      }
      throw error;
    }
  });

  app.delete("/wishlist/:id", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const { id } = parseParams(idParamsSchema, request.params);
      const deleted = await prisma.wishlistItem.deleteMany({ where: { id, userId } });
      if (deleted.count === 0) {
        reply.code(404);
        return { message: "Nie znaleziono pozycji listy życzeń" };
      }
      reply.code(204);
      return null;
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawny identyfikator pozycji listy życzeń", issues: error.issues };
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        reply.code(404);
        return { message: "Nie znaleziono pozycji listy życzeń" };
      }
      throw error;
    }
  });

  app.get("/scenarios", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const query = parseQuery(z.object({ yearMonth: yearMonthSchema.optional() }), request.query);
      return prisma.scenario.findMany({
        where: query.yearMonth ? { userId, yearMonth: query.yearMonth } : { userId },
        include: { items: true },
        orderBy: { createdAt: "desc" }
      });
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne parametry scenariuszy", issues: error.issues };
      }
      throw error;
    }
  });

  app.post("/scenarios", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const input = parseBody(createScenarioSchema, request.body);
      const created = await prisma.scenario.create({
        data: {
          userId,
          name: input.name,
          yearMonth: input.yearMonth,
          notes: input.notes,
          items: {
            create: input.items.map((item) => ({ ...item, userId }))
          }
        },
        include: { items: true }
      });
      reply.code(201);
      return created;
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane scenariusza", issues: error.issues };
      }
      throw error;
    }
  });

  app.patch("/scenarios/:id", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const { id } = parseParams(idParamsSchema, request.params);
      const input = parseBody(updateScenarioSchema, request.body);

      const updated = await prisma.$transaction(async (trx) => {
        const owned = await trx.scenario.findFirst({ where: { id, userId }, select: { id: true } });
        if (!owned) {
          return null;
        }

        const scenario = await trx.scenario.update({
          where: { id },
          data: {
            name: input.name,
            notes: input.notes
          }
        });

        if (input.items) {
          await trx.scenarioItem.deleteMany({ where: { scenarioId: id, userId } });
          if (input.items.length > 0) {
            await trx.scenarioItem.createMany({
              data: input.items.map((item) => ({
                ...item,
                userId,
                scenarioId: id
              }))
            });
          }
        }

        return trx.scenario.findUnique({ where: { id: scenario.id }, include: { items: true } });
      });

      if (!updated) {
        reply.code(404);
        return { message: "Nie znaleziono scenariusza" };
      }
      return updated;
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane scenariusza", issues: error.issues };
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        reply.code(404);
        return { message: "Nie znaleziono scenariusza" };
      }
      throw error;
    }
  });

  app.delete("/scenarios/:id", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const { id } = parseParams(idParamsSchema, request.params);
      const deleted = await prisma.scenario.deleteMany({ where: { id, userId } });
      if (deleted.count === 0) {
        reply.code(404);
        return { message: "Nie znaleziono scenariusza" };
      }
      reply.code(204);
      return null;
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawny identyfikator scenariusza", issues: error.issues };
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        reply.code(404);
        return { message: "Nie znaleziono scenariusza" };
      }
      throw error;
    }
  });

  app.get("/auth/me", async (request) => {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: request.authUser.userId } });
    return {
      id: user.id,
      email: user.email,
      nickname: user.nickname,
      authMethod: user.authMethod,
      createdAt: user.createdAt.toISOString()
    };
  });

  app.patch("/auth/profile", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const input = parseBody(z.object({ nickname: z.string().trim().toLowerCase().regex(/^[a-z0-9._]{2,12}$/).optional() }), request.body);
      const updated = await prisma.user.update({
        where: { id: userId },
        data: input.nickname
          ? {
              nickname: input.nickname,
              nicknameNormalized: input.nickname
            }
          : {}
      });
      return {
        id: updated.id,
        email: updated.email,
        nickname: updated.nickname,
        authMethod: updated.authMethod,
        createdAt: updated.createdAt.toISOString()
      };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        reply.code(409);
        return { message: "Nick jest już zajęty" };
      }
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane profilu", issues: error.issues };
      }
      throw error;
    }
  });

  app.get("/user-settings", async (request) => {
    const settings = await getOrCreateUserSettings(request.authUser.userId);
    return {
      locale: settings.locale,
      currency: settings.currency,
      onboardingStep: settings.onboardingStep,
      onboardingCompletedAt: settings.onboardingCompletedAt?.toISOString() ?? null,
      themePreference: settings.themePreference
    };
  });

  app.patch("/user-settings", async (request, reply) => {
    try {
      const settings = await getOrCreateUserSettings(request.authUser.userId);
      const input = parseBody(updateUserSettingsSchema, request.body);
      const updated = await prisma.userSettings.update({
        where: { id: settings.id },
        data: input
      });

      return {
        locale: updated.locale,
        currency: updated.currency,
        onboardingStep: updated.onboardingStep,
        onboardingCompletedAt: updated.onboardingCompletedAt?.toISOString() ?? null,
        themePreference: updated.themePreference
      };
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane ustawień użytkownika", issues: error.issues };
      }
      throw error;
    }
  });

  app.get("/onboarding/status", async (request) => {
    const settings = await getOrCreateUserSettings(request.authUser.userId);
    return {
      completed: Boolean(settings.onboardingCompletedAt),
      step: settings.onboardingStep ?? "WELCOME",
      completedAt: settings.onboardingCompletedAt?.toISOString() ?? null
    };
  });

  app.patch("/onboarding/step", async (request, reply) => {
    try {
      const settings = await getOrCreateUserSettings(request.authUser.userId);
      const input = parseBody(updateOnboardingStepSchema, request.body);
      const updated = await prisma.userSettings.update({
        where: { id: settings.id },
        data: {
          onboardingStep: input.step,
          onboardingCompletedAt: input.step === "DONE" ? new Date() : null
        }
      });

      return {
        completed: Boolean(updated.onboardingCompletedAt),
        step: updated.onboardingStep ?? "WELCOME",
        completedAt: updated.onboardingCompletedAt?.toISOString() ?? null
      };
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne dane kroku onboardingu", issues: error.issues };
      }
      throw error;
    }
  });

  app.post("/onboarding/complete", async (request) => {
    const settings = await getOrCreateUserSettings(request.authUser.userId);
    const updated = await prisma.userSettings.update({
      where: { id: settings.id },
      data: {
        onboardingStep: "DONE",
        onboardingCompletedAt: new Date()
      }
    });

    return {
      completed: true,
      step: updated.onboardingStep ?? "DONE",
      completedAt: updated.onboardingCompletedAt?.toISOString() ?? null
    };
  });

  app.post("/maintenance/reset-data", async (request) => {
    const userId = request.authUser.userId;
    const seedData = [
      ...defaultExpenseCategories.map((name) => ({ userId, name, type: "EXPENSE" as const })),
      ...defaultIncomeCategories.map((name) => ({ userId, name, type: "INCOME" as const }))
    ];

    await prisma.$transaction(async (trx) => {
      await trx.badgeUnlock.deleteMany({ where: { userId } });
      await trx.gamificationEvent.deleteMany({ where: { userId } });
      await trx.challengeInstance.deleteMany({ where: { userId } });
      await trx.gamificationProfile.deleteMany({ where: { userId } });
      await trx.goalSettings.deleteMany({ where: { userId } });
      await trx.scenario.deleteMany({ where: { userId } });
      await trx.wishlistItem.deleteMany({ where: { userId } });
      await trx.entry.deleteMany({ where: { userId } });
      await trx.recurringRule.deleteMany({ where: { userId } });
      await trx.budgetMonth.deleteMany({ where: { userId } });
      await trx.category.deleteMany({ where: { userId } });
      await trx.category.createMany({ data: seedData });
    });

    return {
      reset: true,
      categoriesSeeded: seedData.length
    };
  });

  app.get("/dashboard/analytics", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const query = parseQuery(dashboardAnalyticsQuerySchema, request.query);
      const anchorDate = query.anchorDate ?? toISODate(new Date());
      const statusMode = query.statusMode ?? "ACTUAL";
      const includeInsights = query.includeInsights ?? true;
      const anchor = parseISODate(anchorDate);
      const range = resolveAnalyticsRange(query.period, anchor);
      const previousRange = resolveAnalyticsRange(query.period, previousAnchorForPeriod(query.period, anchor));

      const entries = await prisma.entry.findMany({
        where: { userId, date: { gte: range.start, lt: range.end } },
        include: { category: true }
      });
      const previousEntries = await prisma.entry.findMany({
        where: { userId, date: { gte: previousRange.start, lt: previousRange.end } },
        include: { category: true }
      });

      const analytics = buildDashboardAnalytics(
        query.period,
        statusMode,
        entries.map((entry) => ({
          amountCents: entry.amountCents,
          type: entry.type,
          status: entry.status,
          categoryId: entry.categoryId,
          categoryName: entry.category.name,
          date: entry.date
        })),
        range
      );
      const previousAnalytics = buildDashboardAnalytics(
        query.period,
        "ACTUAL",
        previousEntries.map((entry) => ({
          amountCents: entry.amountCents,
          type: entry.type,
          status: entry.status,
          categoryId: entry.categoryId,
          categoryName: entry.category.name,
          date: entry.date
        })),
        previousRange
      );

      const goalArena = await buildGoalArena(prisma, userId, anchor);

      const currentMonth = toISOYearMonth(anchor);
      const { year, month } = parseYearMonth(currentMonth);
      const monthWindow = monthRange(currentMonth);
      const budgetMonth = await prisma.budgetMonth.findUnique({
        where: { year_month: { userId, year, month } },
        include: { limits: true }
      });
      const budgetLimitCents = budgetMonth?.limits.reduce((sum, item) => sum + item.limitCents, 0) ?? 0;
      const budgetSpent = await prisma.entry.aggregate({
        _sum: { amountCents: true },
        where: {
          userId,
          type: "EXPENSE",
          status: "ACTUAL",
          date: { gte: monthWindow.start, lt: monthWindow.end }
        }
      });
      const recurringNeedsReviewCount = await prisma.recurringRule.count({
        where: { userId, needsReview: true }
      });

      const insights = includeInsights
        ? buildDashboardInsights({
            totals: analytics.totals,
            previousTotals: previousAnalytics.totals,
            categoryBreakdown: analytics.categoryBreakdown,
            budgetUsage: budgetLimitCents > 0 ? { limitCents: budgetLimitCents, spentCents: budgetSpent._sum.amountCents ?? 0 } : null,
            recurringNeedsReviewCount,
            foundation: goalArena.foundation,
            challengesSummary: goalArena.challengesSummary,
            selfCompetition: goalArena.selfCompetition
          })
        : [];

      return {
        period: query.period,
        statusMode,
        anchorDate,
        range: {
          startDate: range.startDate,
          endDate: range.endDate,
          label: range.label,
          prevAnchorDate: range.prevAnchorDate,
          nextAnchorDate: range.nextAnchorDate
        },
        ...analytics,
        goalArena,
        foundation: goalArena.foundation,
        challengesSummary: goalArena.challengesSummary,
        selfCompetition: goalArena.selfCompetition,
        insights,
        meta: {
          generatedAt: new Date().toISOString(),
          baselineWindowMonths
        }
      };
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne parametry analityki dashboardu", issues: error.issues };
      }
      throw error;
    }
  });

  app.get("/dashboard/summary", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const { yearMonth } = parseQuery(dashboardQuerySchema, request.query);
      const { start, end } = monthRange(yearMonth);

      const entries = await prisma.entry.findMany({
        where: { userId, date: { gte: start, lt: end } },
        include: { category: true }
      });

      const summary = buildDashboardSummary(
        entries.map((entry) => ({
          amountCents: entry.amountCents,
          type: entry.type,
          status: entry.status,
          categoryId: entry.categoryId,
          categoryName: entry.category.name
        }))
      );

      return {
        yearMonth,
        ...summary
      };
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne parametry dashboardu", issues: error.issues };
      }
      throw error;
    }
  });

  app.get("/reports/monthly/:yearMonth/data", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const { yearMonth } = parseParams(yearMonthParamsSchema, request.params);
      return buildMonthlyReportData(userId, yearMonth);
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne parametry raportu", issues: error.issues };
      }
      throw error;
    }
  });

  app.get("/reports/monthly/:yearMonth/pdf", async (request, reply) => {
    try {
      const userId = request.authUser.userId;
      const { yearMonth } = parseParams(yearMonthParamsSchema, request.params);
      const data = await buildMonthlyReportData(userId, yearMonth);
      const html = renderMonthlyReportHtml(data);

      try {
        const playwright = await import("playwright");
        const browser = await playwright.chromium.launch({ headless: true });
        try {
          const page = await browser.newPage();
          await page.setContent(html, { waitUntil: "networkidle" });
          const buffer = await page.pdf({
            format: "A4",
            printBackground: true,
            margin: {
              top: "12mm",
              right: "10mm",
              bottom: "12mm",
              left: "10mm"
            }
          });

          reply.header("Content-Type", "application/pdf");
          reply.header("Content-Disposition", `attachment; filename="raport-${yearMonth}.pdf"`);
          return reply.send(buffer);
        } finally {
          await browser.close();
        }
      } catch (pdfError) {
        reply.code(503);
        return {
          message: "Generowanie PDF po stronie serwera jest niedostępne",
          detail: pdfError instanceof Error ? pdfError.message : "Unknown PDF error"
        };
      }
    } catch (error) {
      if (error instanceof ZodError) {
        reply.code(400);
        return { message: "Niepoprawne parametry raportu", issues: error.issues };
      }
      throw error;
    }
  });
}
