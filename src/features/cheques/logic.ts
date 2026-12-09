import type { ChequeStatus } from "@/db/schema/cheques";
import { addMonthsToDate, dayMonthIn, daysBetween } from "@/lib/dates";

/**
 * The rules of a received cheque (issue #178, DECISIONS C158). Pure: no database, clock or config; the
 * caller passes `today` ("YYYY-MM-DD", app time zone). Dates are calendar days, never timestamps.
 */

/** A Sri Lankan cheque goes stale this many calendar months after the date written on it. */
export const STALE_AFTER_MONTHS = 6;

/** How many days before it goes stale a waiting cheque is called "going stale". */
export const GOING_STALE_DAYS = 30;

/** The day a cheque goes stale: its date plus six calendar months, keeping the end of the month (31 Aug becomes 28 Feb, or 29 in a leap year). */
export function staleDate(chequeDate: string): string {
  return addMonthsToDate(chequeDate, STALE_AFTER_MONTHS);
}

// ---- Statuses ---------------------------------------------------------------------------------

export const STATUS_LABELS: Record<ChequeStatus, string> = {
  waiting: "Waiting",
  deposited: "Deposited",
  cleared: "Realised",
  bounced: "Bounced",
  unrealised: "Unrealised",
  settled: "Settled",
  cancelled: "Cancelled",
  returned_to_issuer: "Returned to issuer",
  discarded: "Discarded / lost",
};

/**
 * Where a cheque may go next. A returned cheque remains unresolved until settled. Any later state may
 * go back to waiting to correct a mistake; the transition history keeps the former deposit date.
 */
const NEXT: Record<ChequeStatus, readonly ChequeStatus[]> = {
  waiting: ["deposited", "cancelled", "returned_to_issuer", "discarded"],
  deposited: ["cleared", "bounced", "unrealised", "cancelled", "waiting"],
  cleared: ["waiting"],
  bounced: ["settled", "deposited", "waiting"],
  unrealised: ["settled", "deposited", "waiting"],
  settled: ["waiting"],
  cancelled: ["waiting"],
  returned_to_issuer: ["waiting"],
  discarded: ["waiting"],
};

export function canMove(from: ChequeStatus, to: ChequeStatus, kind: "regular" | "blank" = "regular"): boolean {
  if ((to === "returned_to_issuer" || to === "discarded" || from === "returned_to_issuer" || from === "discarded") && kind !== "blank") return false;
  if (kind === "blank" && from === "waiting" && (to === "deposited" || to === "cancelled")) return false;
  return NEXT[from].includes(to);
}

/** Complete transactions in the archive. Cancelled records are grouped separately. */
export const isFinished = (status: ChequeStatus): boolean => status === "cleared" || status === "settled";

// ---- How a waiting cheque stands --------------------------------------------------------------

export type ChequeState =
  /** The cheque date is still ahead. */
  | "waiting"
  /** The cheque date is today: it can be deposited now. */
  | "today"
  /** The cheque date has passed and it has not been deposited. */
  | "late"
  /** It goes stale within `GOING_STALE_DAYS` days. */
  | "going-stale"
  /** It passed the usual stale date and needs review. */
  | "stale"
  | "undated"
  | "blank"
  | "deposited"
  | "cleared"
  | "bounced"
  | "unrealised"
  | "settled"
  | "cancelled"
  | "returned_to_issuer"
  | "discarded";

