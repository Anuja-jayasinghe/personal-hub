"use client";

import { useEffect, useState } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { useHoldWhileSaving } from "./hold-while-saving";
import { useFormFilled } from "./use-form-filled";

export type SavePhase = "idle" | "saving" | "saved";

/** How long "Saved" stays on the button before the form moves on. */
const SAVED_MS = 800;

/**
 * The button that carries its own save (C418): it fills with green while the save is on its way, and ends
 * full with a tick. The save has no known length, so the fill runs most of the way, slowing down, and only
 * reaches the end once the save is really in. If the save fails it empties again.
 *
 * As its form's submit button it is grey until every `required` field has something in it (C450); `disabled` is for
 * any further reason, such as "nothing changed yet".
 */
export function SaveButton({
  phase,
  onSaved,
  disabled,
  className,
  busyLabel = "Saving…",
  doneLabel = "Saved",
  children,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "size" | "className" | "ref"> & { phase: SavePhase; onSaved: () => void; className?: string; busyLabel?: string; doneLabel?: string }) {
  const [button, setButton] = useState<HTMLButtonElement | null>(null);
  const filled = useFormFilled(button, props.type === "submit");
  useEffect(() => {
    if (phase !== "saved") return;
    const timer = setTimeout(onSaved, SAVED_MS);
    return () => clearTimeout(timer);
  }, [phase, onSaved]);

  const busy = phase !== "idle";
  useHoldWhileSaving(busy);
  return (
    <Button
      size="lg"
      {...props}
      ref={(el: HTMLElement | null) => setButton(el as HTMLButtonElement | null)}
      disabled={(disabled || !filled) && !busy}
      aria-disabled={busy || undefined}
      data-phase={phase}
      className={cn("relative w-full overflow-hidden", busy && "pointer-events-none text-primary-foreground", className)}
    >
      <span
        aria-hidden
        className="absolute inset-0 origin-left bg-saved motion-reduce:transition-none!"
        style={{
          transform: `scaleX(${phase === "saved" ? 1 : phase === "saving" ? 0.88 : 0})`,
          transition: phase === "saving" ? "transform 2.4s cubic-bezier(0.12, 0.7, 0.2, 1)" : "transform 0.3s ease-out",
        }}
      />
      <span className="relative inline-flex items-center gap-2">
        {phase === "saved" ? (
          <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} strokeDasharray="1" className="motion-safe:animate-[hub-tick_0.3s_ease-out_both]" />
          </svg>
        ) : null}
        {phase === "saved" ? doneLabel : phase === "saving" ? busyLabel : children}
      </span>
      {/* On its own, not around the words above: what stands inside a status does not count as the button's name. */}
      <span role="status" className="sr-only">
        {phase === "saved" ? doneLabel : phase === "saving" ? busyLabel : ""}
      </span>
    </Button>
  );
}
