"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { MeterShape } from "@/components/electricity/meter-shape";
import { Shapes } from "@/components/shared/arrival";
import { Slot } from "@/components/shared/slot";
import { dayStamp, greetingFor, WINDOW_DAYS } from "@/features/home/home";
import { hourInAppTz, todayInAppTz } from "@/lib/format";

const never = () => () => {};

/** What the browser can say by itself; not known while the page is still HTML. */
const useNow = (read: () => string) => useSyncExternalStore(never, read, () => undefined);

/** A long list, with the chart beside its end, as Home stands when a household's dates are in it. */
const ROWS = [9, 11, 8, 10, 9, 11];

/**
 * Home while it is read (board Sk, C349): the date, the greeting, the headings and every frame are there at once, in the
 * places they keep, and only the figures are grey bars. `account` is the bell and the profile bubble.
 */
export function HomeLoading({ account }: { account: ReactNode }) {
  const stamp = useNow(() => dayStamp(todayInAppTz()));
  const greeting = useNow(() => `Good ${greetingFor(hourInAppTz()).toLowerCase()}`);
  return (
    <Shapes label="Loading Home" told={false} className="flex w-full flex-col gap-4 md:gap-5">
      <header className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs font-medium tracking-[0.08em] text-muted-foreground uppercase">{stamp ?? <Slot w={5.5} />}</p>
          <p className="text-2xl font-semibold">{greeting ?? <Slot w={10} />}</p>
        </div>
        {account}
      </header>
      <div className="grid min-w-0 gap-4 md:gap-5 lg:grid-cols-[minmax(0,2.6fr)_minmax(17rem,1fr)] lg:grid-rows-[auto_1fr] lg:items-start">
        <div className="-mx-1 flex gap-3 overflow-hidden px-1 md:mx-0 md:grid md:grid-cols-2 md:gap-5 md:px-0">
          <div className="w-[84%] shrink-0 md:w-auto"><MeterShape /></div>
          <div className="w-[84%] shrink-0 md:w-auto"><MeterShape /></div>
        </div>
        <div className="min-w-0 rounded-2xl border bg-card px-4 py-3.5 lg:row-span-2">
          <p className="text-sm font-semibold">Next up</p>
          <svg viewBox="0 0 326 66" aria-hidden className="mt-3 w-full overflow-visible font-mono">
            <path d="M8 40H318" stroke="var(--input)" strokeWidth={2} />
            <text x={8} y={62} fontSize={10} className="fill-muted-foreground">today</text>
            <text x={318} y={62} fontSize={10} textAnchor="end" className="fill-muted-foreground">{WINDOW_DAYS} days</text>
          </svg>
          <ul className="mt-1.5">
            {ROWS.map((w, i) => (
              <li key={i} className={`flex min-h-11 items-center justify-between gap-3 border-t py-1 ${i > 2 ? "max-md:hidden" : ""}`}>
                <span className="text-[0.8125rem]"><Slot w={w} /></span>
                <span className="font-mono text-xs"><Slot w={3.5} /></span>
              </li>
            ))}
          </ul>
        </div>
        <div className="hidden rounded-2xl border bg-card px-4 py-3.5 md:block">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm font-semibold">This cycle</p>
            <span className="text-xs"><Slot w={10} /></span>
          </div>
          <div className="mt-3 h-32" />
        </div>
      </div>
      <div className="flex gap-2 md:hidden">
        {[7, 4].map((w) => (
          <div key={w} className="flex min-h-32 flex-1 flex-col justify-end rounded-2xl border bg-card p-3">
            <span className="font-mono text-lg font-medium"><Slot w={w} /></span>
            <span className="text-xs"><Slot w={5} /></span>
          </div>
        ))}
      </div>
    </Shapes>
  );
}
