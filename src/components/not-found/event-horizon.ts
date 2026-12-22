import { HOLE_SHADER, MARK_SHADER } from "./shaders";

/**
 * The 404's one continuous flow (boards E7-flow, C327 to C332), ported from the canvas. Every step is
 * driven from the value on screen, so letting go always reverses smoothly. `lost`: press and hold the
 * black hole. `fall`, `emerge`, `there`: the mark's pieces come together. `home`: it goes to its place in
 * the menu. `quick`: Go home without the reward, a fade.
 */
export type Stage = "lost" | "fall" | "emerge" | "there" | "home" | "quick" | "done";

const LAYOUT = {
  computer: { hole: [0.3, 0], far: 21, mark: [0.3, 0], near: 6.6, sharp: [1, 1.5] },
  phone: { hole: [0, 0.16], far: 34, mark: [0, 0.14], near: 11.6, sharp: [1.5, 2] },
} as const;
const FALL = 0.75;
const EMERGE = 3.4;
const HOME = 1.25;
const QUICK = 0.45;

const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const smooth = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
const expoOut = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export type Parts = {
  canvas: HTMLCanvasElement;
  /** Heading and buttons before the hold. */
  lost: HTMLElement;
  /** The same after it. */
  found: HTMLElement;
  logo: HTMLElement;
  shade: HTMLElement;
  /** "HOLD ON. DON'T LET GO.", lit a letter at a time. */
  letters: HTMLElement[];
  clue: HTMLElement;
};

function show(el: HTMLElement, opacity: number, y = 0, blur = 0) {
  el.style.opacity = opacity.toFixed(3);
  el.style.visibility = opacity < 0.01 ? "hidden" : "visible";
  el.style.transform = y ? `translateY(${y.toFixed(1)}px)` : "none";
  el.style.filter = blur > 0.1 ? `blur(${blur.toFixed(1)}px)` : "none";
}

