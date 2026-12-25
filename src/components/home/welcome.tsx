"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { frames, reducedMotion } from "@/components/brand/frames";
import { createMark } from "@/components/brand/mark-draw";
import type { setupSteps } from "@/features/home/home";

type Step = ReturnType<typeof setupSteps>[number];

/** A new owner's Home (boards Fr, C348): each finished step lights a third of the mark. */
export function Welcome({ steps }: { steps: readonly Step[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const done = steps.filter((s) => s.done).length;
  const want = useRef(done / steps.length);
  const next = steps.find((s) => !s.done)?.key;

  useEffect(() => {
    want.current = done / steps.length;
  }, [done, steps.length]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const mark = createMark(el, 150);
    const still = reducedMotion();
    return frames((dt) => {
      mark.state.lit += (want.current - mark.state.lit) * (1 - Math.pow(0.02, dt));
      mark.draw(dt, still);
    });
  }, []);

  return (
    <section aria-labelledby="setup-title" className="mx-auto flex w-full max-w-md flex-col gap-3">
      <canvas ref={canvas} width={520} height={520} aria-hidden className="size-[16.25rem] self-center" />
      <h2 id="setup-title" className="text-[1.625rem] leading-tight font-semibold tracking-tight">
        {done === 0 ? "Nothing is connected yet." : "Coming to life."}
      </h2>
      <p className="text-[0.9375rem] text-muted-foreground">Three steps and the hub lights up.</p>
      <ol className="flex flex-col rounded-2xl border bg-card">
        {steps.map((s, i) => {
          const current = s.key === next;
          return (
            <li key={s.key} className={i > 0 ? "border-t border-raised" : ""}>
              <Link href={s.href} className="flex min-h-[4.5rem] items-center gap-3.5 px-4 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className={`flex size-9 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-semibold ${s.done ? "border-status-ok text-status-ok" : current ? "border-foreground" : "text-muted-foreground"}`}>
                  {s.done ? "✓" : i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-base font-semibold ${current ? "" : "text-muted-foreground"} ${s.done ? "line-through" : ""}`}>{s.title}</span>
                  <span className="block text-[0.8125rem] text-muted-foreground">{s.hint}</span>
                </span>
                {current ? <span className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Start</span> : null}
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
