import { describe, expect, it } from "vitest";
import { pageOutline, type OutlineRecords } from "./page-outline";

const TODAY = "2026-11-23";
const at = new Date("2026-01-01T00:00:00Z");
const rules = { oilChangeMonths: 6, oilChangeKm: 2500, oilChangeTypes: ["Oil change", "Full service"] };
const renewal = (id: string, type: string, expiryDate: string, extra: Partial<OutlineRecords["renewals"][number]> = {}) => ({ id, vehicleId: "v", type, provider: null, startDate: null, expiryDate, amount: null, renewedAt: null, createdAt: at, odometerKm: null, ...extra });
const service = (id: string, serviceType: string, odometerKm: number | null, nextDueDate: string | null = null) => ({ id, vehicleId: "v", serviceDate: `2026-0${id}-01`, serviceType, garage: null, odometerKm, cost: null, nextDueDate, createdAt: at });
const outline = (records: Partial<OutlineRecords>, ignoreEmissionOdometer = false) => pageOutline({ renewals: [], services: [], readings: [], ...records, ignoreEmissionOdometer, rules, today: TODAY });

describe("the outline of a vehicle's page, for its loading screen (C444)", () => {
  it("a vehicle with nothing recorded is blank, with no cards", () => {
    expect(outline({})).toEqual({ blank: true, cards: [], services: 0, moreServices: false, points: 0, reading: false });
  });
  it("counts the date cards that will show, with the oil card's km line, soonest first", () => {
    const o = outline({
      renewals: [renewal("a", "Insurance", "2027-05-01"), renewal("b", "Insurance", "2026-05-01", { renewedAt: at }), renewal("c", "Revenue licence", "2026-12-01")],
      services: [service("9", "Oil change", 48_000, "2027-02-01")],
      readings: [{ id: "r", readingDate: "2026-11-01", km: 49_000, note: null, createdAt: at }],
    });
    expect(o.cards).toEqual([{ ring: true, lines: 1 }, { ring: true, lines: 2 }, { ring: true, lines: 1 }]);
  });
  it("a card with no date has no ring but still its lines", () => {
    expect(outline({ renewals: [renewal("a", "Insurance", "2027-05-01")] }).cards).toEqual([{ ring: true, lines: 1 }, { ring: false, lines: 1 }]);
    expect(outline({ services: [service("9", "Oil change", null)] }).cards).toEqual([{ ring: false, lines: 2 }]);
  });
  it("shows three services at first and says when there are more", () => {
    const four = ["1", "2", "3", "4"].map((id) => service(id, "Tyres", null));
    expect(outline({ services: four.slice(0, 3) })).toMatchObject({ services: 3, moreServices: false });
    expect(outline({ services: four })).toMatchObject({ services: 3, moreServices: true });
  });
  it("counts odometer values as the page does, without a certificate that prints a wrong one", () => {
    const records = { renewals: [renewal("e", "Emission test", "2027-05-01", { startDate: "2026-05-01", odometerKm: 40_000 })], services: [service("9", "Tyres", 48_000)] };
    expect(outline(records)).toMatchObject({ points: 2, reading: true });
    expect(outline(records, true)).toMatchObject({ points: 1, reading: true });
  });
});
