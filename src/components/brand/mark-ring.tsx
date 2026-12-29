"use client";

import { useEffect, useRef } from "react";
import { frames, reducedMotion } from "./frames";
import { drawFuse, drawOrbit } from "./mark-draw";

/** The unlit mark in its ring: the light circling outside it, or burning down it (C347, C364). */
export function MarkRing({ kind }: { kind: "orbit" | "fuse" }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const draw = kind === "orbit" ? drawOrbit : drawFuse;
    if (reducedMotion()) {
      draw(el, 0, true);
      return;
    }
    return frames((_, t) => draw(el, t, false));
  }, [kind]);
  return <canvas ref={canvas} width={480} height={480} aria-hidden className="mb-1.5 size-60" />;
}
