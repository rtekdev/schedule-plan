import { describe, expect, it } from "vitest";
import {
  applyLeagueRiskAndDemotion,
  normalizeGoalUpdateInput,
  rangeForGoalProgress,
  resolveLeagueByPoints,
  toGoalSettingsPayload
} from "./goals";

describe("toGoalSettingsPayload", () => {
  it("maps settings row to payload", () => {
    const payload = toGoalSettingsPayload({
      id: 1,
      weeklyTargetCents: 120000,
      monthlyTargetCents: null
    });

    expect(payload).toEqual({
      weeklyTargetCents: 120000,
      monthlyTargetCents: null
    });
  });
});

describe("normalizeGoalUpdateInput", () => {
  it("keeps undefined as undefined and allows null", () => {
    expect(normalizeGoalUpdateInput({ weeklyTargetCents: undefined, monthlyTargetCents: null })).toEqual({
      weeklyTargetCents: undefined,
      monthlyTargetCents: null
    });
  });
});

describe("rangeForGoalProgress", () => {
  it("returns a range covering lookback and current windows", () => {
    const range = rangeForGoalProgress(new Date("2026-04-15T00:00:00.000Z"));
    expect(range.start < range.end).toBe(true);
    expect(range.start.toISOString().slice(0, 10) <= "2026-04-15").toBe(true);
    expect(range.end.toISOString().slice(0, 10) >= "2026-04-15").toBe(true);
  });
});

describe("resolveLeagueByPoints", () => {
  it("maps point thresholds to expected leagues", () => {
    expect(resolveLeagueByPoints(99)).toBe("BRONZE");
    expect(resolveLeagueByPoints(100)).toBe("SILVER");
    expect(resolveLeagueByPoints(249)).toBe("SILVER");
    expect(resolveLeagueByPoints(250)).toBe("GOLD");
    expect(resolveLeagueByPoints(499)).toBe("GOLD");
    expect(resolveLeagueByPoints(500)).toBe("PLATINUM");
  });
});

describe("applyLeagueRiskAndDemotion", () => {
  it("increments risk after one weak closed period and demotes after second", () => {
    const firstWeak = applyLeagueRiskAndDemotion("SILVER", 0, 90, true);
    expect(firstWeak.leagueTier).toBe("SILVER");
    expect(firstWeak.leagueRiskPeriods).toBe(1);

    const secondWeak = applyLeagueRiskAndDemotion(firstWeak.leagueTier, firstWeak.leagueRiskPeriods, 80, true);
    expect(secondWeak.leagueTier).toBe("BRONZE");
    expect(secondWeak.leagueRiskPeriods).toBe(0);
  });

  it("resets risk after successful closed period", () => {
    const recovered = applyLeagueRiskAndDemotion("GOLD", 1, 280, true);
    expect(recovered.leagueTier).toBe("GOLD");
    expect(recovered.leagueRiskPeriods).toBe(0);
  });
});
