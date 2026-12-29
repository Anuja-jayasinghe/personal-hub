import { describe, expect, it } from "vitest";
import { numberTextAllowed } from "./number-input";

describe("number fields (C260)", () => {
  it("takes digits and a decimal point only", () => {
    expect(numberTextAllowed("10720.4", false)).toBe(true);
    for (const text of ["1e5", "+1", "-1", "12a", "1 000"]) expect(numberTextAllowed(text, false)).toBe(false);
  });
  it("takes a minus sign only where the field can be below zero", () => expect(numberTextAllowed("-1", true)).toBe(true));
});
