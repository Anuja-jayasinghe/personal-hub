/** Runs `step` every frame with the seconds since the last one; returns the stop. */
export function frames(step: (dt: number, t: number) => void) {
  let raf = 0;
  let prev = performance.now();
  let t = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(0.05, (now - prev) / 1000));
    prev = now;
    t += dt;
    step(dt, t);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
