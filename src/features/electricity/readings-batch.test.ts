import { describe, expect, it } from "vitest";
import { cleanKwh, parseBatch, previewReading, unusualRise } from "./readings-batch";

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
    expect(r).toEqual({ ok: false, error: "Meter B: enter or confirm the reading." });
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
