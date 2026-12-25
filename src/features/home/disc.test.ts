import { describe, expect, it } from "vitest";
import type { ReminderItem, ReminderResult } from "@/features/reminders/engine";
import { addDays, daysBetween } from "@/lib/dates";
import { billsSum, chequesSum, discThings, placeFrom, poseAt, stepFor, type DiscInput } from "./disc";
import { nextUp } from "./home";

const today = "2026-12-21";
const item = (id: string, title: string, days: number, href: string, more: Partial<ReminderItem> = {}): ReminderItem => ({ id, title, dueDate: addDays(today, days), href, kind: "x", ...more });
const water = item("bill-item:w", "Water · LKR 1,250.00", -3, "/bills");
const power = item("electricity-bill:e", "Electricity bill · Annex", 9, "/bills#electricity-bill-e", { ownerId: "m1", notice: { what: "Electricity bill", who: "Annex" } });
const cheque = item("cheque:c", "Deposit cheque · Fernando · LKR 25,000.00", 3, "/cheques/c", { ownerId: "c" });
const licence = item("renewal:r", "Revenue licence · Sedan", 23, "/vehicles/v?item=renewal:r", { ownerId: "v", notice: { what: "Revenue licence", who: "Sedan" } });
const service = item("service:s", "AC service · Sedan", 80, "/vehicles/v?item=service:s", { ownerId: "v", notice: { what: "Service", who: "Sedan" } });

function disc(items: ReminderItem[], more: Partial<DiscInput> = {}) {
  const results = items.map((i) => ({ item: i, daysUntil: daysBetween(today, i.dueDate) })).filter((r) => r.daysUntil <= 30) as unknown as ReminderResult[];
  return discThings({
    rows: nextUp({ reminders: results, checks: [], today }),
    results,
    items,
    vehicles: [{ id: "v", nickname: "Sedan", registrationNumber: "CAB-1234", vehicleType: "car", make: null, model: null }],
    billItems: [{ id: "w", frequency: "monthly", kind: "bill" }],
    electricityBills: [{ id: "e", units: "171.00" }],
    cheques: [{ id: "c", kind: "regular", fromParty: "Fernando", bank: null, amount: "25000.00", chequeDate: addDays(today, 3) }],
    warranties: [],
    metered: true,
    hidden: [],
    sums: {},
    today,
    ...more,
  });
}
const warranty = (id: string, days: number) => ({ id, name: id, kind: "fridge" as const, endsOn: addDays(today, days), share: 0.5 });

describe("what stands on the turntable", () => {
  it("puts everything on the list in the order of its date, with this cycle at today", () => {
    expect(disc([licence, cheque, power, water]).map((t) => [t.name, t.art.is])).toEqual([
      ["Water", "bill"],
      ["This cycle", "usage"],
      ["Fernando", "cheque"],
      ["Electricity Annex", "bill"],
      ["Sedan revenue licence", "vehicle"],
    ]);
  });

  it("says when, the day and the figure that is known", () => {
    const [w, , c, e, l] = disc([licence, cheque, power, water]);
    expect([w.line, c.line, e.line, l.line]).toEqual(["3 days late · 18 Dec · 1,250", "in 3 days · 24 Dec · 25,000", "in 9 days · 30 Dec", "in 23 days · 13 Jan · CAB-1234"]);
    expect(w.art).toMatchObject({ amount: "1,250", row: ["COMES", "EVERY MONTH"] });
    // No amount on the bill: nothing is made up for it.
    expect(e.art).toMatchObject({ amount: null, row: ["UNITS", "171"] });
  });

  it("keeps the date of a part that is switched off, as a pin", () => {
    const things = disc([licence, water], { hidden: ["vehicles"] });
    expect(things.map((t) => t.art.is)).toEqual(["bill", "usage", "pin"]);
    expect(things[2].line).toContain("13 Jan");
  });

  it("shows a meter that is due to be read, and a vehicle that is gone from the list, as a pin", () => {
    const rows = nextUp({ reminders: [], checks: [{ meterName: "Annex", dueDate: today }], today });
    expect(disc([], { rows }).map((t) => [t.name, t.art.is])).toEqual([["Read Annex", "pin"], ["This cycle", "usage"]]);
    expect(disc([licence], { vehicles: [] })[1].art.is).toBe("pin");
  });

  it("shows a running warranty that ends within 30 days, and never one that has ended", () => {
    expect(disc([water, cheque, licence], { warranties: [warranty("Blender", 27), warranty("Old", -1), warranty("Fridge", 120)] }).map((t) => t.name)).toEqual(["Water", "This cycle", "Fernando", "Sedan revenue licence", "Blender warranty"]);
  });

  it("tops a quiet month up to three coming things, from vehicles and warranties only", () => {
    const autopay = item("bill-item:tv", "Television", 45, "/bills");
    const stale = item("cheque-stale:c", "Cheque goes stale · Fernando", 170, "/cheques/c", { ownerId: "c" });
    const names = disc([service, autopay, stale, licence], { warranties: [warranty("Fridge", 120), warranty("Pump", 300)] }).map((t) => t.name);
    expect(names).toEqual(["This cycle", "Sedan revenue licence", "Sedan AC service", "Fridge warranty"]);
  });

  it("is empty with no meters and nothing due", () => expect(disc([], { metered: false })).toEqual([]));
});

describe("the line under a section's thing", () => {
  it("adds the bills up only when there are several", () => {
    expect(billsSum({ cents: 125000, count: 1, withoutAmount: 0 })).toBeNull();
    expect(billsSum({ cents: 3183000, count: 6, withoutAmount: 0 })).toBe("6 bills to pay, 31,830 in all");
    expect(billsSum({ cents: 125000, count: 3, withoutAmount: 2 })).toBe("3 bills to pay, 1,250 without the 2 not entered");
    expect(billsSum({ cents: 0, count: 2, withoutAmount: 2 })).toBe("2 bills to pay");
  });
  it("names the cheques held", () => expect([chequesSum("3 held"), chequesSum("1 held"), chequesSum("None"), chequesSum("2 stale")]).toEqual(["3 cheques held", null, null, null]));
});

describe("where things stand", () => {
  it("goes the short way round", () => expect([placeFrom(8, 0, 9), placeFrom(1, 8, 9), placeFrom(2, 0, 9)]).toEqual([-1, 2, 2]));
  it("puts the front one largest, brightest and lowest", () => {
    const [front, side, back] = [0, 2, 4.5].map((o) => poseAt(o, 9));
    expect(front.scale).toBeGreaterThan(side.scale);
    expect(side.scale).toBeGreaterThan(back.scale);
    expect(front.light).toBeGreaterThan(back.light);
    expect(front.y).toBeGreaterThan(back.y);
    expect([front.caption, side.caption, back.rim]).toEqual([0, 1, 0]);
  });
  it("never stands them closer than ten to a round: with more, the rest are out of sight at the back", () => {
    expect([stepFor(4), stepFor(9), stepFor(16)]).toEqual([90, 40, 36]);
    expect([poseAt(0, 16).seen, poseAt(3, 16).seen, poseAt(6, 16).seen]).toEqual([1, 1, 0]);
    expect(poseAt(4.5, 9).seen).toBe(1);
  });
});
