"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { frames, reducedMotion } from "@/components/brand/frames";
import { createMark } from "@/components/brand/mark-draw";
import type { setupSteps } from "@/features/home/home";

type Step = ReturnType<typeof setupSteps>[number];

/** What stands under the heading, by how many steps are done. */
const WORDS = ["Three steps and the hub lights up.", "Good. Two to go.", "One more."];

/** A new owner's Home (boards Fr, C348): each finished step lights a third of the mark, which stands beside the steps on a computer. */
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
    const mark = createMark(el, 242);
    const still = reducedMotion();
    return frames((dt) => {
      mark.state.lit += (want.current - mark.state.lit) * (1 - Math.pow(0.02, dt));
      mark.draw(dt, still);
    });
  }, []);

  return (
    <section aria-labelledby="setup-title" className="mx-auto flex w-full max-w-md flex-col lg:min-h-[calc(100svh-12.75rem)] lg:max-w-none lg:flex-row lg:items-center lg:justify-center lg:gap-10">
      {/* Drawn once at the computer's size; a phone shows the same picture at 260 px. */}
      <canvas ref={canvas} width={840} height={840} aria-hidden className="size-65 shrink-0 self-center lg:size-[min(26.25rem,40vw)]" />
      <div className="flex min-w-0 flex-col lg:w-110">
        <h2 id="setup-title" className="text-[1.625rem] leading-tight font-semibold tracking-tight lg:text-[2.125rem]">
          {done === 0 ? "Nothing is connected yet." : "The hub is waking up."}
        </h2>
        <p className="mt-2 mb-5 text-base text-muted-foreground">{WORDS[done] ?? WORDS[2]}</p>
        <ol className="flex flex-col rounded-[1.125rem] border bg-card">
          {steps.map((s, i) => {
            const current = s.key === next;
            return (
              <li key={s.key} className={i > 0 ? "border-t" : ""}>
                <Link href={s.href} className="flex min-h-19 items-center gap-3.5 rounded-[1.125rem] px-4 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <span
                    className={`flex size-[2.125rem] shrink-0 items-center justify-center rounded-full border-[1.5px] font-mono text-[0.8125rem] font-semibold ${s.done ? "border-brand bg-brand/16" : current ? "border-foreground" : "border-input text-muted-foreground"}`}
                  >
                    {s.done ? "✓" : i + 1}
                    {s.done ? <span className="sr-only">Done</span> : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-base font-semibold ${current ? "" : "text-muted-foreground"}`}>{s.title}</span>
                    <span className="block text-[0.8125rem] text-muted-foreground">{s.hint}</span>
                  </span>
                  {current ? <span className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Start</span> : null}
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
