"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/** Which meter this device opened on last, so that the loading screen stands on the same one. */
const OPENED_ON = "hub-meter-opened-on";
const placeOf = (pair: HTMLElement, meter: Element) => meter.getBoundingClientRect().left - pair.children[0].getBoundingClientRect().left;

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
    el.scrollTo({ left: placeOf(el, live), behavior: changed && !calm ? "smooth" : "instant" });
    try {
      window.localStorage.setItem(OPENED_ON, String(liveIndex));
    } catch {}
  }, [liveIndex]);

  return (
    <section ref={pair} aria-label="The meters" data-no-gesture className={`flex snap-x snap-mandatory gap-3 overflow-x-auto [scrollbar-width:none] md:grid md:overflow-visible ${className}`}>
      {children}
    </section>
  );
}

/** The same pair on a loading screen: on a phone it stands on the meter the page opened on last time. */
export function MeterPairShape({ className, children }: { className: string; children: ReactNode }) {
  const pair = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = pair.current;
    let last = 0;
    try {
      last = Number(window.localStorage.getItem(OPENED_ON));
    } catch {}
    const meter = el?.children[last];
    if (el && meter) el.scrollTo({ left: placeOf(el, meter), behavior: "instant" });
  }, []);
  return (
    <div ref={pair} className={`flex gap-3 overflow-hidden md:grid md:overflow-visible ${className}`}>
      {children}
    </div>
  );
}
