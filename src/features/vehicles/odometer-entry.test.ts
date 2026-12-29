import { describe, expect, it } from "vitest";
import type { OdometerPoint } from "./odometer";
import { historyFor, kmDigits, odometerEntry } from "./odometer-entry";

const at = (id: string, date: string, km: number, source: OdometerPoint["source"] = "reading"): OdometerPoint => ({ id, source, date, km, label: null, createdAt: new Date(`${date}T00:00:00Z`) });
const TODAY = "2026-12-27";
const points = [at("a", "2026-10-01", 44000), at("b", "2026-11-24", 45200, "service"), at("c", "2026-12-20", 46000)];

describe("odometerEntry", () => {
  it("shows the last reading until something is typed", () => {
    expect(odometerEntry(points, "", TODAY, TODAY)).toEqual({ before: 46000, state: "empty", delta: null, words: "Last reading, 20 Dec" });
  });
  it("says how far was driven", () => {
    expect(odometerEntry(points, "46350", TODAY, TODAY)).toMatchObject({ state: "ok", delta: 350, words: "since 20 Dec" });
  });
  it("waits while the number is still short, then says it is lower", () => {
    expect(odometerEntry(points, "4500", TODAY, TODAY)).toMatchObject({ state: "typing", words: "Last reading, 20 Dec" });
    expect(odometerEntry(points, "45999", TODAY, TODAY)).toMatchObject({ state: "wrong", words: "Lower than 46,000 km on 20 Dec. Check it." });
  });
  it("measures from the reading before an earlier date, and stays under the one after it", () => {
    expect(odometerEntry(points, "45500", "2026-12-01", TODAY)).toMatchObject({ before: 45200, state: "ok", delta: 300, words: "since 24 Nov" });
    expect(odometerEntry(points, "46001", "2026-12-01", TODAY)).toMatchObject({ state: "wrong", words: "Higher than 46,000 km on 20 Dec. Check it." });
  });
  it("has words for the first reading and for a date before all others", () => {
    expect(odometerEntry([], "", TODAY, TODAY)).toMatchObject({ before: null, words: "The first reading" });
    expect(odometerEntry([], "0", TODAY, TODAY)).toMatchObject({ state: "ok", delta: null });
    expect(odometerEntry(points, "43000", "2026-09-01", TODAY)).toMatchObject({ before: null, state: "ok", delta: null, words: "The first reading" });
  });
});

describe("historyFor", () => {
  it("leaves out the reading being changed, but not a service with the same id", () => {
    expect(historyFor(points, "c").map((p) => p.id)).toEqual(["a", "b"]);
    expect(historyFor(points, "b").map((p) => p.id)).toEqual(["a", "b", "c"]);
  });
  it("leaves out a value that fits nowhere", () => {
    expect(historyFor([...points, at("x", "2026-11-01", 900000)]).map((p) => p.id)).toEqual(["a", "b", "c"]);
  });
});

describe("kmDigits", () => {
  it("keeps digits, at most seven, without zeros in front", () => {
    expect(kmDigits("045,200 km")).toBe("45200");
    expect(kmDigits("0")).toBe("0");
    expect(kmDigits("123456789")).toBe("1234567");
  });
});
