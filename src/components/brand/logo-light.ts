/**
 * The light that walks along the lines of the mark (C344, C345), ported from the approved canvas board.
 * Points and edges are on the mark's own grid (`viewBox="8 8 472 604"`, see hub-mark-path.ts).
 */
export const LIGHT_POINTS: readonly (readonly [number, number])[] = [[230, 38], [455, 38], [455, 160], [443, 463], [228, 162], [313, 162], [307, 298], [307, 430], [273, 461], [38, 327], [170, 327], [170, 415], [180, 430], [222, 460], [436.6, 478.3], [427.0, 500.0], [415.0, 520.0], [400.9, 535.8], [384.3, 550.0], [365.0, 562.0], [342.4, 572.0], [317.1, 580.0], [290.0, 585.0], [260.0, 586.8], [228.3, 585.7], [199.0, 582.0], [173.9, 575.8], [151.1, 567.0], [130.0, 555.0], [109.8, 539.3], [91.2, 520.5], [75.0, 500.0], [61.3, 479.0], [50.0, 456.3], [42.0, 430.0], [38.4, 394.3], [38.0, 354.9]];
export const LIGHT_EDGES: readonly (readonly [number, number])[] = [[0, 1], [1, 2], [2, 3], [0, 4], [4, 5], [5, 6], [6, 7], [7, 8], [9, 10], [10, 11], [11, 12], [12, 13], [13, 8], [3, 14], [14, 15], [15, 16], [16, 17], [17, 18], [18, 19], [19, 20], [20, 21], [21, 22], [22, 23], [23, 24], [24, 25], [25, 26], [26, 27], [27, 28], [28, 29], [29, 30], [30, 31], [31, 32], [32, 33], [33, 34], [34, 35], [35, 36], [36, 9], [0, 2], [5, 2], [2, 6], [6, 3], [8, 3], [8, 25], [12, 25], [9, 12]];
/** The points where lines meet: the light slows there and the node flares. */
export const LIGHT_JOINTS: readonly number[] = [0, 2, 5, 6, 3, 8, 12, 9, 25];

const HEAD = "235,243,255";
/** How far back the light trails, in the mark's units. */
const TAIL = 420;

export type LogoLight = {
  /** Starts the frames again after they stopped because nothing asked for light. */
  wake: () => void;
  stop: () => void;
};

/**
 * Draws on `canvas` (a square 1.8 times the mark's height, at 3x). `awake` says whether the light should run
 * now; the pointer over the mark's link wakes it too. Once faded out it asks for no more frames until woken.
 */
