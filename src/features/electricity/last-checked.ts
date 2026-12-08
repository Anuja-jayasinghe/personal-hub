import { daysBetween } from "@/lib/dates";
import { formatDate } from "@/lib/format";

/**
 * "When did I last check this meter?" (2b.4, C83). Pure: dates in, words out. Only a reading someone
 * typed in counts as a check, not the reading printed on a bill.
 */

export type LastChecked = { state: "never" } | { state: "known"; date: string; days: number; overdue: boolean };

/** `date` is the newest reading's day ("YYYY-MM-DD") or null; `today` the same format; a check is overdue after `checkEveryDays`. */
export function lastChecked(date: string | null, today: string, checkEveryDays: number): LastChecked {
  if (date === null) return { state: "never" };
  const days = Math.max(0, daysBetween(date, today));
  return { state: "known", date, days, overdue: days >= checkEveryDays };
}

export function isOverdue(c: LastChecked): boolean {
  return c.state === "never" || c.overdue;
}

/** The recorded check date, or "Never checked" when there is no reading. */
export function checkedText(c: LastChecked): string {
  if (c.state === "never") return "Never checked";
  return `Checked ${formatDate(c.date)}`;
}

/**
 * One sentence when any meter is overdue for a check, naming each one; null when all are fresh.
 * "Time to read the meters: Meter A was last checked on Nov 10, 2026, Meter B has no reading yet."
 */
export function checkNudge(items: readonly { name: string; check: LastChecked }[]): string | null {
  const due = items.filter((i) => isOverdue(i.check));
  if (due.length === 0) return null;
  const parts = due.map((i) => (i.check.state === "never" ? `${i.name} has no reading yet` : `${i.name} was last checked on ${formatDate(i.check.date)}`));
  return `Time to read the meters: ${parts.join(", ")}.`;
}
