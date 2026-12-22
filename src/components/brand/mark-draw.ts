import { LIGHT_EDGES, LIGHT_JOINTS, LIGHT_POINTS } from "./logo-light";

/**
 * The hub mark drawn as lines and nodes, with the light that walks them: the family of pictures on the
 * sign-in, refusal, dead-invite and lost-connection boards (C343, C347, C339, C364), ported from the canvas.
 * Points are on the mark's own grid (see hub-mark-path.ts).
 */
const P = LIGHT_POINTS;
/** The outline and spine lines are thick, the lines across the mark thin. */
const WIDTHS = LIGHT_EDGES.map((_, i) => (i < 37 ? 18 : 10));
/** The line that breaks when the connection is lost. */
const BROKEN = 2;

type Rgb = readonly [number, number, number];
const BLUE: Rgb = [67, 136, 245];
const DIM: Rgb = [30, 47, 90];
const WHITE: Rgb = [232, 241, 255];

const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixRgb = (a: Rgb, b: Rgb, k: number): Rgb => [mix(a[0], b[0], clamp(k)), mix(a[1], b[1], clamp(k)), mix(a[2], b[2], clamp(k))];
const rgb = (a: Rgb, b: Rgb, k: number) => `rgb(${mixRgb(a, b, k).map(Math.round).join(",")})`;

type Point = readonly [number, number];

function line(c: CanvasRenderingContext2D, a: Point, b: Point, width: number, style: string) {
  c.strokeStyle = style;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(a[0], a[1]);
  c.lineTo(b[0], b[1]);
  c.stroke();
}

function dot(c: CanvasRenderingContext2D, p: Point, r: number, style: string) {
  c.fillStyle = style;
  c.beginPath();
  c.arc(p[0], p[1], r, 0, 7);
  c.fill();
}

function glowAt(c: CanvasRenderingContext2D, p: Point, r: number, alpha: number) {
  if (alpha < 0.01) return;
  const g = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
  g.addColorStop(0, "rgba(130,178,255,1)");
  g.addColorStop(0.35, "rgba(67,136,245,.33)");
  g.addColorStop(1, "rgba(67,136,245,0)");
  c.globalAlpha = alpha;
  c.fillStyle = g;
  c.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r);
  c.globalAlpha = 1;
}

/** Sizes the canvas for a sharp picture and returns its CSS width. */
function prepare(canvas: HTMLCanvasElement, c: CanvasRenderingContext2D) {
  const width = canvas.width / 2;
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.clearRect(0, 0, width, width);
  return width;
}

export type MarkState = {
  /** How far the broken ends have come together (1: whole). */
  k: number;
  /** How hard the broken ends try. */
  glow: number;
  /** Blue fill of the whole mark. */
  fill: number;
  /** How much of the mark is woken by typing. */
  lit: number;
  /** Stops the walking light while the ends try to join. */
  busy: number;
  spark: number;
};

