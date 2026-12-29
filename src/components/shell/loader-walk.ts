import { LIGHT_EDGES, LIGHT_JOINTS, LIGHT_POINTS } from "@/components/brand/logo-light";

/** The light's speed on the mark's grid, units a second (board Ld3-light). */
const SPEED = 690;

export type LoaderWalk = {
  path: string;
  length: number;
  /** Seconds one round takes. */
  duration: number;
  /** How far the light has come at each moment: [seconds, distance]. It slows at every joint. */
  track: [number, number][];
  /** When the light reaches each joint: [seconds, joint]. */
  joints: [number, number][];
  /** When the light is on each line: [from, to, index in LIGHT_EDGES]. */
  lines: [number, number, number][];
};

/**
 * A long closed walk along the lines of the mark, for the loader's light. The loader runs before any
 * script does (it is what shows while the page is on its way), so its light follows a path drawn on the
 * server and moved by CSS. The walk is fixed: it takes the least used line each time, never straight back.
 * Its timing is worked out here too: the pauses at joints and the moments the joints flare (C334).
 */
export function loaderWalk(steps = 90): LoaderWalk {
  const next: number[][] = LIGHT_POINTS.map(() => []);
  LIGHT_EDGES.forEach(([a, b]) => {
    next[a].push(b);
    next[b].push(a);
  });
  const used = new Map<string, number>();
  const key = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const walk = [0];
  let previous = -1;
  let at = 0;
  for (let i = 0; i < steps || (at !== 0 && i < steps * 4); i++) {
    const options = next[at].filter((p) => p !== previous);
    // Heading home at the end: the neighbour nearest the start.
    const cost = (p: number) =>
      i < steps ? (used.get(key(at, p)) ?? 0) * 10 + ((p * 7 + i) % 5) : Math.hypot(LIGHT_POINTS[p][0] - LIGHT_POINTS[0][0], LIGHT_POINTS[p][1] - LIGHT_POINTS[0][1]);
    const to = options.reduce((best, p) => (cost(p) < cost(best) ? p : best), options[0]);
    used.set(key(at, to), (used.get(key(at, to)) ?? 0) + 1);
    previous = at;
    at = to;
    walk.push(to);
  }
  return { path: `M${walk.map((p) => LIGHT_POINTS[p].join(" ")).join("L")}`, ...timing(walk) };
}

/**
 * The board's pace, frame by frame: half speed on reaching a joint, then back to full. The round ends on a
 * joint, so it also starts at half speed.
 */
function timing(walk: number[]): Omit<LoaderWalk, "path"> {
  const step = 1 / 120;
  const joint = new Set(LIGHT_JOINTS);
  const track: [number, number][] = [[0, 0]];
  const joints: [number, number][] = [[0, walk[0]]];
  const lines: [number, number, number][] = [];
  let pace = 0.5;
  let t = 0;
  let travelled = 0;
  for (let i = 1; i < walk.length; i++) {
    const [from, to] = [walk[i - 1], walk[i]];
    const [a, b] = [LIGHT_POINTS[from], LIGHT_POINTS[to]];
    const end = travelled + Math.hypot(a[0] - b[0], a[1] - b[1]);
    const entered = t;
    let at = travelled;
    // Samples close together while the pace is still picking up, further apart once it has.
    let sampled = t;
    while (at < end) {
      pace += (1 - pace) * (1 - Math.pow(0.004, step));
      const move = SPEED * pace * step;
      const part = Math.min(1, (end - at) / move);
      at += move * part;
      t += step * part;
      if (at < end && pace < 0.95 && t - sampled >= 0.08) {
        track.push([t, at]);
        sampled = t;
      }
    }
    travelled = end;
    track.push([t, travelled]);
    lines.push([entered, t, LIGHT_EDGES.findIndex(([p, q]) => (p === from && q === to) || (p === to && q === from))]);
    if (joint.has(to)) {
      pace = 0.5;
      if (i < walk.length - 1) joints.push([t, to]);
    }
  }
  return { length: travelled, duration: t, track, joints, lines };
}
