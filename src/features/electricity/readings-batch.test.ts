import { describe, expect, it } from "vitest";
import { carriedOver, cleanKwh, fullReading, givenDigits, keptDigits, parseBatch, previewReading, rolledOver, unusualRise } from "./readings-batch";

const A = { meterId: "a", name: "Meter A" };
const B = { meterId: "b", name: "Meter B" };

describe("cleanKwh", () => {
  it("accepts plain and comma-grouped numbers in whole units only (C212)", () => {
    expect(cleanKwh("17489")).toBe("17489");
    expect(cleanKwh(" 17,489 ")).toBe("17489");
    expect(cleanKwh("17,48,9")).toBeNull();
    expect(cleanKwh("abc")).toBeNull();
    expect(cleanKwh("12.345")).toBeNull();
    expect(cleanKwh("")).toBeNull();
    expect(cleanKwh(undefined)).toBeNull();
  });
});

describe("parseBatch", () => {
  it("returns a row for every meter, including unchanged values", () => {
    const r = parseBatch("2026-11-16", [{ ...A, raw: "17,489" }, { ...B, raw: "200" }]);
    expect(r).toEqual({ ok: true, date: "2026-11-16", rows: [{ meterId: "a", name: "Meter A", value: "17489" }, { meterId: "b", name: "Meter B", value: "200" }] });
  });
  it("needs a valid date", () => {
    expect(parseBatch("", [{ ...A, raw: "1" }]).ok).toBe(false);
    expect(parseBatch("2026-13-40", [{ ...A, raw: "1" }]).ok).toBe(false);
    expect(parseBatch(undefined, [{ ...A, raw: "1" }]).ok).toBe(false);
  });
  it("rejects a partial batch and identifies the missing meter", () => {
    const r = parseBatch("2026-11-16", [{ ...A, raw: "123" }, { ...B, raw: undefined }]);
    expect(r).toEqual({ ok: false, error: "Meter B: enter the reading." });
  });
  it("names every meter whose value is not a number", () => {
    const r = parseBatch("2026-11-16", [{ ...A, raw: "x1" }, { ...B, raw: "37429" }]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("Meter A");
  });
});

describe("previewReading", () => {
  it("says nothing for an empty field and flags junk", () => {
    expect(previewReading(1748900, "")).toEqual({ state: "empty" });
    expect(previewReading(1748900, "abc")).toEqual({ state: "invalid" });
  });
  it("flags a value below the last reading", () => {
    expect(previewReading(1748900, "17400")).toEqual({ state: "lower", last: 1748900 });
  });
  it("gives the increase since the last reading, zero included", () => {
    expect(previewReading(1748900, "17,513")).toEqual({ state: "ok", delta: 2400 });
    expect(previewReading(1748900, "17489")).toEqual({ state: "ok", delta: 0 });
  });
  it("has no increase to show when there is no earlier reading", () => {
    expect(previewReading(null, "100")).toEqual({ state: "ok", delta: null });
  });
});

describe("whole units and unusual rises (C212, C215, C359)", () => {
  it("refuses decimals and more than five digits", () => {
    for (const text of ["17489.5", "123456"]) expect(cleanKwh(text)).toBeNull();
    expect(cleanKwh("17,489")).toBe("17489");
  });

  it("counts an older decimal reading as its whole part", () => expect(previewReading(1072040, "10720")).toEqual({ state: "ok", delta: 0 }));

  it("queries a rise over 30 units a day, one day at least", () => {
    expect(unusualRise(1000000, "2026-11-01", 1003000, "2026-11-01")).toBe(false);
    expect(unusualRise(1000000, "2026-11-01", 1003100, "2026-11-01")).toBe(true);
    expect(unusualRise(1000000, "2026-11-01", 1009000, "2026-11-04")).toBe(false);
    expect(unusualRise(1000000, "2026-11-01", 1009100, "2026-11-04")).toBe(true);
  });
});

describe("the meter that takes its last reading again (C477)", () => {
  const live = { id: "a", lastValue: 1748900, lastDate: "2026-01-01" };
  const resting = { id: "b", lastValue: 1068040, lastDate: "2026-01-01" };
  const both = [live, resting];
  const today = "2026-01-05";

  it("is the one left blank, whichever was typed, in five digits and whole units", () => {
    expect(carriedOver(both, { a: "17500" }, today, today)).toEqual({ id: "b", value: "10680" });
    expect(carriedOver(both, { a: "", b: "10690" }, today, today)).toEqual({ id: "a", value: "17489" });
    expect(carriedOver([live, { ...resting, lastValue: 35100 }], { a: "17500" }, today, today)).toEqual({ id: "b", value: "00351" });
  });
  it("is none while the typed one is unfinished, lower or has not moved", () => {
    for (const a of ["", "175", "17000", "17489"]) expect(carriedOver(both, { a }, today, today)).toBeNull();
  });
  it("is none once both are being typed", () => expect(carriedOver(both, { a: "17500", b: "1" }, today, today)).toBeNull());
  it("is none for an older day, a missing last reading, or any other number of meters", () => {
    expect(carriedOver(both, { a: "17500" }, "2026-01-04", today)).toBeNull();
    expect(carriedOver([live, { id: "b", lastValue: null, lastDate: null }], { a: "17500" }, today, today)).toBeNull();
    expect(carriedOver([{ id: "a", lastValue: null, lastDate: null }, resting], { a: "17500" }, today, today)).toBeNull();
    expect(carriedOver([live], { a: "17500" }, today, today)).toBeNull();
    expect(carriedOver([...both, { ...resting, id: "c" }], { a: "17500" }, today, today)).toBeNull();
  });
});

describe("typing the last three digits (C478)", () => {
  const m = (whole: number, lastDate = "2026-01-01") => ({ id: "a", lastValue: whole * 100, lastDate });

  it("gives the first two for today only, and only while the last reading is a month old or less", () => {
    expect(givenDigits(m(10687), "2026-01-31", "2026-01-31")).toBe(2);
    expect(givenDigits(m(10687), "2026-02-01", "2026-02-01")).toBe(0);
    expect(givenDigits(m(10687), "2026-01-04", "2026-01-05")).toBe(0);
    expect(givenDigits(m(99500), "2026-01-05", "2026-01-05")).toBe(0);
    expect(givenDigits({ id: "a", lastValue: null, lastDate: null }, "2026-01-05", "2026-01-05")).toBe(0);
  });
  it("is the first reading from the last one on that ends in the three digits", () => {
    expect(fullReading("700", 1068740, 2)).toBe("10700");
    expect(fullReading("687", 1068740, 2)).toBe("10687");
    expect(fullReading("012", 1098700, 2)).toBe("11012");
    expect(fullReading("005", 999000, 2)).toBe("10005");
    expect(fullReading("360", 35100, 2)).toBe("00360");
  });
  it("leaves unfinished digits and all five alone", () => {
    for (const d of ["", "7", "70", "1070", "10700"]) expect(fullReading(d, 1068700, 2)).toBe(d);
    expect(fullReading("700", 1068700, 0)).toBe("700");
  });
  it("lets the whole number be typed out of habit, and ignores a digit too many", () => {
    expect(keptDigits("10700", 1068700, 2)).toBe("10700");
    expect(keptDigits("1101", 1068700, 2)).toBe("1101");
    expect(keptDigits("7005", 1068700, 2)).toBe("700");
    expect(keptDigits("70a0", 1068700, 2)).toBe("700");
    expect(keptDigits("123456", 1068700, 0)).toBe("12345");
  });
  it("knows when the first two moved on, and a near slip is an unusual rise even after a month", () => {
    expect(rolledOver("686", 1068700, 2)).toBe(true);
    expect(rolledOver("687", 1068700, 2)).toBe(false);
    expect(unusualRise(1068700, "2026-01-01", Number(fullReading("686", 1068700, 2)) * 100, "2026-01-31")).toBe(true);
  });
});
