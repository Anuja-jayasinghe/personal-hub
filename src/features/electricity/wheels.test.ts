import { describe, expect, it } from "vitest";
import { meterStage, wheelPositions } from "./wheels";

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
