import { describe, expect, it } from "vitest";
import { parseWarranty } from "./validate";

const ok = (raw: Record<string, string>) => {
  const r = parseWarranty(raw);
  if (!r.ok) throw new Error(r.error);
  return r.value;
};
const err = (raw: Record<string, string>) => {
  const r = parseWarranty(raw);
  if (r.ok) throw new Error("expected an error");
  return r.error;
};

describe("parseWarranty", () => {
  it("needs only a name", () => {
    expect(ok({ name: " Fridge " })).toEqual({ item: { name: "Fridge", kind: "other", seller: null, serialNumber: null, purchasedOn: null }, period: null });
  });
  it("works out the end from the purchase date and a length", () => {
    expect(ok({ name: "a", kind: "tv", purchasedOn: "2026-03-10", months: "18" }).period).toEqual({ startsOn: "2026-03-10", months: 18, endsOn: "2027-09-10" });
  });
  it("takes an end date alone, and leaves the purchase date as it is", () => {
    const value = ok({ name: "a", mode: "end", endsOn: "2028-01-01", purchasedOn: "2020-01-01" });
    expect(value.period).toEqual({ startsOn: null, months: null, endsOn: "2028-01-01" });
    expect("purchasedOn" in value.item).toBe(false);
  });
  it("refuses a missing name, bad dates and a bad length", () => {
    expect(err({})).toMatch(/Name is required/);
    expect(err({ name: "a", purchasedOn: "2026-02-31" })).toMatch(/Purchase date/);
    expect(err({ name: "a", months: "12" })).toMatch(/date you bought/);
    expect(err({ name: "a", months: "601", purchasedOn: "2026-01-01" })).toMatch(/1 to 600/);
    expect(err({ name: "a", months: "1.5", purchasedOn: "2026-01-01" })).toMatch(/1 to 600/);
  });
});
