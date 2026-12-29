"use client";

import { useLayoutEffect, useRef } from "react";
import { EASE, glideTime } from "@/components/shell/nav-glass";
import { cn } from "@/lib/utils";

type Box = { left: number; width: number };

/** Where a highlight starts, written in shares of its own width, so it stays right on a page that is zoomed (C400). */
export function startAt(from: Box, to: Box) {
  return { translate: `${((from.left - to.left) / to.width) * 100}% 0`, scale: `${from.width / to.width} 1` };
}

/**
 * The highlight of a row of tabs glides to the tab that was picked (C473), with the timing of the menu's glass (C402).
 * Every tab holds its own `GlidePill` and only the picked one shows, so nothing is measured until a pick, and the
 * tabs may differ in width. It leaves from where the highlight is at that moment, so it can be turned round half way.
 * The returned ref goes on the row, which needs `isolate`: the highlights then stay under every tab's words.
 */
export function useGlide<T extends HTMLElement>(at: string) {
  const row = useRef<T>(null);
  const last = useRef({ at, time: -Infinity });

  useLayoutEffect(() => {
    if (last.current.at === at) return;
    const now = performance.now();
    const pill = (key: string) => row.current?.querySelector<HTMLElement>(`[data-glide="${CSS.escape(key)}"]`);
    const old = pill(last.current.at);
    const next = pill(at);
    const duration = glideTime(now - last.current.time);
    last.current = { at, time: now };
    if (!old || !next || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const from = old.getBoundingClientRect();
    const { backgroundColor, boxShadow } = getComputedStyle(old);
    for (const el of [old, next]) el.getAnimations().forEach((a) => a.cancel());
    const to = next.getBoundingClientRect();
    if (!from.width || !to.width) return;
    next.animate([{ ...startAt(from, to), backgroundColor, boxShadow }, {}], { duration, easing: EASE });
  }, [at]);

  return row;
}

/** The highlight inside one tab. The tab needs `relative` and its corners; it must not be a layer of its own. */
export function GlidePill({ id, on, className = "bg-foreground" }: { id: string; on: boolean; className?: string }) {
  return <span aria-hidden data-glide={id} className={cn("pointer-events-none absolute inset-0 -z-10 origin-left rounded-[inherit]", className, !on && "invisible")} />;
}
