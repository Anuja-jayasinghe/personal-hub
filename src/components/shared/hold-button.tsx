"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { holdStep } from "@/components/shared/hold";
import { cn } from "@/lib/utils";

/**
 * A delete button that must be held (C326, C350): it fills like a progress bar and drains if let go. Space or
 * Enter held down works too. It owns its touch, so swipes leave it alone (`data-no-gesture`).
 */
export function HoldButton({
  label,
  doneLabel = "Deleted",
  seconds,
  onDone,
  disabled = false,
  className,
  paper = false,
  children,
}: {
  label: string;
  doneLabel?: string;
  seconds: number;
  onDone: () => void;
  disabled?: boolean;
  className?: string;
  /** On the cream Bills slip: the fill is ink, not the near-white of the dark theme. */
  paper?: boolean;
  /** The button's own content, instead of the label: it stays the same while held, and only the fill shows it (C446). */
  children?: ReactNode;
}) {
  const [phase, setPhase] = useState<"idle" | "held" | "done">("idle");
  const fill = useRef<HTMLSpanElement>(null);
  const state = useRef({ fill: 0, held: false, done: false, raf: 0, prev: 0 });

  useEffect(() => {
    const s = state.current;
    return () => cancelAnimationFrame(s.raf);
  }, []);

  function frame(now: number) {
    const s = state.current;
    s.fill = holdStep(s.fill, s.held, Math.max(0, now - s.prev) / 1000, seconds);
    s.prev = now;
    if (fill.current) fill.current.style.clipPath = `inset(0 ${(100 - s.fill * 100).toFixed(2)}% 0 0)`;
    if (s.fill >= 1 && !s.done) {
      s.done = true;
      s.held = false;
      s.raf = 0;
      setPhase("done");
      onDone();
      return;
    }
    s.raf = s.held || s.fill > 0 ? requestAnimationFrame(frame) : 0;
  }

  function grab() {
    const s = state.current;
    if (s.done || disabled) return;
    s.held = true;
    setPhase("held");
    if (!s.raf) {
      s.prev = performance.now();
      s.raf = requestAnimationFrame(frame);
    }
  }

  function letGo() {
    if (!state.current.held) return;
    state.current.held = false;
    setPhase("idle");
  }

  const text = phase === "done" ? doneLabel : phase === "held" ? "Keep holding" : label;
  const inside = children ? "flex size-full items-center" : "flex items-center justify-center";
  const isKey = (key: string) => key === " " || key === "Enter";
  return (
    <button
      type="button"
      data-no-gesture
      disabled={disabled}
      aria-label={label}
      aria-description="Press and hold"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        grab();
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onLostPointerCapture={letGo}
      onKeyDown={(e) => {
        if (!isKey(e.key)) return;
        e.preventDefault();
        if (!e.repeat) grab();
      }}
      onKeyUp={(e) => isKey(e.key) && letGo()}
      onBlur={letGo}
      onContextMenu={(e) => e.preventDefault()}
      className={cn(
        "relative min-h-[3.25rem] w-full touch-none overflow-hidden rounded-[0.9375rem] border border-input text-base font-semibold select-none [-webkit-touch-callout:none] outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
        paper && "border-black/40",
        className,
      )}
    >
      <span className={inside}>{children ?? text}</span>
      <span ref={fill} aria-hidden className={cn("absolute -inset-px", inside, children && "size-auto [&_.text-muted-foreground]:text-background/70", paper ? "bg-[#161616] text-white" : "bg-foreground text-background")} style={{ clipPath: "inset(0 100% 0 0)" }}>
        {children ?? text}
      </span>
      <span role="status" className="sr-only">
        {phase === "done" ? doneLabel : ""}
      </span>
    </button>
  );
}
