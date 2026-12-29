import { describe, expect, it } from "vitest";
import { parseMeter, parseReading } from "./validate";

describe("parseMeter", () => {
  it("needs a name and tidies the rest", () => {
    expect(parseMeter({ name: "  Main   house " , accountNumber: " 123 456 ", notes: " ok " })).toEqual({
      ok: true,
      value: { name: "Main house", accountNumber: "123 456", notes: "ok" },
    });
    expect(parseMeter({ name: "A" })).toEqual({ ok: true, value: { name: "A", accountNumber: null, notes: null } });
    expect(parseMeter({ name: "  " }).ok).toBe(false);
  });

  it("limits lengths", () => {
    expect(parseMeter({ name: "x".repeat(61) }).ok).toBe(false);
    expect(parseMeter({ name: "A", accountNumber: "x".repeat(41) }).ok).toBe(false);
    expect(parseMeter({ name: "A", notes: "x".repeat(501) }).ok).toBe(false);
  });
});

describe("parseReading", () => {
  const base = { readingDate: "2026-11-13", value: "12,345" };

  it("accepts a plain reading", () => {
    expect(parseReading(base)).toEqual({ ok: true, value: { readingDate: "2026-11-13", value: "12345", note: null } });
  });

  it("requires a real date and a numeric value", () => {
    expect(parseReading({ value: "5" }).ok).toBe(false);
    expect(parseReading({ readingDate: "2026-02-31", value: "5" }).ok).toBe(false);
    expect(parseReading({ readingDate: "2026-11-13", value: "abc" }).ok).toBe(false);
    expect(parseReading({ readingDate: "2026-11-13", value: "-5" }).ok).toBe(false);
    for (const value of ["1.5", "123456"]) expect(parseReading({ readingDate: "2026-11-13", value }).ok).toBe(false);
  });

  it("limits the note", () => {
    expect(parseReading({ ...base, note: "x".repeat(501) }).ok).toBe(false);
  });
});