export function startLogoLight(canvas: HTMLCanvasElement, size: number, awake: () => boolean): LogoLight {
  const c = canvas.getContext("2d");
  if (!c) return { wake: () => {}, stop: () => {} };
  const side = Math.ceil(size * 1.8);
  const scale = size / 604;
  const P = LIGHT_POINTS;
  const lengths = LIGHT_EDGES.map(([a, b]) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]));
  const next: [number, number][][] = P.map(() => []);
  LIGHT_EDGES.forEach(([a, b], i) => {
    next[a].push([b, i]);
    next[b].push([a, i]);
  });
  const joint = new Set(LIGHT_JOINTS);
  const flare = new Array<number>(P.length).fill(0);
  const seen = LIGHT_EDGES.map(() => -9);
  const trail: (readonly [number, number])[] = [P[0]];
  let at = 0;
  let [to, edge] = next[0][0];
  let came = 0;
  let pace = 1;
  let time = 0;
  let glow = 0;
  let over = false;
  let raf = 0;
  let prev = performance.now();

  const host = canvas.closest("a");
  const wake = () => {
    if (raf) return;
    prev = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const enter = () => {
    over = true;
    wake();
  };
  const leave = () => (over = false);
  host?.addEventListener("pointerenter", enter);
  host?.addEventListener("pointerleave", leave);

  // Walks `distance` along the lines, preferring the ones not lit for longest.
  function walk(distance: number) {
    let d = distance;
    while (d > 0) {
      const left = lengths[edge] - came;
      seen[edge] = time;
      if (d < left) {
        came += d;
        break;
      }
      d -= left;
      came = 0;
      trail.push(P[to]);
      if (joint.has(to)) {
        flare[to] = 1;
        pace = 0.5;
      }
      const options = next[to].filter(([p]) => p !== at);
      const weights = options.map(([, i]) => Math.min(14, time - seen[i]) ** 2 + 0.05);
      let r = Math.random() * weights.reduce((a, b) => a + b, 0);
      let k = 0;
      while (k < options.length - 1 && (r -= weights[k]) > 0) k++;
      at = to;
      [to, edge] = options[k];
    }
    if (trail.length > 40) trail.splice(0, trail.length - 40);
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    // The rail and the phone bar are both mounted: the hidden one draws nothing.
    if (canvas.offsetParent === null) {
      if (!awake() && !over) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      return;
    }
    if (now - prev < 30) return;
    const dt = Math.min(0.08, (now - prev) / 1000);
    prev = now;
    const want = awake() || over ? 1 : 0;
    glow += (want - glow) * (1 - Math.pow(want ? 0.02 : 0.1, dt));
    c!.setTransform(3, 0, 0, 3, 0, 0);
    c!.clearRect(0, 0, side, side);
    if (glow < 0.01) {
      if (!want) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      return;
    }
    time += dt;
    pace += (1 - pace) * (1 - Math.pow(0.02, dt));
    walk(dt * 330 * pace);
    c!.translate(side / 2, side / 2);
    c!.scale(scale, scale);
    c!.translate(-244, -310);
    c!.lineCap = "round";

    const f = came / lengths[edge];
    const head: [number, number] = [P[at][0] + (P[to][0] - P[at][0]) * f, P[at][1] + (P[to][1] - P[at][1]) * f];
    const path = [...trail, head];
    let drawn = 0;
    for (let i = path.length - 1; i > 0 && drawn < TAIL; i--) {
      const [u, v] = [path[i], path[i - 1]];
      const length = Math.hypot(u[0] - v[0], u[1] - v[1]);
      const steps = Math.max(1, Math.ceil(length / 24));
      for (let j = 0; j < steps && drawn < TAIL; j++) {
        const k = 1 - drawn / TAIL;
        c!.strokeStyle = `rgba(${HEAD},${(glow * k * k * 0.95).toFixed(3)})`;
        c!.lineWidth = 24;
        c!.beginPath();
        c!.moveTo(u[0] + ((v[0] - u[0]) * j) / steps, u[1] + ((v[1] - u[1]) * j) / steps);
        c!.lineTo(u[0] + ((v[0] - u[0]) * (j + 1)) / steps, u[1] + ((v[1] - u[1]) * (j + 1)) / steps);
        c!.stroke();
        drawn += length / steps;
      }
    }
    for (const j of LIGHT_JOINTS) {
      flare[j] *= Math.pow(0.25, dt);
      if (flare[j] > 0.03) {
        c!.fillStyle = `rgba(${HEAD},${(glow * flare[j] * 0.9).toFixed(3)})`;
        c!.beginPath();
        c!.arc(P[j][0], P[j][1], 30, 0, Math.PI * 2);
        c!.fill();
      }
    }
    const halo = c!.createRadialGradient(head[0], head[1], 0, head[0], head[1], 170);
    halo.addColorStop(0, `rgba(150,190,255,${0.55 * glow})`);
    halo.addColorStop(1, "rgba(67,136,245,0)");
    c!.fillStyle = halo;
    c!.fillRect(head[0] - 170, head[1] - 170, 340, 340);
    c!.fillStyle = `rgba(255,255,255,${glow})`;
    c!.beginPath();
    c!.arc(head[0], head[1], 24, 0, Math.PI * 2);
    c!.fill();
  }

  wake();
  return {
    wake,
    stop: () => {
      cancelAnimationFrame(raf);
      host?.removeEventListener("pointerenter", enter);
      host?.removeEventListener("pointerleave", leave);
    },
  };
}
