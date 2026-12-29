import { describe, expect, it } from "vitest";
import { glideTime } from "./nav-glass";

describe("glideTime (C402)", () => {
  it("is calm for a single move and quick while switching fast", () => {
    expect(glideTime(Infinity)).toBe(420);
    expect(glideTime(2000)).toBe(420);
    expect(glideTime(500)).toBe(320);
    expect(glideTime(100)).toBe(220);
  });
});
