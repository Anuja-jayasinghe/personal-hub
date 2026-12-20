import { describe, expect, it } from "vitest";
import { parseClaim, parseCover, parseItem, type Result } from "./validate";

function ok<T>(r: Result<T>): T {
  if (!r.ok) throw new Error(r.error);
  return r.value;
}
function err<T>(r: Result<T>): string {
  if (r.ok) throw new Error("expected an error");
  return r.error;
}

describe("parseItem", () => {
  it("needs only a name", () => {
    expect(ok(parseItem({ name: " Fridge " }))).toMatchObject({ name: "Fridge", status: "active", price: null, purchasedOn: null });
  });
  it("checks the name, dates, price and status", () => {
    expect(err(parseItem({}))).toMatch(/Name is required/);
    expect(err(parseItem({ name: "a", purchasedOn: "2026-02-31" }))).toMatch(/Purchase date/);
    expect(err(parseItem({ name: "a", price: "-1" }))).toMatch(/Price/);
    expect(err(parseItem({ name: "a", status: "lost" }))).toMatch(/status/);
    expect(ok(parseItem({ name: "a", price: "125,000.50" })).price).toBe("125000.50");
  });
});

describe("parseCover", () => {
  it("starts on the purchase date and works out the end", () => {
    expect(ok(parseCover({ months: "24" }, "2026-03-10"))).toMatchObject({ label: "Whole item", startsOn: "2026-03-10", endsOn: "2028-03-10" });
  });
  it("keeps a cover with no dates", () => {
    expect(ok(parseCover({ label: "Motor" }, null))).toMatchObject({ endsOn: null, months: null });
  });
  it("refuses a length with no start, a bad length and an end before the start", () => {
    expect(err(parseCover({ months: "12" }, null))).toMatch(/start date/);
    expect(err(parseCover({ months: "1.5" }, "2026-01-01"))).toMatch(/whole number/);
    expect(err(parseCover({ months: "0" }, "2026-01-01"))).toMatch(/whole number/);
    expect(err(parseCover({ endsOn: "2025-12-31" }, "2026-01-01"))).toMatch(/before the start/);
  });
});

describe("parseClaim", () => {
  const today = "2026-12-20";
  it("needs a past or present date and a problem", () => {
    expect(err(parseClaim({ problem: "x" }, today))).toMatch(/Claim date is required/);
    expect(err(parseClaim({ claimedOn: "2026-12-21", problem: "x" }, today))).toMatch(/future/);
    expect(err(parseClaim({ claimedOn: today }, today))).toMatch(/Problem is required/);
    expect(ok(parseClaim({ claimedOn: today, problem: "No cooling" }, today))).toMatchObject({ outcome: "open", cost: null });
  });
});
