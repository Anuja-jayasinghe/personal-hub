import { describe, expect, it } from "vitest";
import { chartEnd, labelled, landing, readDays, shortNames, standings } from "./charts";

const RULES = { low: 12000, high: 18000, near: 1000 };

describe("shortNames", () => {
  it("drops what the names share and shortens long ones", () => {
    expect(shortNames(["Old Meter", "New Meter"])).toEqual(["Old", "New"]);
    expect(shortNames(["Annex", "Main house"])).toEqual(["Annex", "Main"]);
    expect(shortNames(["Meter"])).toEqual(["Meter"]);
  });
});

describe("standings", () => {
  it("lets one meter past the low limit, and calls the other one over (C82)", () => {
    const s = standings({ a: 12600, b: 15800 }, ["a", "b"], RULES);
    expect(s.a).toMatchObject({ limit: 12000, left: -600, stage: "over" });
    expect(s.b).toMatchObject({ limit: 18000, left: 2200, stage: "cool" });
  });
  it("shows near at the setting, and skips a meter with nothing known", () => {
    const s = standings({ a: 11700, b: null }, ["a", "b"], RULES);
    expect(s.a.stage).toBe("near");
    expect(s.b).toBeUndefined();
  });
});

describe("readDays", () => {
  it("joins two readings on one day and carries a meter that was not read", () => {
    const days = readDays(
      { a: [{ date: "2026-12-03", used: 0 }, { date: "2026-12-10", used: 500 }, { date: "2026-12-10", used: 800 }], b: [{ date: "2026-12-03", used: 0 }, { date: "2026-12-12", used: 200 }] },
      ["a", "b"],
    );
    expect(days.map((d) => d.date)).toEqual(["2026-12-03", "2026-12-10", "2026-12-12"]);
    expect(days[0].cells.a).toEqual({ used: 0, added: null });
    expect(days[1].cells).toEqual({ a: { used: 800, added: 800 }, b: { used: 0, added: null } });
    expect(days[2].cells).toEqual({ a: { used: 800, added: null }, b: { used: 200, added: 200 } });
  });
});

describe("landing", () => {
  const days = readDays({ a: [["03", 0], ["18", 0], ["21", 2100], ["23", 4000]].map(([d, used]) => ({ date: `2026-12-${d}`, used: used as number })) }, ["a"]);
  it("goes by the pace since the meter started to move", () => {
    expect(landing(days, "a", "2027-01-02")).toBe(12000);
  });
  it("says nothing without a pace or days left", () => {
    expect(landing(days, "a", "2026-12-23")).toBeNull();
    expect(landing(days.slice(0, 2), "a", "2027-01-02")).toBeNull();
    expect(landing(days, "b", "2027-01-02")).toBeNull();
  });
});

describe("the days along the chart", () => {
  it("end on the closing bill, the day the next is due, or today when that is late", () => {
    expect(chartEnd({ open: "2026-11-04", close: "2026-12-03" }, 30, "2026-12-27")).toBe("2026-12-03");
    expect(chartEnd({ open: "2026-12-03", close: null }, 30, "2026-12-27")).toBe("2027-01-02");
    expect(chartEnd({ open: "2026-12-03", close: null }, 30, "2027-01-09")).toBe("2027-01-09");
    expect(chartEnd({ open: null, close: null }, 30, "2026-12-27")).toBeNull();
  });
  it("keep their labels apart, the last one always", () => {
    expect(labelled([0, 5, 12, 95, 100], 10, 100)).toEqual([true, false, true, false, true]);
  });
});
