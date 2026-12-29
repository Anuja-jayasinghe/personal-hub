import { describe, expect, it } from "vitest";
import { LIGHT_EDGES, LIGHT_JOINTS, LIGHT_POINTS } from "./logo-light";

describe("the mark's light (C344)", () => {
  it("has edges and joints that point at real points", () => {
    for (const i of [...LIGHT_EDGES.flat(), ...LIGHT_JOINTS]) expect(LIGHT_POINTS[i]).toBeDefined();
  });

  it("never reaches a dead end: every point has at least two lines", () => {
    LIGHT_POINTS.forEach((_, i) => expect(LIGHT_EDGES.filter((e) => e.includes(i)).length).toBeGreaterThanOrEqual(2));
  });
});
