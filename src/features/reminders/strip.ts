import { addDays, daysBetween } from "@/lib/dates";
import type { ReminderResult } from "./engine";

const LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

export type StripDay = {
  date: string;
  /** Day of the month. */
  n: number;
  /** One-letter weekday. */
  weekday: string;
  /** Things due that day. Late ones are counted apart, never on a day. */
  due: number;
};

/**
 * The three-week strip at the top of Reminders (board Rm-n, C312): one cell per day from today, with how
 * many things are due on it, and how many are late (the "LATE" pill beside the strip). Pure.
 */
export function reminderStrip(results: readonly ReminderResult[], today: string, days = 21): { days: StripDay[]; late: number } {
  return {
    late: results.filter((r) => r.daysUntil < 0).length,
    days: Array.from({ length: days }, (_, i) => {
      const date = addDays(today, i);
      const [y, m, d] = date.split("-").map(Number);
      return {
        date,
        n: d,
        weekday: LETTERS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()],
        due: results.filter((r) => daysBetween(today, r.item.dueDate) === i).length,
      };
    }),
  };
}
