"use client";

import { useLayoutEffect, useRef } from "react";

const MS = 420;

// A tile grows into its page (C286): the tile says where it was, the page's stage starts from there.
let tapped: DOMRect | null = null;
/** The growing now under way: when the page takes over from its loading screen, it carries on from there. */
let growing: { from: DOMRect; since: number } | null = null;
export const rememberTile = (el: Element) => {
  tapped = el.getBoundingClientRect();
  growing = null;
};

export function GrowFromTile({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (tapped) growing = { from: tapped, since: performance.now() };
    tapped = null;
    const el = ref.current;
    const gone = growing ? performance.now() - growing.since : MS;
    if (!growing || gone >= MS || !el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const { from } = growing;
    const to = el.getBoundingClientRect();
    // On a large screen the page is drawn larger, and distances inside it with it.
    const zoom = to.width / el.offsetWidth || 1;
    const start = `translate(${(from.left - to.left) / zoom}px, ${(from.top - to.top) / zoom}px) scale(${from.width / to.width}, ${from.height / to.height})`;
    const animation = el.animate([{ transformOrigin: "0 0", transform: start }, { transformOrigin: "0 0", transform: "none" }], { duration: MS, easing: "cubic-bezier(.2,.8,.2,1)" });
    animation.currentTime = gone;
    return () => animation.cancel();
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