/** The walking mark. `height` is the mark's height in CSS pixels. */
export function createMark(canvas: HTMLCanvasElement, height: number) {
  const c = canvas.getContext("2d");
  const lengths = LIGHT_EDGES.map(([a, b]) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]));
  const next: [number, number][][] = P.map(() => []);
  LIGHT_EDGES.forEach(([a, b], i) => {
    next[a].push([b, i]);
    next[b].push([a, i]);
  });
  const joint = new Set(LIGHT_JOINTS);
  const flare = P.map(() => 0);
  const heat = LIGHT_EDGES.map(() => 0);
  const seen = LIGHT_EDGES.map(() => -9);
  const trail: Point[] = [P[0]];
  const state: MarkState = { k: 1, glow: 0, fill: 0, lit: 0, busy: 0, spark: 0 };
  let at = 0;
  let [to, edge] = next[0][0];
  let came = 0;
  let pace = 1;
  let t = 0;

  const a0 = P[LIGHT_EDGES[BROKEN][0]];
  const b0 = P[LIGHT_EDGES[BROKEN][1]];
  const ux = (b0[0] - a0[0]) / lengths[BROKEN];
  const uy = (b0[1] - a0[1]) / lengths[BROKEN];
  /** Where each half of the broken line ends. */
  function end(side: 0 | 1): Point {
    const r = mix(0.34, 0.5, state.k);
    const f = side ? 1 - r : r;
    const bend = (1 - state.k) * (side ? -20 : 20) + (1 - state.k) * Math.sin(t * 1.3 + side * 2) * 4;
    return [a0[0] + ux * lengths[BROKEN] * f - uy * bend, a0[1] + uy * lengths[BROKEN] * f + ux * bend];
  }

  function walk(distance: number) {
    let d = distance;
    while (d > 0) {
      const length = lengths[edge];
      const stop = edge === BROKEN && state.k < 0.99 && came < length * 0.5 ? Math.max(came, length * 0.34) : length;
      const left = stop - came;
      heat[edge] = 1;
      seen[edge] = t;
      if (d < left) {
        came += d;
        break;
      }
      d -= Math.max(0, left);
      // Nowhere to go at the break: turn back.
      if (stop < length) {
        state.spark = 1;
        pace = 0.3;
        trail.push(end(at === LIGHT_EDGES[BROKEN][0] ? 0 : 1));
        [at, to] = [to, at];
        came = length - stop;
        continue;
      }
      came = 0;
      trail.push(P[to]);
      if (joint.has(to)) {
        flare[to] = 1;
        pace = 0.5;
      }
      const options = next[to].filter(([p]) => p !== at);
      const weights = options.map(([, i]) => Math.min(9, t - seen[i]) ** 2 * (i === BROKEN ? 3 : 1) + 0.05);
      let r = Math.random() * weights.reduce((a, b) => a + b, 0);
      let k = 0;
      while (k < options.length - 1 && (r -= weights[k]) > 0) k++;
      at = to;
      [to, edge] = options[k];
    }
    if (trail.length > 60) trail.splice(0, trail.length - 60);
  }

  /** The point `k` of the way along the current edge. */
  function along(k: number): Point {
    if (edge === BROKEN && state.k < 0.99) {
      const from = k < 0.5;
      const e = end(from ? 0 : 1);
      const q = from ? a0 : b0;
      const z = clamp((from ? k : 1 - k) / mix(0.34, 0.5, state.k));
      return [mix(q[0], e[0], z), mix(q[1], e[1], z)];
    }
    const [a, b] = LIGHT_EDGES[edge].map((i) => P[i]);
    return [mix(a[0], b[0], k), mix(a[1], b[1], k)];
  }

  function draw(dt: number, still: boolean) {
    if (!c) return;
    t += dt;
    const width = prepare(canvas, c);
    c.translate(width / 2, width / 2);
    c.scale(height / 604, height / 604);
    c.translate(-244, -310);
    c.lineCap = "round";
    c.lineJoin = "round";
    state.spark *= Math.pow(0.05, dt);
    const fill = state.fill;
    LIGHT_EDGES.forEach(([a, b], i) => {
      heat[i] *= Math.pow(0.3, dt);
      if (i === BROKEN && state.k < 0.99) {
        const style = rgb(DIM, WHITE, Math.max(0.3 * heat[i], state.glow * 0.8));
        line(c, a0, end(0), WIDTHS[i], style);
        line(c, b0, end(1), WIDTHS[i], style);
      } else {
        line(c, P[a], P[b], WIDTHS[i], rgb(DIM, BLUE, Math.max(0.62 * heat[i] * heat[i], fill, 0.9 * clamp(state.lit * 7 - (i / LIGHT_EDGES.length) * 6))));
      }
    });
    for (const j of LIGHT_JOINTS) {
      flare[j] *= Math.pow(0.14, dt);
      const base = mixRgb(DIM, BLUE, Math.max(fill, 0.6 * Math.sqrt(flare[j])));
      dot(c, P[j], 23 + 6 * flare[j], rgb(base, WHITE, flare[j] * (1 - fill)));
    }
    if (still) return;
    pace += (1 - pace) * (1 - Math.pow(0.004, dt));
    if (fill < 0.02) walk(dt * 560 * pace * (1 - state.busy));
    const head = along(LIGHT_EDGES[edge][0] === at ? came / lengths[edge] : 1 - came / lengths[edge]);
    const out = (1 - fill) * (1 - state.busy);
    const path = [...trail, head];
    let drawn = 0;
    const tail = 480;
    for (let i = path.length - 1; i > 0 && drawn < tail; i--) {
      const [u, v] = [path[i], path[i - 1]];
      const length = Math.hypot(u[0] - v[0], u[1] - v[1]);
      const steps = Math.max(1, Math.ceil(length / 10));
      for (let a = 0; a < steps && drawn < tail; a++) {
        const k = 1 - drawn / tail;
        c.globalAlpha = out * k * k;
        line(c, [mix(u[0], v[0], a / steps), mix(u[1], v[1], a / steps)], [mix(u[0], v[0], (a + 1) / steps), mix(u[1], v[1], (a + 1) / steps)], mix(11, 19, k), rgb(BLUE, WHITE, k * k * k));
        drawn += length / steps;
      }
    }
    glowAt(c, head, 140, 0.4 * out);
    c.globalAlpha = out;
    dot(c, head, 13, "#fff");
    if (state.k < 0.99) for (const side of [0, 1] as const) glowAt(c, end(side), 60 + 80 * state.glow, 0.5 * state.glow);
    if (state.spark > 0.02) {
      const [e0, e1] = [end(0), end(1)];
      const mid: Point = [(e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2];
      glowAt(c, mid, 150, 0.5 * state.spark);
      c.globalAlpha = state.spark;
      for (let z = 0; z < 5; z++) {
        const angle = z * 1.26 + 0.4;
        const d0 = 16 + 40 * (1 - state.spark);
        const d1 = d0 + 20 * state.spark;
        line(c, [mid[0] + Math.cos(angle) * d0, mid[1] + Math.sin(angle) * d0], [mid[0] + Math.cos(angle) * d1, mid[1] + Math.sin(angle) * d1], 5, "#CFE0FF");
      }
    }
    c.globalAlpha = 1;
  }

  return { state, draw };
}

