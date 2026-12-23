import { describe, expect, it } from "vitest";
import { HOLD_SECONDS, holdStep } from "./hold";

describe("holdStep (C326)", () => {
  it("fills over the hold time and stops at full", () => {
    expect(holdStep(0, true, HOLD_SECONDS.undoable / 2, HOLD_SECONDS.undoable)).toBeCloseTo(0.5);
    expect(holdStep(0.9, true, 1, HOLD_SECONDS.undoable)).toBe(1);
  });

  it("drains when let go, never below empty", () => {
    expect(holdStep(0.5, false, 0.1, 2.2)).toBeCloseTo(0.25);
    expect(holdStep(0.1, false, 1, 2.2)).toBe(0);
  });
});
