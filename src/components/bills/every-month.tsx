import type { BillsPaper } from "@/features/bills/paper";
import { formatMonth } from "@/lib/format";

const money = (cents: number) => Math.round(cents / 100).toLocaleString("en-US");

/** The Every month roll (DECISIONS C355): what recurring bills come to, as a bar code, and what was paid. */
export function EveryMonth({ monthly, paidByMonth, electricity }: Pick<BillsPaper, "monthly" | "paidByMonth"> & { electricity: boolean }) {
  const top = Math.max(1, ...paidByMonth.map((m) => m.cents));
  return (
    <div className="flex flex-col gap-2">
      <p className="flex flex-wrap items-baseline justify-center gap-2 pt-1">
        <span className="text-3xl font-medium tabular-nums">{money(monthly.total)}</span>
        <span className="text-[0.625rem] text-[#5F5F5B]">A MONTH</span>
      </p>
      <p className="text-center text-[0.6875rem] text-[#5F5F5B] tabular-nums">{money(monthly.perYear)} A YEAR</p>
      {monthly.total > 0 ? (
        // Each bill is a run of bars as wide as its share of the month.
        <div aria-hidden className="flex h-12 gap-1">
          {monthly.lines.map((l) => (
            <span key={l.id} className="bg-[repeating-linear-gradient(90deg,#161616_0_0.125rem,transparent_0.125rem_0.25rem,#161616_0.25rem_0.3125rem,transparent_0.3125rem_0.5rem)]" style={{ flexGrow: l.monthly, flexBasis: 0 }} />
          ))}
        </div>
      ) : null}
      <ul>
        {monthly.lines.map((l) => (
          <li key={l.id}>
            <a href={`/bills#item-${l.id}`} className="flex min-h-9 items-center pointer-coarse:min-h-11 justify-between gap-2 border-b border-dashed border-black/25 text-[0.75rem] uppercase">
              <span className="min-w-0 truncate">{l.name}</span>
              <span className="tabular-nums">{money(l.monthly)}</span>
            </a>
          </li>
        ))}
      </ul>
      {monthly.withoutAmount.length > 0 ? <p className="text-[0.6875rem] text-[#5F5F5B]">Not counted, no amount: {monthly.withoutAmount.map((i) => i.name).join(", ")}.</p> : null}
      <h3 className="pt-2 text-[0.6875rem] font-medium uppercase">{electricity ? "Paid, with electricity" : "Paid"}</h3>
      <ul className="flex flex-col gap-1">
        {paidByMonth.map((m) => (
          <li key={m.month} className="flex items-center gap-2 text-[0.6875rem] uppercase">
            <span className="w-8 shrink-0">{formatMonth(m.month).slice(0, 3)}</span>
            <span className="h-2 flex-1">
              <span className="block h-full bg-[#161616]" style={{ width: `${(m.cents / top) * 100}%` }} />
            </span>
            <span className="w-14 shrink-0 text-right tabular-nums">{money(m.cents)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
