"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useHoldWhileSaving } from "./hold-while-saving";

export type SavePhase = "idle" | "saving" | "saved";

/** How long "Saved" stays on the button before the form moves on. */
const SAVED_MS = 800;

/**
 * The button that carries its own save (C418): it fills with green while the save is on its way, and ends
 * full with a tick. The save has no known length, so the fill runs most of the way, slowing down, and only
 * reaches the end once the save is really in. If the save fails it empties again.
 */
export function SaveButton({ phase, onSaved, disabled, children, ...props }: Omit<React.ComponentProps<typeof Button>, "size"> & { phase: SavePhase; onSaved: () => void }) {
  useEffect(() => {
    if (phase !== "saved") return;
    const timer = setTimeout(onSaved, SAVED_MS);
    return () => clearTimeout(timer);
  }, [phase, onSaved]);

  const busy = phase !== "idle";
  useHoldWhileSaving(busy);
  return (
    <Button size="lg" {...props} disabled={disabled && !busy} aria-disabled={busy || undefined} data-phase={phase} className={`relative w-full overflow-hidden ${busy ? "pointer-events-none text-primary-foreground" : ""}`}>
      <span
        aria-hidden
        className="absolute inset-0 origin-left bg-saved motion-reduce:transition-none!"
        style={{
          transform: `scaleX(${phase === "saved" ? 1 : phase === "saving" ? 0.88 : 0})`,
          transition: phase === "saving" ? "transform 2.4s cubic-bezier(0.12, 0.7, 0.2, 1)" : "transform 0.3s ease-out",
        }}
      />
      <span role="status" className="relative inline-flex items-center gap-2">
        {phase === "saved" ? (
          <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} strokeDasharray="1" className="motion-safe:animate-[hub-tick_0.3s_ease-out_both]" />
          </svg>
        ) : null}
        {phase === "saved" ? "Saved" : phase === "saving" ? "Saving…" : children}
      </span>
    </Button>
  );
}
