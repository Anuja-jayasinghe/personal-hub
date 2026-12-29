import { dayMonthIn } from "@/lib/dates";
import { checkFits, pointKey, unfitKeys, type OdometerPoint } from "./odometer";

/** What the odometer form says about the number being typed (C451). */
export type OdometerEntry = {
  /** The value that stands dim in the wheels until something is typed. */
  before: number | null;
  state: "empty" | "typing" | "ok" | "wrong";
  /** km driven since the reading before, once the number fits. */
  delta: number | null;
  words: string;
};

const km = (n: number) => `${n.toLocaleString("en-LK")} km`;
const top = (points: readonly OdometerPoint[]) => points.reduce<OdometerPoint | undefined>((m, p) => (!m || p.km >= m.km ? p : m), undefined);

/** Digits only, without zeros in front; at most seven, the most a reading may have. */
export const kmDigits = (text: string) => text.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 7);

/** The history a typed value has to fit: without the reading being changed, and without values that fit nowhere. */
export function historyFor(points: readonly OdometerPoint[], readingId?: string): OdometerPoint[] {
  const others = points.filter((p) => !(p.source === "reading" && p.id === readingId));
  const unfit = unfitKeys(others);
  return others.filter((p) => !unfit.has(pointKey(p)));
}

/** `history` comes from `historyFor`. The same rule as the server's (`checkFits`), said while typing. */
export function odometerEntry(history: readonly OdometerPoint[], typed: string, date: string, today: string): OdometerEntry {
  const last = top(history.filter((p) => p.date <= date));
  const before = last?.km ?? null;
  const since = last ? dayMonthIn(last.date, today) : "";
  const waiting = last ? `Last reading, ${since}` : "The first reading";
  if (typed === "") return { before, state: "empty", delta: null, words: waiting };
  const value = Number(typed);
  if (checkFits(history, { date, km: value }).ok) return { before, state: "ok", delta: last ? value - last.km : null, words: last ? `since ${since}` : waiting };
  if (last && value < last.km) {
    // A number that is still shorter is on its way, not wrong.
    return typed.length < String(last.km).length
      ? { before, state: "typing", delta: null, words: waiting }
      : { before, state: "wrong", delta: null, words: `Lower than ${km(last.km)} on ${since}. Check it.` };
  }
  const next = history.filter((p) => p.date > date).reduce((m, p) => (p.km < m.km ? p : m));
  return { before, state: "wrong", delta: null, words: `Higher than ${km(next.km)} on ${dayMonthIn(next.date, today)}. Check it.` };
}
