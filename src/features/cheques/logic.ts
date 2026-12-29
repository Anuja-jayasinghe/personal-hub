import type { ChequeKind, ChequeStatus, ChequeStatusEvent } from "@/db/schema/cheques";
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

// ---- What a cheque is doing, in the words and places of the approved board (C296 to C301) --------

/** A deposit still waiting for the bank after this many days is flagged "follow up" (C301). */
export const SLOW_AFTER_DAYS = 6;

/** The part of the page a cheque sits in. */
export type Section = "waiting" | "review" | "undated" | "bank" | "bounced" | "done" | "cancelled" | "held" | "closed";
export type Tone = "plain" | "go" | "warn" | "bank" | "bad" | "dim";
export type Ink = "blank" | "bank" | "bad" | "done" | "grey" | "warn";

export type Look = {
  section: Section;
  /** The short line under the leaf. */
  text: string;
  tone: Tone;
  stamp: { word: string; ink: Ink } | null;
  /** Can be deposited now. */
  ready: boolean;
  /** Ready, and goes stale within `GOING_STALE_DAYS`. */
  closing: boolean;
};

export type Seen = { kind: ChequeKind; status: ChequeStatus; chequeDate: string | null; depositedOn: string | null; completedOn: string | null; statusHistory: ChequeStatusEvent[] };

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const look = (section: Section, text: string, tone: Tone = "plain", stamp: Look["stamp"] = null, ready = false, closing = false): Look => ({ section, text, tone, stamp, ready, closing });

/** `dayOf` turns a saved moment into its calendar day in the app time zone. */
export function lookOf(c: Seen, today: string, dayOf: (iso: string) => string): Look {
  const on = (day: string | null) => (day ? ` ${dayMonthIn(day, today)}` : "");
  const event = lastMove(c).last;
  const happened = event ? dayOf(event.at) : null;
  if (c.kind === "blank") {
    if (c.status === "waiting") return look("held", "Held as security", "dim", { word: "BLANK", ink: "blank" });
    if (c.status === "returned_to_issuer") return look("closed", `Returned${on(happened)}`, "plain", { word: "RETURNED", ink: "blank" });
    if (c.status === "discarded") {
      const damaged = event?.discardReason === "damaged";
      return look("closed", `${damaged ? "Damaged" : "Lost"}${on(happened)}`, "plain", { word: damaged ? "DAMAGED" : "LOST", ink: "grey" });
    }
  }
  switch (c.status) {
    case "deposited": {
      const waited = c.depositedOn ? daysBetween(c.depositedOn, today) : 0;
      const slow = waited >= SLOW_AFTER_DAYS;
      const day = c.depositedOn ? ` ${weekday(c.depositedOn)}${on(c.depositedOn)}` : "";
      const text = `Deposited${day}${waited > 0 ? ` · ${plural(waited, "day")}` : ""}${slow ? " · follow up" : ""}`;
      return look("bank", text, slow ? "warn" : "bank", { word: "DEPOSITED", ink: "bank" });
    }
    case "bounced":
      return look("bounced", "Bounced · unresolved", "bad", { word: "RETURNED", ink: "bad" });
    case "unrealised":
      return look("bounced", "Unrealised · unresolved", "bad", { word: "RETURNED", ink: "bad" });
    case "cleared":
      return look("done", `Realised${on(c.completedOn)}`, "plain", { word: "REALISED", ink: "done" });
    case "settled":
      return look("done", `Settled${on(c.completedOn)}`, "plain", { word: "SETTLED", ink: "done" });
    case "cancelled":
      return look("cancelled", "Cancelled", "plain", { word: "CANCELLED", ink: "grey" });
    case "returned_to_issuer":
    case "discarded":
      return look("closed", STATUS_LABELS[c.status]);
  }
  if (!c.chequeDate) return look("undated", "No written date");
  const stale = staleDate(c.chequeDate);
  const left = daysBetween(today, stale);
  if (left < 0) return look("review", `Stale since${on(stale)}`, "warn", { word: "STALE", ink: "warn" });
  if (c.chequeDate <= today) {
    const age = daysBetween(c.chequeDate, today);
    return look("waiting", `Ready to deposit${age > 0 ? ` · ${plural(age, "day")} old` : ""}`, "go", null, true, left <= GOING_STALE_DAYS);
  }
  return look("waiting", `Deposit from${on(c.chequeDate)}`);
}

const weekday = (ymd: string) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(`${ymd}T00:00:00Z`).getUTCDay()];

// ---- Undo the last move -----------------------------------------------------------------------

/**
 * The move now in force and the one before it. History keeps everything (an undo is added, never removed),
 * so it is replayed: each undo takes back the move before it. A history that does not end where the cheque
 * is (saved before moves were recorded) counts as none.
 */
export function lastMove(c: { status: ChequeStatus; statusHistory: ChequeStatusEvent[] }): { last: ChequeStatusEvent | null; before: ChequeStatusEvent | null } {
  const stack: ChequeStatusEvent[] = [];
  for (const event of c.statusHistory) {
    if (event.undo) stack.pop();
    else stack.push(event);
  }
  const last = stack.at(-1) ?? null;
  const end = c.statusHistory.at(-1);
  if (!last || end?.to !== c.status) return { last: null, before: null };
  return { last, before: stack.at(-2) ?? null };
}

export type Undone = {
  status: ChequeStatus;
  kind: ChequeKind;
  depositedOn: string | null;
  completedOn: string | null;
  settlementNote: string | null;
  /** Set when a filled-in blank cheque becomes blank again. */
  clearsWriting: boolean;
};

/** What the cheque goes back to, a plain message when it cannot, or null when there is nothing to undo. */
export function undoneState(c: Seen): { ok: true; value: Undone } | { ok: false; error: string } | null {
  const { last, before } = lastMove(c);
  if (!last) return null;
  const status = last.from;
  const kind = last.kindFrom ?? c.kind;
  // A cheque saved before moves were recorded has no earlier entry: the move itself kept the deposit day.
  const depositedOn = status === "waiting" ? null : (before?.depositedOn ?? last.depositedOn ?? null);
  const completedOn = status === "cleared" || status === "settled" ? (before?.completedOn ?? null) : null;
  const closedBlank = status === "returned_to_issuer" || status === "discarded";
  if ((closedBlank && kind !== "blank") || (kind === "blank" && depositedOn)) return { ok: false, error: "The cheque type was changed after that move, so it cannot be undone." };
  const missing = (["deposited", "cleared", "settled"].includes(status) && !depositedOn) || (["cleared", "settled"].includes(status) && !completedOn);
  if (missing) return { ok: false, error: "That move's dates were not kept. Move the cheque back to waiting instead." };
  if (depositedOn && (!c.chequeDate || depositedOn < c.chequeDate)) return { ok: false, error: "The written date is now after that deposit. Correct the date first." };
  return { ok: true, value: { status, kind, depositedOn, completedOn, settlementNote: status === "settled" ? (before?.settlementNote ?? null) : null, clearsWriting: kind === "blank" && c.kind !== "blank" } };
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
