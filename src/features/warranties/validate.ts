import { isValidDate } from "@/lib/dates";
import { coverEnd } from "./logic";

/** Validation for the warranty forms. Pure (plain strings in, plain values out), so it is testable. */

export const VISIBILITIES = ["private", "shared"] as const;
export type Visibility = (typeof VISIBILITIES)[number];
export const ITEM_STATUSES = ["active", "replaced", "sold", "discarded"] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];
export const CLAIM_OUTCOMES = ["open", "repaired", "replaced", "refunded", "rejected"] as const;
export type ClaimOutcome = (typeof CLAIM_OUTCOMES)[number];

type Raw = Record<string, string | undefined>;
export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

class Invalid extends Error {}

function run<T>(build: () => T): Result<T> {
  try {
    return { ok: true, value: build() };
  } catch (err) {
    if (err instanceof Invalid) return { ok: false, error: err.message };
    throw err;
  }
}

function text(raw: Raw, key: string, label: string, max: number): string | null {
  const v = (raw[key] ?? "").trim();
  if (v.length > max) throw new Invalid(`${label} must be at most ${max} characters.`);
  return v || null;
}

function required(raw: Raw, key: string, label: string, max: number): string {
  const v = text(raw, key, label, max);
  if (!v) throw new Invalid(`${label} is required.`);
  return v;
}

function date(raw: Raw, key: string, label: string): string | null {
  const v = (raw[key] ?? "").trim();
  if (!v) return null;
  if (!isValidDate(v)) throw new Invalid(`${label} must be a valid date.`);
  return v;
}

function money(raw: Raw, key: string, label: string): string | null {
  const v = (raw[key] ?? "").replace(/,/g, "").trim();
  if (!v) return null;
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(v)) throw new Invalid(`${label} must be a number like 4850 or 4850.50.`);
  return v;
}

export type ItemFields = {
  name: string;
  category: string | null;
  room: string | null;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  purchasedOn: string | null;
  seller: string | null;
  sellerPhone: string | null;
  price: string | null;
  paperLocation: string | null;
  notes: string | null;
  status: ItemStatus;
};

/** Only the name is required (WARR-002). Visibility is not read here: who may set it is the action's job. */
export function parseItem(raw: Raw): Result<ItemFields> {
  return run(() => {
    const status = (raw.status ?? "").trim() || "active";
    if (!(ITEM_STATUSES as readonly string[]).includes(status)) throw new Invalid("Choose a status from the list.");
    return {
      name: required(raw, "name", "Name", 120),
      category: text(raw, "category", "Category", 60),
      room: text(raw, "room", "Room", 60),
      brand: text(raw, "brand", "Brand", 80),
      model: text(raw, "model", "Model", 80),
      serialNumber: text(raw, "serialNumber", "Serial number", 80),
      purchasedOn: date(raw, "purchasedOn", "Purchase date"),
      seller: text(raw, "seller", "Seller", 120),
      sellerPhone: text(raw, "sellerPhone", "Seller phone", 40),
      price: money(raw, "price", "Price"),
      paperLocation: text(raw, "paperLocation", "Where the paper is kept", 120),
      notes: text(raw, "notes", "Notes", 2000),
      status: status as ItemStatus,
    };
  });
}

export type CoverFields = {
  label: string;
  provider: string | null;
  startsOn: string | null;
  months: number | null;
  endsOn: string | null;
  conditions: string | null;
};

/**
 * One cover. It starts on the purchase date unless another start is typed. A length needs a start date;
 * with neither a length nor an end date the cover is kept and never reminds (WARR-005).
 */
export function parseCover(raw: Raw, purchasedOn: string | null): Result<CoverFields> {
  return run(() => {
    const startsOn = date(raw, "startsOn", "Start date") ?? purchasedOn;
    const monthsText = (raw.months ?? "").trim();
    let months: number | null = null;
    if (monthsText) {
      months = /^\d{1,3}$/.test(monthsText) ? Number(monthsText) : 0;
      if (months < 1 || months > 600) throw new Invalid("Length must be a whole number of months from 1 to 600.");
    }
    const given = date(raw, "endsOn", "End date");
    if (months && !given && !startsOn) throw new Invalid("Add the start date or the purchase date, or type the end date.");
    const endsOn = coverEnd(startsOn, months, given);
    if (endsOn && !isValidDate(endsOn)) throw new Invalid("The end date is out of range.");
    if (endsOn && startsOn && endsOn < startsOn) throw new Invalid("The end date cannot be before the start date.");
    return {
      label: text(raw, "label", "What is covered", 80) ?? "Whole item",
      provider: text(raw, "provider", "Provider", 120),
      startsOn,
      months,
      endsOn,
      conditions: text(raw, "conditions", "Conditions", 1000),
    };
  });
}

export type ClaimFields = {
  claimedOn: string;
  problem: string;
  contact: string | null;
  reference: string | null;
  outcome: ClaimOutcome;
  cost: string | null;
};

export function parseClaim(raw: Raw, today: string): Result<ClaimFields> {
  return run(() => {
    const claimedOn = date(raw, "claimedOn", "Claim date");
    if (!claimedOn) throw new Invalid("Claim date is required.");
    if (claimedOn > today) throw new Invalid("Claim date cannot be in the future.");
    const outcome = (raw.outcome ?? "").trim() || "open";
    if (!(CLAIM_OUTCOMES as readonly string[]).includes(outcome)) throw new Invalid("Choose an outcome from the list.");
    return {
      claimedOn,
      problem: required(raw, "problem", "Problem", 1000),
      contact: text(raw, "contact", "Who was contacted", 120),
      reference: text(raw, "reference", "Reference number", 80),
      outcome: outcome as ClaimOutcome,
      cost: money(raw, "cost", "Cost"),
    };
  });
}
