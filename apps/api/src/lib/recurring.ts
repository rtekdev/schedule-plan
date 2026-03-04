import { RecurringFrequency } from "@prisma/client";

export function nextDate(from: Date, frequency: RecurringFrequency): Date {
  const date = new Date(from);
  if (frequency === "WEEKLY") {
    date.setUTCDate(date.getUTCDate() + 7);
    return date;
  }

  if (frequency === "MONTHLY") {
    date.setUTCMonth(date.getUTCMonth() + 1);
    return date;
  }

  date.setUTCFullYear(date.getUTCFullYear() + 1);
  return date;
}
