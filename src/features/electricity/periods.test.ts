import { describe, expect, it } from "vitest";
import { billPeriods, type PeriodMeterInput } from "./periods";

const at = (date: string) => new Date(`${date}T00:00:00Z`);
const bill = (date: string, reading: number, units = 0) => ({ billDate: date, readingDate: date, currentReading: reading * 100, units: units * 100, createdAt: at(date) });
const reading = (id: string, date: string, value: number, replacedFinal: number | null = null) => ({
  id,
  date,
  value: value * 100,
  replacedFinal: replacedFinal === null ? null : replacedFinal * 100,
  createdAt: at(date),
});

const meters: PeriodMeterInput[] = [
  { id: "a", bills: [bill("2026-10-31", 100), bill("2026-11-30", 160, 60)], readings: [reading("a1", "2026-11-10", 120), reading("a2", "2026-12-04", 170)] },
  { id: "m", bills: [bill("2026-10-31", 500), bill("2026-11-29", 540, 40)], readings: [reading("m1", "2026-11-10", 510)] },
];

describe("billPeriods", () => {
  const periods = billPeriods(meters, "2026-12-22");

  it("names a period after its closing bill, and the running one after the next month", () => {
    expect(periods.map((p) => [p.month, p.open, p.close, p.running])).toEqual([
      ["2026-11", "2026-10-31", "2026-11-30", false],
      ["2026-12", "2026-11-30", null, true],
    ]);
  });

  it("counts each meter from its own opening bill and ends a past period on the closing reading", () => {
    const [nov, dec] = periods;
    expect(nov.used).toEqual({ a: 6000, m: 4000 });
    expect(nov.rows.map((r) => r.date)).toEqual(["2026-11-30", "2026-11-29", "2026-11-10"]);
    expect(nov.rows[0].cells.a).toEqual({ id: null, value: 16000, delta: 4000, replacedFinal: null });
    expect(nov.rows[2].cells.a.delta).toBe(2000);
    expect(dec.used).toEqual({ a: 1000, m: 0 });
    expect(dec.rows.map((r) => r.cells.a?.id)).toEqual(["a2"]);
    expect(dec.points.a.at(-1)).toEqual({ date: "2026-12-04", used: 1000 });
  });

  it("keeps two readings of one day apart and steps across a replaced meter", () => {
    const [only] = billPeriods([{ id: "a", bills: [bill("2026-11-30", 900)], readings: [reading("x", "2026-12-02", 910), { ...reading("y", "2026-12-02", 5, 915), createdAt: at("2026-12-03") }] }], "2026-12-22");
    expect(only.rows.map((r) => r.cells.a.id)).toEqual(["y", "x"]);
    // 10 up to the swap, then the old meter's last 5 units; the new meter's starting figure is not usage.
    expect(only.used.a).toBe(1500);
  });

  it("shows everything in one running period before there is a bill, and older readings before the first", () => {
    const noBill = billPeriods([{ id: "a", bills: [], readings: [reading("x", "2026-12-02", 10)] }], "2026-12-22");
    expect(noBill).toHaveLength(1);
    expect(noBill[0]).toMatchObject({ month: "2026-12", running: true, open: null, used: { a: null } });
    const early = billPeriods([{ id: "a", bills: [bill("2026-11-30", 900)], readings: [reading("x", "2026-11-02", 880)] }], "2026-12-22");
    expect(early.map((p) => p.month)).toEqual(["2026-11", "2026-12"]);
  });
});

describe("periods run from one bill to the next, not by the calendar (C230)", () => {
  it("keeps two bills of one month apart and runs the chart on to the closing bill", () => {
    const periods = billPeriods([{ id: "a", bills: [bill("2026-10-01", 100), bill("2026-10-31", 160, 60)], readings: [] }], "2026-12-22");
    expect(periods.map((p) => [p.open, p.close, p.used.a])).toEqual([["2026-10-01", "2026-10-31", 6000], ["2026-10-31", null, 0]]);
    expect(periods[0].points.a).toEqual([{ date: "2026-10-01", used: 0 }, { date: "2026-10-31", used: 6000 }]);
  });
});
