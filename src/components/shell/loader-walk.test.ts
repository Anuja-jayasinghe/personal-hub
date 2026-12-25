import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LIGHT_EDGES, LIGHT_POINTS } from "@/components/brand/logo-light";
import { frameRule, loaderFrames } from "./loader-frames";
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

describe("the loader's timing", () => {
  const walk = loaderWalk();

  it("pauses at joints: slower than full speed overall, and never goes back", () => {
    expect(walk.duration).toBeGreaterThan(walk.length / 690);
    walk.track.slice(1).forEach(([t, d], i) => {
      expect(t).toBeGreaterThan(walk.track[i][0]);
      expect(d).toBeGreaterThanOrEqual(walk.track[i][1]);
    });
    expect(walk.track.at(-1)).toEqual([walk.duration, walk.length]);
  });

  it("matches the committed stylesheet", async () => {
    await expect(loaderFrames(walk)).toMatchFileSnapshot("./loader-frames.css");
  });

  it("is the only one to say how the light walks: a second set of the same name would win and stop it", () => {
    const own = [...loaderFrames(walk).matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]);
    const other = readFileSync(new URL("./opening-loader.css", import.meta.url), "utf8");
    for (const name of own) expect(other).not.toMatch(new RegExp(`@keyframes ${name}\\b(?!-)`));
  });

  it("names the joint and line animations it writes", () => {
    const css = loaderFrames(walk);
    for (const [, joint] of walk.joints) expect(css).toContain(`@keyframes hub-ring-${joint}{`);
    for (const [, , line] of walk.lines) expect(css).toContain(`@keyframes hub-warm-${line}{`);
    expect(walk.lines.every(([, , line]) => line >= 0)).toBe(true);
  });

  it("keeps keyframes in order when one event cuts off the last", () => {
    const rule = frameRule("x", 10, [1, 1.5], [[0, "opacity:1"], [2, "opacity:0"]], "opacity:0");
    const stops = [...rule.matchAll(/([\d.]+)%/g)].map((m) => Number(m[1]));
    expect(stops).toEqual([...stops].sort((a, b) => a - b));
    expect(Math.max(...stops)).toBe(100);
  });
});
