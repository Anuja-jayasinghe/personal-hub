import type { MonthSummary } from "@/features/bills/paper";
import { monthName, plainAmount } from "@/lib/format";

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
    <aside aria-label="Summary" className="w-full self-start rounded-[1.125rem] border border-border bg-card p-[1.125rem]">
      <h2 className="text-[1.0625rem] leading-snug font-semibold">
        {monthName(month)}
        {year === today.slice(0, 4) ? "" : ` ${year}`}
      </h2>
      <p className="mt-1 font-mono text-xs text-muted-foreground">{running ? "Paid so far" : "Paid"}</p>
      <p className="mt-3 font-mono text-[2.125rem] leading-none font-medium tabular-nums">{money(summary.cents)}</p>
      {before ? (
        <p className="mt-2 text-[0.8125rem] text-muted-foreground">
          {change === 0 ? "The same as" : `${Math.abs(change).toLocaleString("en-US")} ${change < 0 ? "less" : "more"} than`} {monthName(before.month)}
        </p>
      ) : null}
      <dl className="mt-3 text-[0.8125rem]">
        {rows.map(([label, cents]) => (
          <div key={label} className="flex justify-between gap-3 border-b border-border py-2">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-mono tabular-nums">{money(cents)}</dd>
          </div>
        ))}
      </dl>
      {next ? (
        <>
          <h3 className="mt-4 text-xs text-muted-foreground">Next to pay</h3>
          <button type="button" onClick={() => onOpen(next.key)} className="-mx-2 mt-1 flex min-h-11 w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-lg px-2 py-1 text-left text-[0.8125rem] outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
            <span className="min-w-0">
              <span className="line-clamp-2 break-words">{next.name}</span>
              <span className={`mt-0.5 block font-mono text-xs ${next.day.tone}`}>{next.day.text}</span>
            </span>
            <span className="font-mono tabular-nums">{next.cents === null ? "—" : money(next.cents)}</span>
          </button>
        </>
      ) : null}
    </aside>
  );
}
