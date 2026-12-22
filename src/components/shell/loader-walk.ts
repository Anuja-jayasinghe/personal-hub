import { LIGHT_EDGES, LIGHT_POINTS } from "@/components/brand/logo-light";

/**
 * A long closed walk along the lines of the mark, for the loader's light. The loader runs before any
 * script does (it is what shows while the page is on its way), so its light follows a path drawn on the
 * server and moved by CSS. The walk is fixed: it takes the least used line each time, never straight back.
 */
export function loaderWalk(steps = 90): { path: string; length: number } {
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
  let length = 0;
  for (let i = 1; i < walk.length; i++) {
    const [a, b] = [LIGHT_POINTS[walk[i - 1]], LIGHT_POINTS[walk[i]]];
    length += Math.hypot(a[0] - b[0], a[1] - b[1]);
  }
  return { path: `M${walk.map((p) => LIGHT_POINTS[p].join(" ")).join("L")}`, length: Math.round(length) };
}
