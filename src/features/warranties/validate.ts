import { isValidDate } from "@/lib/dates";
import { coverEnd, KINDS, type Kind } from "./logic";

/** Validation for the warranty form. Pure (plain strings in, plain values out), so it is testable. */

export const VISIBILITIES = ["private", "shared"] as const;
export type Visibility = (typeof VISIBILITIES)[number];
/** Kept for the old columns until they are removed (step 13); nothing sets them any more (C282). */
export type ItemStatus = "active" | "replaced" | "sold" | "discarded";
export type ClaimOutcome = "open" | "repaired" | "replaced" | "refunded" | "rejected";

type Raw = Record<string, string | undefined>;
export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

class Invalid extends Error {}

function text(raw: Raw, key: string, label: string, max: number): string | null {
  const v = (raw[key] ?? "").trim();
  if (v.length > max) throw new Invalid(`${label} must be at most ${max} characters.`);
  return v || null;
}

function date(raw: Raw, key: string, label: string): string | null {
  const v = (raw[key] ?? "").trim();
  if (!v) return null;
  if (!isValidDate(v)) throw new Invalid(`${label} must be a valid date.`);
  return v;
}

/** Only what the form shows (C282): writing anything else would blank the details that are still kept. */
export type ItemFields = {
  name: string;
  kind: Kind;
  seller: string | null;
  serialNumber: string | null;
  /** Not set when the period is given by its end date: what is saved stays. */
  purchasedOn?: string | null;
};

export type Period = { startsOn: string | null; months: number | null; endsOn: string };

/**
 * One item and its warranty period, given either way (C283): bought on plus a length in months (1 to 600,
 * C290), or the end date alone. Only the name is required; a period is never guessed.
 */
export function parseWarranty(raw: Raw): Result<{ item: ItemFields; period: Period | null }> {
  try {
    const name = text(raw, "name", "Name", 120);
    if (!name) throw new Invalid("Name is required.");
    const kind = (KINDS as readonly string[]).includes(raw.kind ?? "") ? (raw.kind as Kind) : "other";
    const item: ItemFields = { name, kind, seller: text(raw, "seller", "Shop", 120), serialNumber: text(raw, "serialNumber", "Serial number", 80) };

    if (raw.mode === "end") {
      const endsOn = date(raw, "endsOn", "End date");
      return { ok: true, value: { item, period: endsOn ? { startsOn: null, months: null, endsOn } : null } };
    }

    item.purchasedOn = date(raw, "purchasedOn", "Purchase date");
    const typed = (raw.months ?? "").trim();
    if (!typed) return { ok: true, value: { item, period: null } };
    const months = /^\d{1,3}$/.test(typed) ? Number(typed) : 0;
    if (months < 1 || months > 600) throw new Invalid("Length must be a whole number of months from 1 to 600.");
    if (!item.purchasedOn) throw new Invalid("Add the date you bought it, or give the end date instead.");
    const endsOn = coverEnd(item.purchasedOn, months, null);
    if (!endsOn || !isValidDate(endsOn)) throw new Invalid("The end date is out of range.");
    return { ok: true, value: { item, period: { startsOn: item.purchasedOn, months, endsOn } } };
  } catch (err) {
    if (err instanceof Invalid) return { ok: false, error: err.message };
    throw err;
  }
}
