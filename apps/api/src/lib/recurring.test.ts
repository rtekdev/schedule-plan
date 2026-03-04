import { describe, expect, it } from "vitest";
import { nextDate } from "./recurring";

describe("nextDate", () => {
  it("shifts weekly date by 7 days", () => {
    const result = nextDate(new Date("2026-01-01T00:00:00.000Z"), "WEEKLY");
    expect(result.toISOString()).toBe("2026-01-08T00:00:00.000Z");
  });

  it("shifts monthly date by 1 month", () => {
    const result = nextDate(new Date("2026-01-01T00:00:00.000Z"), "MONTHLY");
    expect(result.toISOString()).toBe("2026-02-01T00:00:00.000Z");
  });

  it("shifts yearly date by 1 year", () => {
    const result = nextDate(new Date("2026-01-01T00:00:00.000Z"), "YEARLY");
    expect(result.toISOString()).toBe("2027-01-01T00:00:00.000Z");
  });
});