/** An unlit mark inside a ring (not on the list, and the dead invite). */
function unlit(c: CanvasRenderingContext2D, centre: number) {
  c.save();
  c.translate(centre, centre);
  c.scale(120 / 604, 120 / 604);
  c.translate(-244, -310);
  c.lineCap = "round";
  LIGHT_EDGES.forEach(([a, b], i) => line(c, P[a], P[b], WIDTHS[i], "#26345C"));
  for (const j of LIGHT_JOINTS) dot(c, P[j], 23, "#2C3D6C");
  c.restore();
}

const RING = 98;
/** As far as the light's glow reaches: the canvas leaves 22 outside the ring. */
const GLOW = 22;

function faintRing(c: CanvasRenderingContext2D, x: number) {
  c.strokeStyle = "rgba(120,150,210,.16)";
  c.lineWidth = 1;
  c.beginPath();
  c.arc(x, x, RING, 0, 7);
  c.stroke();
}

function spark(c: CanvasRenderingContext2D, x: number, y: number, alpha: number, radius: number, size: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, `rgba(130,178,255,${(0.6 * alpha).toFixed(3)})`);
  g.addColorStop(1, "rgba(67,136,245,0)");
  c.fillStyle = g;
  c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  c.globalAlpha = alpha;
  dot(c, [x, y], size, "#fff");
  c.globalAlpha = 1;
}

/** Not on the list: the light circles outside the unlit mark and never gets in. */
export function drawOrbit(canvas: HTMLCanvasElement, t: number, still: boolean) {
  const c = canvas.getContext("2d");
  if (!c) return;
  const x = prepare(canvas, c) / 2;
  unlit(c, x);
  faintRing(c, x);
  const a = (still ? 0.6 : t * 0.55) - 1.2;
  for (let i = 0; i < 40; i++) {
    const k = 1 - i / 40;
    c.strokeStyle = `rgba(160,195,255,${(k * k).toFixed(3)})`;
    c.lineWidth = 2.2 * k + 0.6;
    c.beginPath();
    c.arc(x, x, RING, a - (i + 1) * 0.028, a - i * 0.028 + 0.01);
    c.stroke();
  }
  spark(c, x + Math.cos(a) * RING, x + Math.sin(a) * RING, 1, GLOW, 2.6);
}

/**
 * The dead invite: the light burns down the ring like a fuse, leaves an ember, and the ring slowly comes
 * back. A 12 second loop: 0 to 1.6 whole, 1.6 to 8.6 burning, 8.6 to 10 ember, 10.2 to 12 returning.
 */
export function drawFuse(canvas: HTMLCanvasElement, t: number, still: boolean) {
  const c = canvas.getContext("2d");
  if (!c) return;
  const x = prepare(canvas, c) / 2;
  const full = Math.PI * 2;
  const top = -Math.PI / 2;
  const smooth = (v: number) => clamp(v) * clamp(v) * (3 - 2 * clamp(v));
  const p = still ? 5.6 : (t + 1.2) % 12;
  const burn = clamp((p - 1.6) / 7);
  const left = 1 - burn * burn * (1.6 - 0.6 * burn);
  const dying = clamp((p - 8.6) / 1.4);
  const back = smooth((p - 10.2) / 1.8);
  unlit(c, x);
  faintRing(c, x);
  c.lineCap = "round";
  c.lineWidth = 2.2;
  if (back > 0 || left > 0.001) {
    c.strokeStyle = `rgba(140,178,245,${(back > 0 ? 0.75 * back : 0.75).toFixed(3)})`;
    c.beginPath();
    if (back > 0) c.arc(x, x, RING, 0, 7);
    else c.arc(x, x, RING, top - left * full, top);
    c.stroke();
  }
  const lit = back > 0 ? 0 : p < 1.6 ? smooth((p - 0.7) / 0.9) : 1 - smooth(dying);
  if (lit <= 0.01) return;
  const a = top - left * full;
  // The warm trace where it has just burnt.
  for (let i = 0; i < 16; i++) {
    const b = a - 0.02 - i * 0.03;
    if (burn <= 0 || b < top - full) break;
    c.strokeStyle = `rgba(160,195,255,${(0.35 * lit * (1 - i / 16) ** 2).toFixed(3)})`;
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(x, x, RING, b - 0.032, b);
    c.stroke();
  }
  spark(c, x + Math.cos(a) * RING, x + Math.sin(a) * RING, lit, GLOW * (0.55 + 0.45 * lit), 2.8);
}
