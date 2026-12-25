"use client";

import { useState } from "react";
import type { BillsPaper } from "@/features/bills/paper";
import { formatMonth } from "@/lib/format";

const money = (cents: number) => Math.round(cents / 100).toLocaleString("en-US");
const BARS = "bg-[repeating-linear-gradient(90deg,#161616_0_0.125rem,transparent_0.125rem_0.25rem,#161616_0.25rem_0.3125rem,transparent_0.3125rem_0.5rem)]";
const EVERY = { weekly: "every week", monthly: "", quarterly: "every 3 months", yearly: "every year", one_off: "" } as const;

/**
 * What the bills cost every month (DECISIONS C355, boards Bm): a sheet of its own on a phone, with the way
 * back, and the till roll's second tab on a computer. The bar code is the chart: each run of bars is one
 * bill, as wide as its share. A name lights its bars.
 */
export function EveryMonth({ monthly, paidByMonth, electricity, date, onBack }: Pick<BillsPaper, "monthly" | "paidByMonth"> & { electricity: boolean; /** On a phone: today, and the way back to what is to pay. */ date?: string; onBack?: () => void }) {
  const [lit, setLit] = useState<string | null>(null);
  const top = Math.max(1, ...paidByMonth.map((m) => m.cents));
  const total = (
    <p className={`flex items-baseline gap-2 ${onBack ? "justify-center pt-1.5 pb-2.5" : "justify-end pt-1"}`}>
      <span className={`leading-none font-medium tabular-nums ${onBack ? "text-[2.5rem]" : "text-[1.75rem]"}`}>{money(monthly.total)}</span>
      <span className="text-[0.6875rem] text-[#5F5F5B]">A MONTH</span>
    </p>
  );
  return (
    <div className="flex flex-col gap-2">
      {onBack ? (
        <div className="border-b-2 border-[#161616]">
          <div className="flex items-center justify-between text-[0.6875rem] text-[#5F5F5B]">
            <button type="button" onClick={onBack} className="-my-3.5 -ml-2 min-h-11 px-2 font-medium text-[#161616] outline-none focus-visible:ring-2 focus-visible:ring-black">
              ‹ TO PAY
            </button>
            <span>{date}</span>
          </div>
          {total}
        </div>
      ) : (
        total
      )}
      <p className={`text-[0.6875rem] text-[#5F5F5B] tabular-nums ${onBack ? "text-center" : "-mt-1 text-right"}`}>{money(monthly.perYear)} A YEAR</p>
      {monthly.total > 0 ? (
        <div aria-hidden className="flex h-12 gap-1 max-lg:h-16">
          {monthly.lines.map((l) => (
            <span key={l.id} className={`transition-opacity duration-200 motion-reduce:transition-none ${BARS} ${lit && lit !== l.id ? "opacity-20" : ""}`} style={{ flexGrow: l.monthly, flexBasis: 0 }} />
          ))}
        </div>
      ) : null}
      <ul>
        {monthly.lines.map((l) => (
          <li key={l.id} className="border-b border-dashed border-black/25">
            <button
              type="button"
              aria-pressed={lit === l.id}
              onClick={() => setLit(lit === l.id ? null : l.id)}
              className={`flex min-h-9 w-full items-center justify-between gap-2 text-left text-xs uppercase outline-none focus-visible:ring-2 focus-visible:ring-black max-lg:min-h-12 max-lg:text-[0.8125rem] ${lit === l.id ? "bg-[#DCE5F7] shadow-[0_0_0_0.25rem_#DCE5F7] [clip-path:inset(0_-0.25rem)]" : ""}`}
            >
              <span className="min-w-0">
                <span className="line-clamp-2 break-words">{l.name}</span>
                {EVERY[l.frequency] ? (
                  <span className="block text-[0.6875rem] text-[#5F5F5B]">
                    {money(l.amount)} {EVERY[l.frequency]}
                  </span>
                ) : null}
              </span>
              <span className="tabular-nums max-lg:text-base">{money(l.monthly)}</span>
            </button>
          </li>
        ))}
      </ul>
      {monthly.withoutAmount.length > 0 ? <p className="text-[0.6875rem] text-[#5F5F5B]">Not counted, no amount: {monthly.withoutAmount.map((i) => i.name).join(", ")}.</p> : null}
      <h3 className="pt-2 text-[0.6875rem] text-[#5F5F5B] uppercase">{electricity ? "Paid, with electricity" : "Paid"}</h3>
      <ul className="flex flex-col gap-1 max-lg:gap-2">
        {paidByMonth.map((m, i) => (
          <li key={m.month} className="flex items-center gap-2 text-[0.6875rem] uppercase max-lg:text-xs">
            <span className="w-8 shrink-0">{formatMonth(m.month).slice(0, 3)}</span>
            <span className="h-2 flex-1 max-lg:h-2.5">
              {/* The month still running is not finished: a broken bar. */}
              <span className={`block h-full ${i === paidByMonth.length - 1 ? "bg-[repeating-linear-gradient(90deg,#161616_0_0.125rem,transparent_0.125rem_0.25rem)]" : "bg-[#161616]"}`} style={{ width: `${(m.cents / top) * 100}%` }} />
            </span>
            <span className="w-14 shrink-0 text-right tabular-nums">{money(m.cents)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