export function startEventHorizon(parts: Parts, still: boolean, done: () => void) {
  const { canvas } = parts;
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" });

  function program(fragment: string) {
    const g = gl!;
    const p = g.createProgram()!;
    for (const [type, source] of [
      [g.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"],
      [g.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = g.createShader(type)!;
      g.shaderSource(shader, source);
      g.compileShader(shader);
      g.attachShader(p, shader);
    }
    g.bindAttribLocation(p, 0, "a");
    g.linkProgram(p);
    const u: Record<string, WebGLUniformLocation | null> = {};
    const count = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < count; i++) {
      const name = g.getActiveUniform(p, i)!.name;
      u[name] = g.getUniformLocation(p, name);
    }
    return { p, u };
  }

  const hole = gl ? program(HOLE_SHADER) : null;
  const mark = gl ? program(MARK_SHADER) : null;
  if (gl) {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }

  let stage: Stage = "lost";
  let at = 0;
  let feed = 0;
  let down = false;
  const cam = [0.5, 0.13];
  const aim = [0.5, 0.13];
  let pointer: [number, number] | null = null;
  const started = performance.now();
  let prev = started;
  let raf = 0;
  let slow = 0;
  // Picture sharpness for the two shaders, lowered when frames come late.
  const sharp = [0, 0];
  let kind: "computer" | "phone" = "computer";

  function set(next: Stage) {
    stage = next;
    at = 0;
    if (next === "there") parts.found.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
    if (next === "done") done();
  }

  function size(scale: number) {
    const w = Math.round(canvas.clientWidth * scale);
    const h = Math.round(canvas.clientHeight * scale);
    if (canvas.width === w && canvas.height === h) return;
    canvas.width = w;
    canvas.height = h;
    gl?.viewport(0, 0, w, h);
  }

  function draw(now: number) {
    if (stage === "done") return;
    raf = requestAnimationFrame(draw);
    const raw = (now - prev) / 1000;
    const dt = Math.max(0, Math.min(0.05, raw));
    prev = now;
    at += dt;
    const next = canvas.clientWidth < 768 ? "phone" : "computer";
    if (next !== kind || !sharp[0]) {
      kind = next;
      sharp[0] = LAYOUT[kind].sharp[0];
      sharp[1] = LAYOUT[kind].sharp[1];
    }
    const layout = LAYOUT[kind];
    const W = canvas.clientWidth;
    const H = canvas.clientHeight;
    // Where the mark sits in the hub's menu: the rail's top, or the first place of the phone bar.
    const logo = kind === "phone" ? { x: W / 2 - 112, y: H - 45, h: 26 } : { x: 54, y: 55, h: 34 };
    const t = still ? 40 : 40 + (now - started) / 1000;
    const live = still ? 0 : 1;
    if (pointer && !still) {
      aim[0] = 0.5 + pointer[0] * 0.7;
      aim[1] = Math.max(0.02, 0.13 + pointer[1] * 0.3);
    }
    const ease = 1 - Math.pow(0.02, dt);
    cam[0] += (aim[0] - cam[0]) * ease;
    cam[1] += (aim[1] - cam[1]) * ease;

    if (stage === "lost") {
      feed += down ? dt / 2.6 : -feed * (1 - Math.pow(0.12, dt));
      feed = Math.max(0, feed);
      if (feed >= 1) {
        feed = 1;
        down = false;
        set(still ? "emerge" : "fall");
      }
    } else if (stage === "fall" && at >= FALL) set("emerge");
    else if (stage === "emerge" && at >= EMERGE) set("there");
    else if ((stage === "home" && at >= HOME + 0.3) || (stage === "quick" && at >= QUICK)) return set("done");

    const before = stage === "lost" || stage === "quick";
    const f = before ? feed : 1;
    const gone = seg(f, 0.05, 0.55);
    let e = stage === "emerge" ? at : stage === "there" || stage === "home" ? EMERGE : 0;
    const h = stage === "home" ? smooth(seg(at, 0, HOME)) : 0;
    if (still && stage === "emerge") e = EMERGE * 0.8 + at * 0.2;
    const quick = stage === "quick" ? smooth(seg(at, 0, QUICK)) : 0;
    const out = before ? (1 - gone) * (1 - quick) : 0;
    show(parts.lost, out, -8 * gone, 6 * gone);
    const arrived = expoOut(seg(e, 2.55, 3.4));
    show(parts.found, arrived * (1 - (stage === "home" ? seg(at, 0, 0.25) : 0)), 14 * (1 - arrived), 8 * (1 - arrived));
    show(parts.logo, out);
    parts.shade.style.opacity = Math.max(out, arrived * (stage === "home" ? 1 - seg(at, 0, 0.4) : 1)).toFixed(3);
    parts.clue.style.opacity = (before ? (1 - quick) * (1 - seg(f, 0.8, 1)) : 0).toFixed(3);
    const lit = f * 1.35 * parts.letters.length;
    parts.letters.forEach((letter, i) => (letter.style.color = i < lit && f > 0.01 ? "#F0F0F0" : ""));
    if (!gl || !hole || !mark) return;

    canvas.style.mixBlendMode = stage === "home" ? "screen" : "normal";
    canvas.style.opacity = stage === "home" ? (1 - seg(at, HOME + 0.05, HOME + 0.3)).toFixed(3) : (1 - quick).toFixed(3);
    let program_;
    if (before || stage === "fall") {
      size(sharp[0]);
      program_ = hole;
      gl.useProgram(program_.p);
      const u = program_.u;
      let deep = stage === "fall" ? seg(at, 0, FALL) : 0;
      deep *= deep;
      gl.uniform1f(u.uFeed, f);
      gl.uniform2f(u.uPos, layout.hole[0], layout.hole[1]);
      gl.uniform1f(u.uFar, layout.far);
      gl.uniform1f(u.uDeep, deep);
      gl.uniform1f(u.uFade, 1 - seg(deep, 0.35, 0.95));
      gl.uniform2f(u.uCam, cam[0] + live * Math.sin(t * 0.13) * 0.09 * (1 - f), cam[1] + live * Math.sin(t * 0.17 + 1) * 0.025 * (1 - f));
    } else {
      size(sharp[1]);
      program_ = mark;
      gl.useProgram(program_.p);
      const u = program_.u;
      const come = expoOut(seg(e, 0, 2.6));
      const join = smooth(seg(e, 0.5, 2.25));
      const side = smooth(seg(e, 1.9, 3.3));
      let ox = layout.mark[0] * side;
      let oy = layout.mark[1] * side;
      let D = mix(layout.near * 9, layout.near, come);
      let apart = 4.2 * (1 - join);
      const wake = smooth(seg(e, 1.9, 2.7));
      let pulse = Math.exp(-Math.pow((e - 2.2) / 0.28, 2));
      if (still) {
        D = layout.near;
        apart = 0;
        ox = layout.mark[0];
        oy = layout.mark[1];
        pulse = 0;
      }
      let yaw = (1 - join) * -1.1 + live * Math.sin(t * 0.21) * 0.16 * side + (pointer ? pointer[0] * 0.5 * side : 0);
      let pitch = 0.06 + live * Math.sin(t * 0.17 + 1) * 0.03 + (pointer ? pointer[1] * 0.12 * side : 0);
      if (h) {
        const far = (2.58 * 1.7 * H) / logo.h;
        D = 1 / mix(1 / D, 1 / far, h);
        ox = mix(ox, (logo.x - W / 2) / H, h);
        oy = mix(oy, (H / 2 - logo.y) / H, h) + Math.sin(h * Math.PI) * -0.03;
        yaw *= 1 - h;
        pitch *= 1 - h;
      }
      gl.uniform1f(u.uFeed, apart);
      gl.uniform2f(u.uCam, yaw, pitch);
      gl.uniform3f(u.uView, ox, oy, D);
      gl.uniform1f(u.uBg, stage === "home" ? 1 - seg(at, 0, 0.45) : seg(e, 0.1, 1.2));
      gl.uniform1f(u.uWake, wake);
      gl.uniform1f(u.uPulse, pulse);
    }
    gl.uniform2f(program_.u.uRes, canvas.width, canvas.height);
    gl.uniform1f(program_.u.uTime, t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    slow = raw > 0.024 && raw < 0.2 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 14) {
      slow = 0;
      if (program_ === hole) sharp[0] = Math.max(0.5, sharp[0] - 0.2);
      else sharp[1] = Math.max(0.6, sharp[1] - 0.3);
    }
  }
  raf = requestAnimationFrame(draw);

  return {
    hold(on: boolean) {
      down = on && stage === "lost";
    },
    point(x: number, y: number) {
      pointer = [x, y];
    },
    goHome() {
      if (stage === "there" || (stage === "emerge" && at > 2.6)) set("home");
      else if (stage === "lost") set("quick");
    },
    stop() {
      cancelAnimationFrame(raf);
      // The context is not thrown away by hand: React may start this again on the same canvas.
    },
  };
}
