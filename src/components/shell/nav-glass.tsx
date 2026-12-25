"use client";

import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** Distance from one icon to the next: the 3.25rem link plus the gap of the rail or the phone bar. */
const STEP = { rail: 3.625, bar: 3.5 } as const;

/** Leaves fast and lands softly. */
export const EASE = "cubic-bezier(.16,1,.3,1)";
const CALM = 420;
const QUICK = 220;

/** How long a move takes, given the time since the last one: switching quickly makes the glass quicker (C402). */
export function glideTime(sinceLast: number) {
  return Math.round(Math.min(CALM, Math.max(QUICK, QUICK + (sinceLast - 250) * 0.4)));
}

/**
 * The selected section as a piece of clear glass that only its rim shows (C401, "Edge light"). One piece slides from
 * icon to icon and stretches on the way. It is placed by number, never measured, so it stays right when sizes grow
 * on a wide screen. `foot` is the icon at the bottom of the rail (C469). `quiet` is Home, where the living mark says it all (C399): the glass glides there too and
 * dissolves as it arrives, and forms again on the way out (C402). With reduced motion it stays whole at Home.
 * Every move starts from where the glass is now, so it can be turned round half way.
 */
export function NavGlass({ index, variant, quiet, foot = false }: { index: number; variant: "bar" | "rail"; quiet: boolean; foot?: boolean }) {
  const glass = useRef<HTMLSpanElement>(null);
  const drop = useRef<HTMLSpanElement>(null);
  const last = useRef({ index, at: -Infinity });
  const stretch = useRef<Animation>(null);

  // A layout effect, so the time is set before the browser starts the slide.
  useLayoutEffect(() => {
    if (last.current.index === index) return;
    const now = performance.now();
    const time = glideTime(now - last.current.at);
    last.current = { index, at: now };
    glass.current?.style.setProperty("--glide", `${time}ms`);
    const el = drop.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const along = (long: number, thin: number) => ({ scale: variant === "rail" ? `${thin} ${long}` : `${long} ${thin}` });
    const from = getComputedStyle(el).scale;
    stretch.current?.cancel();
    stretch.current = el.animate([{ scale: from === "none" ? "1 1" : from }, { ...along(1.3, 0.88), offset: 0.18 }, { ...along(0.97, 1.03), offset: 0.55 }, along(1, 1)], { duration: time, easing: "ease-out" });
  }, [index, variant]);

  // The foot is the rail's lower end, whatever the height of the window: the rail's nav is a size container.
  const offset = foot ? "calc(100cqh - 3.25rem)" : `${index * STEP[variant]}rem`;
  const glide = "var(--glide, 420ms)";
  // Into Home it fades over the last part of the way; out of Home it is whole again soon after it leaves.
  const melt = quiet ? `calc(${glide} * 0.5) ease-out calc(${glide} * 0.08)` : `calc(${glide} * 0.4) ease-out`;
  return (
    <span
      ref={glass}
      aria-hidden
      data-glass
      className={cn(
        "pointer-events-none absolute motion-safe:starting:opacity-0",
        variant === "rail" ? "top-0 left-[calc(50%-1.625rem)] size-[3.25rem]" : "top-1.5 left-1.5 h-12 w-[3.25rem]",
        quiet && "motion-safe:scale-120 motion-safe:opacity-0 motion-safe:blur-[0.1875rem]",
      )}
      style={{
        translate: variant === "rail" ? `0 ${offset}` : `${offset} 0`,
        transition: `translate ${glide} ${EASE}, opacity ${melt}, scale ${melt}, filter ${melt}`,
      }}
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
