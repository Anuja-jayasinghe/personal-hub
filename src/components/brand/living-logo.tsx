"use client";

import { useEffect, useRef } from "react";
import { Logo } from "@/components/brand/logo";
import { rem } from "@/lib/rem";
import { startLogoLight, type LogoLight } from "@/components/brand/logo-light";

/**
 * The mark in the menu, with a light that walks along its lines (C344). The mark itself is unchanged (C90):
 * the light is drawn on a canvas over it. It runs only at Home (C345); on a computer it also wakes while the
 * pointer is over it. A hidden tab gets no frames, and reduced motion leaves the mark still.
 */
export function LivingLogo({ size, atHome }: { size: number; atHome: boolean }) {
  const home = useRef(atHome);
  const canvas = useRef<HTMLCanvasElement>(null);
  const light = useRef<LogoLight>(null);

  useEffect(() => {
    home.current = atHome;
    light.current?.wake();
  }, [atHome]);

  useEffect(() => {
    const el = canvas.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const started = startLogoLight(el, size, () => home.current);
    light.current = started;
    return () => {
      light.current = null;
      started.stop();
    };
  }, [size]);

  const side = Math.ceil(size * 1.8);
  return (
    <span data-hub-home className="relative flex items-center justify-center">
      <Logo size={size} decorative />
      <canvas
        ref={canvas}
        aria-hidden
        width={side * 3}
        height={side * 3}
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{ width: rem(side), height: rem(side) }}
      />
    </span>
  );
}
