import { isValidDate } from "@/lib/dates";
import { daysBetween } from "@/lib/dates";
import { toCents } from "@/lib/decimal";
import { wholeUnits } from "./usage";

export { wholeUnits };

/**
 * Rules for entering both meters' readings in one go (2b.1). Pure (plain values in and out), so
 * they are easy to test; the server action checks each value against the database afterwards.
 */

const KWH = /^(?:\d{1,5}|\d{1,2},\d{3})$/;

/** A rise of more than this many units a day since the last reading is queried (C215, provisional). */
export const DAILY_RISE_CAP = 30;

/** True when `value` has risen unusually much since `last` (both hundredths); never blocks, only asks. */
export function unusualRise(last: number, lastDate: string, value: number, date: string): boolean {
  const days = Math.max(1, daysBetween(lastDate, date));
  return value - wholeUnits(last) > DAILY_RISE_CAP * days * 100;
}

/** A whole kWh figure typed by a person ("17,489", "17489") as a clean decimal string, or null when it is not one. */
export function cleanKwh(raw: string | undefined): string | null {
  const v = (raw ?? "").trim();
  const cleaned = v.replace(/,/g, "");
  return KWH.test(v) ? cleaned : null;
}

/** A meter as the reading form knows it: its last reading (hundredths) and that reading's day. */
export type LastRead = { id: string; lastValue: number | null; lastDate: string | null };

/** Within this many days a meter cannot have used 1,000 units unnoticed (`DAILY_RISE_CAP` a day stays below 900). */
const SHORT_ENTRY_DAYS = 30;

/**
 * How many leading digits the hub fills in itself (C478): two, so only the last three are typed. A reading only goes
 * up, so the first two follow from the last one. Not for an earlier day or a last reading too long ago, where three
 * digits could stand for more than one reading: then all five are typed (0).
 */
export function givenDigits(m: LastRead, date: string, today: string): 0 | 2 {
  if (date !== today || !isBefore(m, date) || m.lastValue! >= 9_900_000) return 0;
  return daysBetween(m.lastDate!, date) <= SHORT_ENTRY_DAYS ? 2 : 0;
}

const leadOf = (whole: number) => String(Math.floor(whole / 1000)).padStart(2, "0");

/** What stays of the digits typed: three, or all five by someone who starts with the first two out of habit. */
export function keptDigits(raw: string, lastValue: number | null, given: number): string {
  const digits = raw.replace(/\D/g, "").slice(0, 5);
  if (!given || lastValue === null || digits.length <= 3) return digits;
  const whole = wholeUnits(lastValue) / 100;
  return digits.startsWith(leadOf(whole)) || digits.startsWith(leadOf(whole + 1000)) ? digits : digits.slice(0, 3);
}

/** The five digits meant by the three typed: the first reading from the last one on that ends in them. Anything else stays as typed. */
export function fullReading(digits: string, lastValue: number | null, given: number): string {
  if (!given || lastValue === null || digits.length !== 3) return digits;
  const whole = wholeUnits(lastValue) / 100;
  const value = Math.floor(whole / 1000) * 1000 + Number(digits);
  return String(value < whole ? value + 1000 : value).padStart(5, "0");
}

/** True when the three digits are below the last reading's, so the first two had to move on. */
export function rolledOver(digits: string, lastValue: number | null, given: number): boolean {
  return !!given && lastValue !== null && digits.length === 3 && Number(digits) < (wholeUnits(lastValue) / 100) % 1000;
}

/**
 * The one meter that takes its last reading again because only the other was read (C477), or null. Only one
 * meter carries the house at a time, so when one has moved the other is taken as standing still. That holds for
 * two meters and for today only; if the meter that was read has not moved, the other one must be read as well.
 */
export function carriedOver(meters: readonly LastRead[], typed: Readonly<Record<string, string | undefined>>, date: string, today: string): { id: string; value: string } | null {
  if (meters.length !== 2 || date !== today) return null;
  const blank = meters.filter((m) => !typed[m.id]);
  const read = meters.find((m) => typed[m.id]);
  if (blank.length !== 1 || !read) return null;
  const [other] = blank;
  if (!isBefore(read, date) || !isBefore(other, date)) return null;
  const preview = previewReading(read.lastValue, typed[read.id]!);
  if (preview.state !== "ok" || !preview.delta) return null;
  return { id: other.id, value: String(wholeUnits(other.lastValue!) / 100).padStart(5, "0") };
}

const isBefore = (m: LastRead, date: string) => m.lastValue !== null && m.lastDate !== null && m.lastDate <= date;

export type BatchEntry = { meterId: string; name: string; raw: string | undefined };
export type BatchRow = { meterId: string; name: string; value: string };
export type BatchResult = { ok: true; date: string; rows: BatchRow[] } | { ok: false; error: string };

/**
 * One date and a value per meter. Errors identify each missing or malformed reading.
 */
export function parseBatch(date: string | undefined, entries: readonly BatchEntry[]): BatchResult {
  const d = (date ?? "").trim();
  if (!d) return { ok: false, error: "Reading date is required." };
  if (!isValidDate(d)) return { ok: false, error: "Reading date must be a valid date." };

  const rows: BatchRow[] = [];
  const problems: string[] = [];
  for (const e of entries) {
    const value = cleanKwh(e.raw);
    if (!(e.raw ?? "").trim()) problems.push(`${e.name}: enter the reading.`);
    else if (value === null) problems.push(`${e.name}: enter a whole number like 12345 (kWh).`);
    else rows.push({ meterId: e.meterId, name: e.name, value });
  }
  if (problems.length > 0) return { ok: false, error: problems.join("\n") };
  if (rows.length === 0) return { ok: false, error: "There are no active meters to read." };
  return { ok: true, date: d, rows };
}

export type ReadingPreview =
  | { state: "empty" }
  | { state: "invalid" }
  | { state: "lower"; last: number }
  | { state: "ok"; delta: number | null };

/**
 * What to tell the person while they type: nothing, "not a number", "lower than the last reading",
 * or how much the meter has gone up since the last reading (null when there is no earlier reading).
 * `last` is the meter's last reading in hundredths of a kWh.
 */
export function previewReading(last: number | null, typed: string): ReadingPreview {
  if (typed.trim() === "") return { state: "empty" };
  const clean = cleanKwh(typed);
  if (clean === null) return { state: "invalid" };
  const value = toCents(clean);
  if (last !== null && value < wholeUnits(last)) return { state: "lower", last: wholeUnits(last) };
  return { state: "ok", delta: last === null ? null : value - wholeUnits(last) };
}
