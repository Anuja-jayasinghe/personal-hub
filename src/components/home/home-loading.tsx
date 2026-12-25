"use client";

import type { CSSProperties, ReactNode } from "react";
import { MeterPairShape } from "@/components/electricity/meter-pair";
import { MeterShape } from "@/components/electricity/meter-shape";
import { Cable } from "@/components/home/cable";
import { Disc } from "@/components/home/disc";
import { Shapes } from "@/components/shared/arrival";
import { Slot } from "@/components/shared/slot";
import { StampNow, useNow } from "@/components/shared/use-now";
import { greetingFor, WINDOW_DAYS } from "@/features/home/home";
import { hourInAppTz } from "@/lib/format";
import "./home.css";

/** The rows of a phone's Next up. */
const ROWS = [9, 11, 8];

/**
 * Home while it is read (board Sk, C349): the date, the greeting, the headings and every frame are there at once, in the
 * places they keep, and only the figures are grey bars. `account` is the bell and the profile bubble.
 */
export function HomeLoading({ account }: { account: ReactNode }) {
  const greeting = useNow(() => `Good ${greetingFor(hourInAppTz()).toLowerCase()}`);
  return (
    <Shapes label="Loading Home" told={false} className="home-stage flex w-full flex-col gap-4 md:gap-3.5">
      <header className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs font-medium tracking-[0.08em] text-muted-foreground uppercase"><StampNow /></p>
          <p className="text-2xl font-semibold">{greeting ?? <Slot w={10} />}</p>
        </div>
        {account}
      </header>
      <div className="home-top" style={{ "--meters": 2 } as CSSProperties}>
        <MeterPairShape className="home-meters -mx-1 px-1 md:mx-0 md:px-0">
          {[0, 1].map((i) => (
            <div key={i} className="relative w-[84%] shrink-0 md:w-auto">
              <MeterShape large />
              <div className="home-hang absolute inset-0" style={{ animationDelay: `${i * 90}ms` }}><Cable place={i} /></div>
            </div>
          ))}
        </MeterPairShape>
      </div>
      <div className="flex min-w-0 flex-col gap-4 md:hidden">
        <div className="min-w-0 rounded-2xl border bg-card px-4 py-3.5">
          <p className="text-sm font-semibold">Next up</p>
          <svg viewBox="0 0 326 66" aria-hidden className="mt-3 w-full overflow-visible font-mono">
            <path d="M8 40H318" stroke="var(--input)" strokeWidth={2} />
            <text x={8} y={62} fontSize={10} className="fill-muted-foreground">today</text>
            <text x={318} y={62} fontSize={10} textAnchor="end" className="fill-muted-foreground">{WINDOW_DAYS} days</text>
          </svg>
          <ul className="mt-1.5">
            {ROWS.map((w, i) => (
              <li key={i} className="flex min-h-11 items-center justify-between gap-3 border-t py-1">
                <span className="text-[0.8125rem]"><Slot w={w} /></span>
                <span className="font-mono text-xs"><Slot w={3.5} /></span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex gap-2">
          {[7, 4].map((w) => (
            <div key={w} className="flex min-h-32 flex-1 flex-col justify-end rounded-2xl border bg-card p-3">
              <span className="font-mono text-lg font-medium"><Slot w={w} /></span>
              <span className="text-xs"><Slot w={5} /></span>
            </div>
          ))}
        </div>
      </div>
      <div className="home-table max-md:hidden">
        <Disc />
        <div className="home-now flex-col">
          <span className="text-[1.625rem] leading-tight"><Slot w={8} /></span>
          <span className="font-mono text-[0.8125rem] leading-normal"><Slot w={18} /></span>
        </div>
      </div>
    </Shapes>
  );
}
