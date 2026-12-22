"use client";

import { useLayoutEffect, useRef } from "react";

// A tile grows into its page (C286): the tile says where it was, the page's stage starts from there.
let tapped: DOMRect | null = null;
export const rememberTile = (el: Element) => {
  tapped = el.getBoundingClientRect();
};

export function GrowFromTile({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const from = tapped;
    tapped = null;
    const el = ref.current;
    if (!from || !el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = el.getBoundingClientRect();
    const start = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
    el.animate([{ transformOrigin: "0 0", transform: start }, { transformOrigin: "0 0", transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
