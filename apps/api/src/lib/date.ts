export function parseYearMonth(yearMonth: string): { year: number; month: number } {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(yearMonth);
  if (!match) {
    throw new Error("Niepoprawny format yearMonth. Oczekiwano YYYY-MM");
  }

  return {
    year: Number(match[1]),
    month: Number(match[2])
  };
}

export function parseISODate(date: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) {
    throw new Error("Niepoprawny format daty. Oczekiwano YYYY-MM-DD");
  }

  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || toISODate(parsed) !== date) {
    throw new Error("Niepoprawna wartość daty");
  }

  return parsed;
}

export function monthRange(yearMonth: string): { start: Date; end: Date } {
  const { year, month } = parseYearMonth(yearMonth);
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));
  return { start, end };
}

export function weekRange(anchorDate: Date): { start: Date; end: Date } {
  const anchor = new Date(Date.UTC(anchorDate.getUTCFullYear(), anchorDate.getUTCMonth(), anchorDate.getUTCDate()));
  const mondayOffset = (anchor.getUTCDay() + 6) % 7;
  const start = addDaysUTC(anchor, -mondayOffset);
  const end = addDaysUTC(start, 7);
  return { start, end };
}

export function yearRange(anchorDate: Date): { start: Date; end: Date } {
  const start = new Date(Date.UTC(anchorDate.getUTCFullYear(), 0, 1));
  const end = new Date(Date.UTC(anchorDate.getUTCFullYear() + 1, 0, 1));
  return { start, end };
}

export function addDaysUTC(date: Date, days: number): Date {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export function addMonthsUTC(date: Date, months: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();

  const anchor = new Date(Date.UTC(year, month, 1));
  anchor.setUTCMonth(anchor.getUTCMonth() + months);

  const maxDay = daysInMonthUTC(anchor.getUTCFullYear(), anchor.getUTCMonth());
  return new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), Math.min(day, maxDay)));
}

export function addYearsUTC(date: Date, years: number): Date {
  return addMonthsUTC(date, years * 12);
}

export function monthRangeFromDate(anchorDate: Date): { start: Date; end: Date } {
  const start = new Date(Date.UTC(anchorDate.getUTCFullYear(), anchorDate.getUTCMonth(), 1));
  const end = new Date(Date.UTC(anchorDate.getUTCFullYear(), anchorDate.getUTCMonth() + 1, 1));
  return { start, end };
}

export function toISOYearMonth(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function isoWeekNumber(date: Date): number {
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  return Math.ceil((((target.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

export function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function daysInMonthUTC(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}