export type ChequeView = {
  state: ChequeState;
  /** The day it goes stale. */
  staleOn: string | null;
  /** Days to the cheque date (negative once it has passed) and to the stale date. */
  daysToDate: number | null;
  daysToStale: number | null;
  /** The number the ring shows and what it counts out of (see DaysRing): days to deposit, days late, or days to go stale. Null once it is no longer waiting. */
  ring: { days: number; ofDays: number } | null;
  /** The state in a few words, for the chip on the card. */
  chip: string;
  /** The ring and the chip in a sentence, for screen readers. */
  spoken: string;
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** How a cheque stands today: the state, the number for its ring, and the words that go with it. */
export function viewOf(cheque: { status: ChequeStatus; chequeDate: string | null; kind?: "regular" | "blank" }, today: string): ChequeView {
  const staleOn = cheque.chequeDate ? staleDate(cheque.chequeDate) : null;
  const daysToDate = cheque.chequeDate ? daysBetween(today, cheque.chequeDate) : null;
  const daysToStale = staleOn ? daysBetween(today, staleOn) : null;
  const base = { staleOn, daysToDate, daysToStale };

  if (cheque.status !== "waiting") {
    const label = STATUS_LABELS[cheque.status];
    return { ...base, state: cheque.status, ring: null, chip: label, spoken: label };
  }
  if (!cheque.chequeDate || cheque.kind === "blank") {
    const blank = cheque.kind === "blank";
    const chip = blank ? "Blank cheque" : "No date yet";
    return { ...base, state: blank ? "blank" : "undated", ring: null, chip, spoken: chip };
  }
  // The date branch above narrows both calculated day counts and the stale date.
  const datedDaysToDate = daysToDate!;
  const datedDaysToStale = daysToStale!;
  if (datedDaysToStale < 0) {
    return {
      ...base,
      state: "stale",
      ring: { days: datedDaysToStale, ofDays: 30 },
      chip: "Went stale",
      spoken: `Went stale ${plural(-datedDaysToStale, "day")} ago`,
    };
  }
  if (datedDaysToStale <= GOING_STALE_DAYS) {
    return {
      ...base,
      state: "going-stale",
      ring: { days: datedDaysToStale, ofDays: GOING_STALE_DAYS },
      chip: datedDaysToStale === 0 ? "Goes stale today" : `Goes stale in ${plural(datedDaysToStale, "day")}`,
      spoken: datedDaysToStale === 0 ? "Goes stale today" : `${plural(datedDaysToStale, "day")} until it goes stale`,
    };
  }
  if (datedDaysToDate < 0) {
    return {
      ...base,
      state: "late",
      ring: { days: datedDaysToDate, ofDays: 30 },
      chip: "Deposit now",
      spoken: `${plural(-datedDaysToDate, "day")} late, deposit it now`,
    };
  }
  if (datedDaysToDate === 0) {
    return { ...base, state: "today", ring: { days: 0, ofDays: 30 }, chip: "Deposit today", spoken: "Can be deposited today" };
  }
  return {
    ...base,
    state: "waiting",
    ring: { days: datedDaysToDate, ofDays: 365 },
    chip: `Can be deposited ${dayMonthIn(cheque.chequeDate, today)}`,
    spoken: `${plural(datedDaysToDate, "day")} until it can be deposited`,
  };
}

/** "Goes stale 10 Dec" / "Went stale 10 Dec" for the small line on a waiting cheque. */
export function staleLine(staleOn: string, today: string): string {
  return `${staleOn < today ? "Went stale" : "Goes stale"} ${dayMonthIn(staleOn, today)}`;
}

// ---- Sorting and totals -----------------------------------------------------------------------

type Row = { status: ChequeStatus; chequeDate: string | null; depositedOn: string | null };

/** Waiting cheques, the one to deposit first on top. */
export function waitingFirst<T extends Row>(rows: readonly T[]): T[] {
  return rows.filter((r) => r.status === "waiting").sort((a, b) => (a.chequeDate ?? "9999").localeCompare(b.chequeDate ?? "9999"));
}

/** Deposited cheques that have not cleared yet, the longest-waiting first. */
export function inTheBank<T extends Row>(rows: readonly T[]): T[] {
  return rows.filter((r) => r.status === "deposited").sort((a, b) => (a.depositedOn ?? "").localeCompare(b.depositedOn ?? ""));
}

/** Realised and settled cheques in the completed archive, latest date first. */
export function finished<T extends Row>(rows: readonly T[]): T[] {
  return rows.filter((r) => isFinished(r.status)).sort((a, b) => (b.chequeDate ?? "").localeCompare(a.chequeDate ?? ""));
}

/** Returned cheques still needing a settlement. */
export function unresolved<T extends Row>(rows: readonly T[]): T[] {
  return rows.filter((r) => r.status === "bounced" || r.status === "unrealised").sort((a, b) => (a.depositedOn ?? "").localeCompare(b.depositedOn ?? ""));
}
