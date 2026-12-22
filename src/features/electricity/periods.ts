import { addMonths, daysBetween, monthOf } from "@/lib/dates";
import type { BillMark } from "./since-bill";
import { sortReadings, usageFrom, type Reading } from "./usage";

/**
 * Old data by bill, from one bill to the next, not the calendar (C230), for all meters together. Pure: no database, no
 * clock. Amounts are hundredths of a kWh. A period is named after the bill that closes it; the running one
 * after the month its bill is due. Only dates, readings and units go in and out: no money.
 */

export type PeriodBill = BillMark & { units: number };

export type PeriodMeterInput = { id: string; bills: readonly PeriodBill[]; readings: readonly Reading[] };

export type PeriodCell = {
  /** Null for the closing bill's own reading, which is not a reading anyone can edit. */
  id: string | null;
  value: number;
  /** Used since the reading before it (or since the opening bill); null when there is neither. */
  delta: number | null;
  replacedFinal: number | null;
};

export type PeriodRow = { key: string; date: string; cells: Record<string, PeriodCell> };

export type Period = {
  /** "YYYY-MM" */
  month: string;
  /** The opening bill's date; null before the first bill. */
  open: string | null;
  /** The closing bill's date; null for the running period. */
  close: string | null;
  running: boolean;
  /** Per meter: the reading on the opening bill. */
  bill: Record<string, number | null>;
  /** Per meter: units used in the period. */
  used: Record<string, number | null>;
  /** Per meter: units used so far at each date, for the chart; empty without an opening bill. */
  points: Record<string, { date: string; used: number }[]>;
  /** Newest first. */
  rows: PeriodRow[];
};

type Boundary = { date: string; bill: PeriodBill | null };
type Cycle = { date: string; first: string; bills: Map<string, PeriodBill> };

/** Bills of one round: each meter once, taken within a few days of each other. */
const SAME_ROUND_DAYS = 15;

/** The bill rounds, oldest first: a meter billed again, or a long gap, starts the next one. */
function billRounds(meters: readonly PeriodMeterInput[]): Cycle[] {
  const all = meters
    .flatMap((m) => m.bills.map((bill) => ({ meter: m.id, bill })))
    .sort((a, b) => a.bill.readingDate.localeCompare(b.bill.readingDate) || a.bill.createdAt.getTime() - b.bill.createdAt.getTime());
  const rounds: Cycle[] = [];
  for (const { meter, bill } of all) {
    const open = rounds.at(-1);
    // The same reading day entered twice is a correction: the later entry wins.
    const again = open?.bills.get(meter);
    if (!open || (again && again.readingDate !== bill.readingDate) || daysBetween(open.first, bill.readingDate) > SAME_ROUND_DAYS) {
      rounds.push({ date: bill.readingDate, first: bill.readingDate, bills: new Map([[meter, bill]]) });
    } else {
      open.bills.set(meter, bill);
      open.date = bill.readingDate;
    }
  }
  return rounds;
}

/** A meter's end of one round: its own bill, or else the day the others were billed. */
function boundary(meter: PeriodMeterInput, round: Cycle): Boundary {
  const own = round.bills.get(meter.id);
  return own ? { date: own.readingDate, bill: own } : { date: round.date, bill: null };
}

/** The bill periods, oldest first. There is always at least the running one. */
export function billPeriods(meters: readonly PeriodMeterInput[], today: string): Period[] {
  const rounds = billRounds(meters);
  const last = rounds.length - 1;
  const periods: Period[] = [];

  // -1 is what came before the first bill (or everything, when there is no bill yet).
  for (let i = -1; i <= last; i++) {
    const running = i === last;
    const period: Period = { month: "", open: null, close: null, running, bill: {}, used: {}, points: {}, rows: [] };
    const rows = new Map<string, PeriodRow>();
    const put = (date: string, nth: number, meterId: string, cell: PeriodCell) => {
      const key = `${date}:${nth}`;
      const row = rows.get(key) ?? { key, date, cells: {} };
      row.cells[meterId] = cell;
      rows.set(key, row);
    };

    for (const meter of meters) {
      const lower = i >= 0 ? boundary(meter, rounds[i]) : null;
      const upper = running ? null : boundary(meter, rounds[i + 1]);
      if (lower && (!period.open || lower.date > period.open)) period.open = lower.date;
      if (upper && (!period.close || upper.date > period.close)) period.close = upper.date;

      const opening = lower?.bill?.currentReading ?? null;
      const inside = sortReadings(meter.readings.filter((r) => (!lower || r.date > lower.date) && (!upper || r.date <= upper.date)));
      const points = opening === null ? [] : [{ date: lower!.date, used: 0 }];
      const seen = new Map<string, number>();
      let previous = opening;
      let total = 0;
      for (const r of inside) {
        const delta = previous === null ? null : usageFrom(previous, [r]);
        const nth = seen.get(r.date) ?? 0;
        seen.set(r.date, nth + 1);
        put(r.date, nth, meter.id, { id: r.id, value: r.value, delta, replacedFinal: r.replacedFinal });
        previous = r.value;
        if (opening !== null) points.push({ date: r.date, used: (total += delta!) });
      }
      // A past period ends on its closing bill's reading, unless someone read the meter that day.
      if (upper?.bill && !seen.has(upper.date)) {
        const value = upper.bill.currentReading;
        const delta = previous === null || value < previous ? null : value - previous;
        put(upper.date, 0, meter.id, { id: null, value, delta, replacedFinal: null });
        // The chart runs on to the bill, not just to the last reading by hand.
        if (opening !== null && delta !== null) points.push({ date: upper.date, used: (total += delta) });
      }

      period.bill[meter.id] = opening;
      period.points[meter.id] = points;
      period.used[meter.id] = running ? (opening === null ? null : total) : (upper?.bill?.units ?? null);
    }

    if (i === -1 && !running && ![...rows.values()].some((r) => Object.values(r.cells).some((c) => c.id !== null))) continue;
    period.month = !running ? monthOf(rounds[i + 1].date) : last >= 0 ? addMonths(monthOf(rounds[last].date), 1) : monthOf(today);
    period.rows = [...rows.values()].sort((a, b) => b.key.localeCompare(a.key));
    periods.push(period);
  }
  return periods;
}
