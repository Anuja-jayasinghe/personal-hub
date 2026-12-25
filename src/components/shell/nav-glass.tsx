"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** Distance from one icon to the next: the 3.25rem link plus the gap of the rail or the phone bar. */
const STEP = { rail: 3.625, bar: 3.5 } as const;

/**
 * The selected section as a piece of clear glass that only its rim shows (C401, "Edge light"). One piece slides from
 * icon to icon and stretches on the way. It is placed by number, never measured, so it stays right when sizes grow
 * on a wide screen. `quiet` is Home, where the living mark says it all (C399): the glass shows there only with
 * reduced motion.
 */
export function NavGlass({ index, variant, quiet }: { index: number; variant: "bar" | "rail"; quiet: boolean }) {
  const drop = useRef<HTMLSpanElement>(null);
  const last = useRef(index);

  useEffect(() => {
    if (last.current === index) return;
    last.current = index;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const along = (long: number, thin: number) => ({ scale: variant === "rail" ? `${thin} ${long}` : `${long} ${thin}` });
    drop.current?.animate([along(1, 1), { ...along(1.35, 0.86), offset: 0.4 }, { ...along(0.95, 1.05), offset: 0.78 }, along(1, 1)], { duration: 460, easing: "ease-out" });
  }, [index, variant]);

  const offset = `${index * STEP[variant]}rem`;
  return (
    <span
      aria-hidden
      data-glass
      className={cn(
        "pointer-events-none absolute ease-[cubic-bezier(.3,.7,.3,1)] motion-safe:transition-[translate,opacity] motion-safe:duration-[460ms] motion-safe:starting:opacity-0",
        variant === "rail" ? "top-0 left-[calc(50%-1.625rem)] size-[3.25rem]" : "top-1.5 left-1.5 h-12 w-[3.25rem]",
        quiet && "hidden motion-reduce:block",
      )}
      style={{ translate: variant === "rail" ? `0 ${offset}` : `${offset} 0` }}
    >
      <span
        ref={drop}
        className={cn(
          "block size-full bg-linear-135 from-white/5 to-transparent shadow-[inset_1px_1px_0_rgb(255_255_255/0.6),inset_-1px_-1px_0_rgb(255_255_255/0.28),inset_0_0_0.5625rem_rgb(255_255_255/0.1)]",
          variant === "rail" ? "rounded-2xl" : "rounded-full",
        )}
      />
    </span>
  );
}
