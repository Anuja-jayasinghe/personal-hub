import { addMonthsToDate, daysBetween } from "@/lib/dates";

/** Warranty dates and words (WARR-005, WARR-006). Pure: the caller passes `today`. */

/** A cover counts as "ending soon" within this many days of its last day. */
export const ENDING_SOON_DAYS = 30;

/**
 * The last day of a cover: the end date when the seller gave one, else the start date plus the months.
 * Null when neither is known; the hub never guesses a period (HUB-004).
 */
export function coverEnd(startsOn: string | null, months: number | null, endsOn: string | null): string | null {
  if (endsOn) return endsOn;
  return startsOn && months ? addMonthsToDate(startsOn, months) : null;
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

/** The drawings an item can be (C285). Null or anything unknown shows as "other". */
export const KINDS = ["fridge", "washer", "tv", "laptop", "phone", "pump", "other"] as const;
export type Kind = (typeof KINDS)[number];
export const KIND_LABEL: Record<Kind, string> = { fridge: "Fridge", washer: "Washer", tv: "TV", laptop: "Laptop", phone: "Phone", pump: "Pump", other: "Other" };
export const kindOf = (value: string | null | undefined): Kind => ((KINDS as readonly string[]).includes(value ?? "") ? (value as Kind) : "other");

/** The smallest piece of film still shown on an item under warranty, so its last days stay visible. */
const LEAST_FILM = 0.18;

export type WarrantyState = {
  state: "unknown" | "live" | "soon" | "ended";
  /** How much of the film is still stuck, 0 to 1 (C279). It peels only when the purchase date is known (C283). */
  share: number;
  /** Days left, counting the last day as 0. */
  left: number;
};

export function warrantyState(purchasedOn: string | null, endsOn: string | null, today: string): WarrantyState {
  if (!endsOn) return { state: "unknown", share: 1, left: 0 };
  const left = daysBetween(today, endsOn);
  if (left < 0) return { state: "ended", share: 0, left };
  const total = purchasedOn ? daysBetween(purchasedOn, endsOn) : 0;
  const share = total > 0 ? Math.max(LEAST_FILM, Math.min(1, left / total)) : 1;
  return { state: left <= ENDING_SOON_DAYS ? "soon" : "live", share, left };
}

/** The line under a tile: "Until 5 Jan 2027", "Ended 5 Jan 2026", "No end date". */
export function warrantyLine(endsOn: string | null, today: string, formatDay: (ymd: string) => string): string {
  if (!endsOn) return "No end date";
  return `${daysBetween(today, endsOn) < 0 ? "Ended" : "Until"} ${formatDay(endsOn)}`;
}

/** The one question an item's page answers: is it under warranty? */
export function warrantyAnswer(endsOn: string | null, today: string, formatDay: (ymd: string) => string): { head: string; sub: string } {
  const { state, left } = warrantyState(null, endsOn, today);
  if (state === "unknown") return { head: "Warranty not set", sub: "Add the period to see it" };
  if (state === "soon") return { head: "Under warranty", sub: left === 0 ? "Ends today" : `${left} ${left === 1 ? "day" : "days"} left, until ${formatDay(endsOn!)}` };
  return { head: state === "live" ? "Under warranty" : "No warranty", sub: warrantyLine(endsOn, today, formatDay) };
}

/** "1 year", "3 years", "18 months". */
export function lengthWords(months: number): string {
  if (months % 12 !== 0) return `${months} ${months === 1 ? "month" : "months"}`;
  return months === 12 ? "1 year" : `${months / 12} years`;
}

/**
 * The months to show as the period's length: only when the end really is that long after the purchase. Older
 * covers could hold a length and a different end date from the seller, which must not be worked out again.
 */
export function shownLength(purchasedOn: string | null, cover: { startsOn: string | null; months: number | null; endsOn: string | null } | null): number | null {
  if (!purchasedOn || !cover?.months || cover.startsOn !== purchasedOn) return null;
  return coverEnd(purchasedOn, cover.months, null) === cover.endsOn ? cover.months : null;
}
