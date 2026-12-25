"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/**
 * The meters in their fixed order: side by side on a computer, swiped on a phone with the next one peeking.
 * A phone opens on the live meter (C190, C427): with the second one live, the first is a swipe to the right
 * away. It does not snap back while the other is being looked at; only a new live meter moves it.
 */
export function MeterPair({ liveIndex, className, children }: { liveIndex: number; className: string; children: ReactNode }) {
  const pair = useRef<HTMLElement>(null);
  const shown = useRef<number | null>(null);

  useLayoutEffect(() => {
    const el = pair.current;
    const live = el?.children[liveIndex];
    if (!el || !live) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const changed = shown.current !== null && shown.current !== liveIndex;
    shown.current = liveIndex;
    const left = live.getBoundingClientRect().left - el.children[0].getBoundingClientRect().left;
    el.scrollTo({ left, behavior: changed && !calm ? "smooth" : "instant" });
  }, [liveIndex]);

  return (
    <section ref={pair} aria-label="The meters" data-no-gesture className={`flex snap-x snap-mandatory gap-3 overflow-x-auto [scrollbar-width:none] md:grid md:overflow-visible ${className}`}>
      {children}
    </section>
  );
}
