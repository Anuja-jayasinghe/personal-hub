import type { LoaderWalk } from "./loader-walk";

/** [seconds after the event, the declarations then]. */
type Stop = readonly [number, string];

/**
 * One CSS animation for something the light sets off again and again. Each event plays `stops` from its
 * time until the next event cuts it off; `rest` is how it looks otherwise.
 */
export function frameRule(name: string, duration: number, events: readonly number[], stops: readonly Stop[], rest: string): string {
  const at = (t: number) => `${((t / duration) * 100).toFixed(3)}%`;
  const out = [`0%{${rest}}`];
  events.forEach((start, i) => {
    const next = events[i + 1] ?? duration;
    // Holds the look just before the event, so nothing creeps towards it.
    let last = rest;
    if (i > 0) {
      for (const [offset, look] of stops) if (events[i - 1] + offset < start - 0.002) last = look;
    }
    if (start > 0.002) out.push(`${at(start - 0.001)}{${last}}`);
    for (const [offset, look] of stops) if (start + offset < next - 0.002) out.push(`${at(start + offset)}{${look}}`);
  });
  out.push(`100%{${rest}}`);
  return `@keyframes ${name}{${out.join("")}}`;
}

/** A joint flares white and swells as the light reaches it, then fades (the board's .14 a second). */
const FLARE: Stop[] = [
  [0, "opacity:1;transform:scale(1.26)"],
  [0.35, "opacity:.5;transform:scale(1.13)"],
  [0.75, "opacity:.23;transform:scale(1.06)"],
  [1.6, "opacity:0;transform:scale(1)"],
];
/** A ring runs out from the joint in 0.7 s: radius 23 to 69, thinning away. */
const RING: Stop[] = [
  [0, "opacity:.5;transform:scale(1)"],
  [0.12, "opacity:.34;transform:scale(2.06)"],
  [0.35, "opacity:.125;transform:scale(2.88)"],
  [0.7, "opacity:0;transform:scale(3)"],
];

/** The line stays warm behind the light and cools (heat .30 a second, shown as .62 × heat²). */
function warm(length: number): Stop[] {
  return [
    [0, "opacity:.62"],
    [length, "opacity:.62"],
    [length + 0.25, "opacity:.34"],
    [length + 0.5, "opacity:.19"],
    [length + 1, "opacity:.06"],
    [length + 1.6, "opacity:0"],
  ];
}

const HEADER = "/* Written from loader-frames.ts. After changing the walk or its looks: pnpm vitest run loader-walk -u */";

/**
 * Every animation the loader needs that depends on the walk, as one stylesheet. It is kept as
 * loader-frames.css, so it is fetched once and cached instead of being sent in every page; a test
 * holds the file to this.
 */
export function loaderFrames({ duration, length, track, joints, lines }: LoaderWalk): string {
  const walk = track.map(([t, d]) => `${((t / duration) * 100).toFixed(3)}%{stroke-dashoffset:calc(var(--from) - ${Math.min(d, length).toFixed(1)}px)}`);
  const rules = [`@keyframes hub-loader-walk{${walk.join("")}}`];
  for (const joint of new Set(joints.map(([, j]) => j))) {
    const times = joints.filter(([, j]) => j === joint).map(([t]) => t);
    rules.push(frameRule(`hub-flare-${joint}`, duration, times, FLARE, "opacity:0;transform:scale(1)"));
    rules.push(frameRule(`hub-ring-${joint}`, duration, times, RING, "opacity:0;transform:scale(1)"));
  }
  for (const line of new Set(lines.map(([, , i]) => i))) {
    const visits = lines.filter(([, , i]) => i === line);
    // All visits of a line take about as long (the same length at much the same pace).
    const length = visits.reduce((sum, [from, to]) => sum + to - from, 0) / visits.length;
    rules.push(frameRule(`hub-warm-${line}`, duration, visits.map(([from]) => from), warm(length), "opacity:0"));
  }
  return `${HEADER}\n${rules.join("\n")}\n`;
}
