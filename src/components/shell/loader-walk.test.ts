import { describe, expect, it } from "vitest";
import { LIGHT_EDGES, LIGHT_POINTS } from "@/components/brand/logo-light";
import { loaderWalk } from "./loader-walk";

describe("loaderWalk", () => {
  const { path, length } = loaderWalk();
  const points = path.slice(1).split("L");

  it("ends where it starts, so the loop never jumps", () => {
    expect(points.at(-1)).toBe(points[0]);
    expect(length).toBeGreaterThan(5000);
  });

  it("only goes along lines of the mark", () => {
    const lines = new Set(LIGHT_EDGES.flatMap(([a, b]) => [`${LIGHT_POINTS[a].join(" ")}|${LIGHT_POINTS[b].join(" ")}`, `${LIGHT_POINTS[b].join(" ")}|${LIGHT_POINTS[a].join(" ")}`]));
    points.slice(1).forEach((point, i) => expect(lines.has(`${points[i]}|${point}`)).toBe(true));
  });
});
