"use client";

import { useEffect, useRef } from "react";

/**
 * The supply cable of a meter on the computer's Home (C470): it hangs from the top of the page with the slack and the
 * kinks it was folded into, one shape per meter. Its points run down to the meter's lamp at 0,0. Its size comes from
 * the page (home.css), and it starts far above the page, so nothing over the meters can leave it hanging in the air.
 */
const SHAPES: [number, number][][] = [
  [[-128, -420], [-128, -150], [-118, -118], [-124, -98], [-112, -80], [-86, -76], [-66, -60], [-50, -30], [-34, -27], [-22, -46], [-16, -66], [-6, -62], [-1, -38], [0, -16]],
  [[118, -420], [118, -150], [124, -124], [112, -106], [98, -98], [94, -78], [100, -56], [84, -38], [60, -44], [44, -62], [28, -64], [14, -48], [3, -36], [0, -16]],
];

const one = (n: number) => Math.round(n * 10) / 10;

/** The cable as one smooth line at the time `t`; both ends hold still, the slack between them sways. */
function lineAt(points: [number, number][], t: number, sway: number): string {
  const last = points.length - 1;
  const p = points.map(([x, y], i) => {
    const free = i < 2 || i > last - 2 ? 0 : Math.sin(((i - 1) / (last - 2)) * Math.PI) * sway;
    return [x + Math.sin(t * 0.9 + i * 0.55) * 2.1 * free, y + Math.cos(t * 0.7 + i * 0.8) * 1.1 * free];
  });
  let d = `M${one(p[0][0])} ${one(p[0][1])}`;
  for (let i = 0; i < last; i++) {
    const [a, b, c, e] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(last, i + 2)]];
    // The first stretch only comes from above the page: straight, or its length would swing the first bend.
    const k = i < 2 ? 0 : 1 / 5.6;
    d += `C${one(b[0] + (c[0] - a[0]) * k)} ${one(b[1] + (c[1] - a[1]) * k)} ${one(c[0] - (e[0] - b[0]) / 5.6)} ${one(c[1] - (e[1] - b[1]) / 5.6)} ${one(c[0])} ${one(c[1])}`;
  }
  return d;
}

const mix = (colour: string, share: number, other: string) => `color-mix(in srgb, ${colour} ${share}%, ${other})`;

export function Cable({ place, colour }: { /** Which meter, from the left. */ place: number; /** The meter's colour while the house is on it; none when idle or not known yet. */ colour?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const shape = SHAPES[place % SHAPES.length];
  const live = colour !== undefined;

  useEffect(() => {
    const el = svg.current;
    const wide = window.matchMedia("(min-width: 48rem) and (prefers-reduced-motion: no-preference)");
    if (!el) return;
    const lines = el.querySelectorAll("[data-line]");
    let frame = 0;
    const move = (time: number) => {
      const d = lineAt(shape, time / 1000 + place * 2.3, live ? 1 : 0.55);
      lines.forEach((l) => l.setAttribute("d", d));
      frame = requestAnimationFrame(move);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      if (wide.matches) frame = requestAnimationFrame(move);
    };
    start();
    wide.addEventListener("change", start);
    return () => {
      cancelAnimationFrame(frame);
      wide.removeEventListener("change", start);
    };
  }, [shape, place, live]);

  const line = { "data-line": "", d: lineAt(shape, 0, 0), fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const light = live ? mix(colour, 90, "black") : "#8B9096";
  const dark = live ? mix(colour, 34, "black") : "#33373C";
  return (
    <svg ref={svg} viewBox="-150 -150 300 150" aria-hidden className="home-cable">
      {live ? <path {...line} stroke={colour} strokeWidth={13} opacity={0.09} /> : null}
      <path {...line} stroke="#000" strokeWidth={6.4} />
      <path {...line} stroke={dark} strokeWidth={4.8} className="home-core" />
      <path {...line} stroke={light} strokeWidth={4.2} strokeLinecap="butt" strokeOpacity={0.62} strokeDasharray="4.6 4.6" className="home-core" />
      <path {...line} transform="translate(-1.1 -.8)" stroke="#fff" strokeWidth={0.9} strokeOpacity={0.34} />
      {live ? <path {...line} stroke={mix(colour, 35, "white")} strokeWidth={2.4} strokeDasharray="7 39" className="home-current" /> : null}
      <path d="M-5 -21h10l3.5 19h-17z" fill="#1A1C1F" stroke={live ? mix(colour, 60, "black") : "#5A5E64"} strokeWidth={1.1} />
      <path d="M-5 -16h10M-6 -11h12M-7 -6h14" stroke="#000" strokeWidth={1.4} />
    </svg>
  );
}
