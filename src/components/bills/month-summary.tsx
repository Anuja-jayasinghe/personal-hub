"use client";

import { Arrival } from "@/components/shared/arrival";
import { Slot } from "@/components/shared/slot";
import { useNow } from "@/components/shared/use-now";
import type { MonthSummary } from "@/features/bills/paper";
import { monthName, plainAmount, todayInAppTz } from "@/lib/format";

const CARD = "w-full self-start rounded-[1.125rem] border border-border bg-card p-[1.125rem]";
const ROW = "flex justify-between gap-3 border-b border-border py-2";
const money = (cents: number) => plainAmount(Math.round(cents / 100));

/** Beside the papers while no bill is opened: the month on the invoice in figures, and what is next to pay (C430). */
export function MonthSummaryCard({ month, running, summary, split, next, today, onOpen }: { month: string; /** This month: more may still be paid. */ running: boolean; summary: MonthSummary; /** Both kinds are seen, so the total can be split. */ split: boolean; next: { key: string; name: string; cents: number | null; day: { text: string; tone: string } } | null; today: string; onOpen: (key: string) => void }) {
  const { before } = summary;
  const change = before ? Math.round(summary.cents / 100) - Math.round(before.cents / 100) : 0;
  const year = month.slice(0, 4);
  const rows: [string, number][] = [
    ...(split ? ([["Electricity", summary.electricityCents], ["Bills", summary.otherCents]] as [string, number][]) : []),
    ...(summary.usualCents === null ? [] : ([["A usual month", summary.usualCents]] as [string, number][])),
    [year === today.slice(0, 4) ? `${year} so far` : `All of ${year}`, summary.yearCents],
  ];
  return (
    <aside aria-label="Summary" className="w-full self-start">
      <Arrival className={CARD}>
        <h2 className="text-[1.0625rem] leading-snug font-semibold">
          {monthName(month)}
          {year === today.slice(0, 4) ? "" : ` ${year}`}
        </h2>
        <p className="mt-1 font-mono text-xs text-muted-foreground">{running ? "Paid so far" : "Paid"}</p>
        <p className="mt-3 font-mono text-[2.125rem] leading-none font-medium tabular-nums"><Slot w={7.5}>{money(summary.cents)}</Slot></p>
        {before ? (
          <p className="mt-2 text-[0.8125rem] text-muted-foreground">
            <Slot w={10} i={1}>
              {change === 0 ? "The same as" : `${Math.abs(change).toLocaleString("en-US")} ${change < 0 ? "less" : "more"} than`} {monthName(before.month)}
            </Slot>
          </p>
        ) : null}
        <dl className="mt-3 text-[0.8125rem]">
          {rows.map(([label, cents], i) => (
            <div key={label} className={ROW}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-mono tabular-nums"><Slot w={3.5} end i={i + 2}>{money(cents)}</Slot></dd>
            </div>
          ))}
        </dl>
        {next ? (
          <>
            <h3 className="mt-4 text-xs text-muted-foreground">Next to pay</h3>
            <button type="button" onClick={() => onOpen(next.key)} className="-mx-2 mt-1 flex min-h-11 w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-lg px-2 py-1 text-left text-[0.8125rem] outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
              <span className="min-w-0">
                <Slot w={7} i={6} className="line-clamp-2 w-fit break-words">{next.name}</Slot>
                <span className={`mt-0.5 block font-mono text-xs ${next.day.tone}`}><Slot w={4.5} i={6}>{next.day.text}</Slot></span>
              </span>
              <span className="font-mono tabular-nums"><Slot w={3.5} end i={6}>{next.cents === null ? "—" : money(next.cents)}</Slot></span>
            </button>
          </>
        ) : null}
      </Arrival>
    </aside>
  );
}

/** The same card while the bills are read: this month and the headings are known, the figures are not. */
export function MonthSummaryLoading() {
  const today = useNow(todayInAppTz);
  return (
    <div className={CARD}>
      <p className="text-[1.0625rem] leading-snug font-semibold">{today ? monthName(today.slice(0, 7)) : <Slot w={5} />}</p>
      <p className="mt-1 font-mono text-xs text-muted-foreground">Paid so far</p>
      <p className="mt-3 font-mono text-[2.125rem] leading-none font-medium"><Slot w={7.5} /></p>
      <p className="mt-2 text-[0.8125rem]"><Slot w={10} /></p>
      <div className="mt-3 text-[0.8125rem]">
        {["Electricity", "Bills", "A usual month", today ? `${today.slice(0, 4)} so far` : "This year"].map((label) => (
          <div key={label} className={ROW}>
            <span className="text-muted-foreground">{label}</span>
            <span className="font-mono"><Slot w={3.5} /></span>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-muted-foreground">Next to pay</p>
      <div className="mt-1 flex min-h-11 items-center justify-between gap-3 py-1 text-[0.8125rem]">
        <span>
          <span className="block"><Slot w={7} /></span>
          <span className="mt-0.5 block font-mono text-xs"><Slot w={4.5} /></span>
        </span>
        <span className="font-mono"><Slot w={3.5} /></span>
      </div>
    </div>
  );
}
