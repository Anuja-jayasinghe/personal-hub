import { addMonthsToDate, daysBetween } from "@/lib/dates";

/** Warranty dates and words (WARR-005, WARR-006). Pure: the caller passes `today`. */

/** A cover counts as "ending soon" within this many days of its last day. */
export const ENDING_SOON_DAYS = 30;

export type CoverState = "active" | "ending" | "ended" | "unknown";

/**
 * The last day of a cover: the end date when the seller gave one, else the start date plus the months.
 * Null when neither is known; the hub never guesses a period (HUB-004).
 */
export function coverEnd(startsOn: string | null, months: number | null, endsOn: string | null): string | null {
  if (endsOn) return endsOn;
  return startsOn && months ? addMonthsToDate(startsOn, months) : null;
}

export function coverState(endsOn: string | null, today: string): CoverState {
  if (!endsOn) return "unknown";
  const left = daysBetween(today, endsOn);
  if (left < 0) return "ended";
  return left <= ENDING_SOON_DAYS ? "ending" : "active";
}

/**
 * The cover that speaks for a whole item: the next one to end among those still running; with none
 * running, the one that ended last; with no dates at all, none.
 */
export function leadCover<T extends { endsOn: string | null }>(covers: readonly T[], today: string): T | null {
  const dated = covers.filter((c): c is T & { endsOn: string } => c.endsOn !== null);
  const running = dated.filter((c) => daysBetween(today, c.endsOn) >= 0).sort((a, b) => a.endsOn.localeCompare(b.endsOn));
  if (running.length > 0) return running[0];
  return dated.sort((a, b) => b.endsOn.localeCompare(a.endsOn))[0] ?? null;
}

/** "Ends today", "Ends in 12 days", "Ends 5 Jan 2027", "Ended 5 Jan 2026", "End date not recorded". */
export function coverText(endsOn: string | null, today: string, formatDay: (ymd: string) => string): string {
  if (!endsOn) return "End date not recorded";
  const left = daysBetween(today, endsOn);
  if (left < 0) return `Ended ${formatDay(endsOn)}`;
  if (left === 0) return "Ends today";
  if (left === 1) return "Ends tomorrow";
  return left <= ENDING_SOON_DAYS ? `Ends in ${left} days` : `Ends ${formatDay(endsOn)}`;
}
