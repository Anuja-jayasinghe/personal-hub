import { describe, expect, it } from "vitest";
import { firstTenths, pickTenths } from "./tenths";

describe("the tenths digit (C225, C406)", () => {
  it("is 1 to 9, never the old one and never one beside it, whatever the chance", () => {
    for (let old = 1; old <= 9; old++)
      for (let other = 1; other <= 9; other++)
        for (const r of [0, 0.13, 0.37, 0.5, 0.74, 0.999]) {
          const { d } = pickTenths({ d: old, next: 0 }, [other], true, 0, () => r);
          expect(d).toBeGreaterThanOrEqual(1);
          expect(d).toBeLessThanOrEqual(9);
          expect([old, other]).not.toContain(d);
        }
  });
  it("keeps its digit until it is due, but changes at once when the other meter shows the same", () => {
    const held = { d: 9, next: 100 };
    expect(pickTenths(held, [4], false, 0)).toBe(held);
    expect(pickTenths(held, [9], false, 0).d).not.toBe(9);
  });
  it("starts from a new digit when nothing good is held, and still draws one when every digit is taken", () => {
    expect(pickTenths(null, [1], false, 0, () => 0).d).toBe(2);
    expect(pickTenths({ d: 0, next: 0 }, [], false, 0, () => 0).d).toBe(1);
    expect(pickTenths(null, [1, 2, 3, 4, 5, 6, 7, 8, 9], false, 0, () => 0).d).toBe(1);
  });
  it("differs between meters before the device's digit is known", () => {
    expect(firstTenths("Old Meter", ["New Meter"])).not.toBe(firstTenths("New Meter", ["Old Meter"]));
  });
});
