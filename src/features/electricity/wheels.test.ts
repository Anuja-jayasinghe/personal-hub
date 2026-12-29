import { describe, expect, it } from "vitest";
import { meterStage, wheelPositions, rollWheels } from "./wheels";

describe("wheelPositions", () => {
  it("shows the digits, units wheel first", () => expect(wheelPositions(141, 3)).toEqual([1, 4, 1]));
  it("carries only while the wheels to the right pass 9", () => {
    expect(wheelPositions(19.5, 2)).toEqual([9.5, 1.5]);
    expect(wheelPositions(18.5, 2)).toEqual([8.5, 1]);
  });
});

describe("meterStage", () => {
  it("is calm until ten units are left, and over once past", () => {
    expect(meterStage(1100, 10)).toBe("cool");
    expect(meterStage(1000, 10)).toBe("near");
    expect(meterStage(-1, 10)).toBe("over");
    expect(meterStage(null, 10)).toBe("cool");
  });
});

describe("rollWheels: counting up on a fresh load (C407)", () => {
  it("starts at one value and lands exactly on the other, near or far", () => {
    for (const [from, to, wheels] of [[0, 40, 3], [0, 115, 3], [0, 0, 3], [374600, 375009, 6], [175860, 177019, 6], [999, 1001, 4]]) {
      const roll = rollWheels(from, to, wheels);
      expect(roll(1)).toEqual(wheelPositions(to, wheels));
      if (to > from) expect(roll(0)).toEqual(wheelPositions(from, wheels));
    }
  });
  it("only ever shows positions a wheel has", () => {
    const roll = rollWheels(374600, 375009, 6);
    for (let i = 0; i <= 100; i++) for (const p of roll(i / 100)) expect(p >= 0 && p < 10).toBe(true);
  });
  it("does not run backwards", () => {
    expect(rollWheels(50, 40, 3)(0)).toEqual(wheelPositions(40, 3));
  });
});
