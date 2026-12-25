"use client";

import { useLayoutEffect, useRef } from "react";
import { shortMoney } from "@/lib/format";

/** The total last shown in this tab, to count from when it changes. */
let last: number | null = null;

/** The money waiting. After a cheque was added or deposited it counts to the new total (C300); on a first look it just stands there. */
export function Total({ cents }: { cents: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const from = last;
    last = cents;
    if (!el || from === null || from === cents || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    let frame = 0;
    let done = false;
    const step = () => {
      const part = Math.min((performance.now() - start) / 700, 1);
      done = part === 1;
      el.textContent = shortMoney(done ? cents / 100 : Math.round((from + (cents - from) * (1 - (1 - part) ** 3)) / 100));
      if (!done) frame = requestAnimationFrame(step);
    };
    step();
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = shortMoney(cents / 100);
      if (!done) last = from;
    };
  }, [cents]);
  return (
    <span ref={ref} className="font-mono text-3xl font-medium tracking-tight break-words tabular-nums md:text-[2.75rem]">
      {shortMoney(cents / 100)}
    </span>
  );
}
