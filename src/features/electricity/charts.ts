import { addDays, daysBetween } from "@/lib/dates";
import { computeLimits, type LimitRules } from "./limits";
import type { Period } from "./periods";
import { meterStage, type MeterStage } from "./wheels";

/** What the two charts on the Electricity page say (C413). Pure; amounts are hundredths of a kWh. */

/** Names short enough for a chart: the last word goes when every meter ends on it, and a long name keeps its first word. */
export function shortNames(names: readonly string[]): string[] {
  const words = names.map((n) => n.trim().split(/\s+/));
  const last = words[0]?.at(-1);
  const shared = names.length > 1 && words.every((w) => w.length > 1 && w.at(-1) === last);
  const cut = words.map((w) => (shared ? w.slice(0, -1) : w).join(" "));
  const first = cut.map((n) => (n.length > 8 ? n.split(" ")[0] : n));
  const best = new Set(first).size === names.length ? first : cut;
  return best.map((n) => (n.length > 9 ? `${n.slice(0, 8)}…` : n));
}

export type Standing = { used: number; limit: number; left: number; stage: MeterStage };

/**
 * How each meter stood against its own limit: only one meter may pass `low`, the one that used most, so when two did,
 * the other one is over (C82). A meter with no known usage is left out.
 */
export function standings(used: Record<string, number | null | undefined>, ids: readonly string[], rules: LimitRules): Record<string, Standing> {
  const known = ids.filter((id) => used[id] !== null && used[id] !== undefined);
  const { meters } = computeLimits(known.map((id) => ({ id, used: used[id]!, dailyAverage: null, projected: null })), rules);
  return Object.fromEntries(meters.map((m) => [m.id, { used: m.used, limit: m.limit, left: m.left, stage: meterStage(m.left, rules.near / 100) }]));
}

/** One day in the chart. `added` is null on the opening day, and for a meter that was not read that day. */
export type ReadDay = { date: string; cells: Record<string, { used: number; added: number | null }> };

/** The days the meters were read, oldest first, from the opening bill on. Two readings on one day count as one. */
export function readDays(points: Period["points"], ids: readonly string[]): ReadDay[] {
  const dates = [...new Set(ids.flatMap((id) => (points[id] ?? []).map((p) => p.date)))].sort();
  const before: Record<string, number> = {};
  return dates.map((date) => {
    const cells: ReadDay["cells"] = {};
    for (const id of ids) {
      const here = (points[id] ?? []).filter((p) => p.date === date).at(-1);
      if (here) {
        cells[id] = { used: here.used, added: before[id] === undefined ? null : here.used - before[id] };
        before[id] = here.used;
      } else if (before[id] !== undefined) cells[id] = { used: before[id], added: null };
    }
    return { date, cells };
  });
}

/**
 * Where the live meter lands on `end` at its pace since the house went on to it: from the last reading at which it had
 * not moved. Null while there is nothing to go by, or no days left.
 */
export function landing(days: readonly ReadDay[], id: string, end: string): number | null {
  const read = days.filter((d, i) => d.cells[id] && (i === 0 || d.cells[id].added !== null));
  const last = read.at(-1);
  if (!last || read.length < 2) return null;
  let from = read.length - 1;
  while (from > 0 && read[from].cells[id].added! > 0) from--;
  const span = daysBetween(read[from].date, last.date);
  const ahead = daysBetween(last.date, end);
  const gained = last.cells[id].used - read[from].cells[id].used;
  return span <= 0 || ahead <= 0 || gained <= 0 ? null : last.cells[id].used + Math.round((gained / span) * ahead);
}

/** The last day the chart shows: the closing bill, or the day the next one is due. */
export function chartEnd(period: Pick<Period, "open" | "close">, cycleDays: number, today: string): string | null {
  if (!period.open) return null;
  return period.close ?? (daysBetween(period.open, today) > cycleDays ? today : addDays(period.open, cycleDays));
}

/** Which of these positions (per cent, rising) keep their label when labels need `gap` between them. `end` is always kept clear. */
export function labelled(at: readonly number[], gap: number, end: number): boolean[] {
  let last = -Infinity;
  return at.map((x) => {
    const keep = x - last >= gap && (x === end || end - x >= gap);
    if (keep) last = x;
    return keep;
  });
}
