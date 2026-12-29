import Link from "next/link";
import type { Period } from "@/features/electricity/periods";
import { addDays, daysBetween, dayMonthIn } from "@/lib/dates";

/** "This cycle": units used so far, the first meter solid and the others dotted, under the two limits. */
export function CycleCard({ period, meters, low, high, cycleDays, today, className = "" }: { period: Period; meters: readonly { id: string; name: string }[]; low: number; high: number; cycleDays: number; today: string; className?: string }) {
  const lines = meters.map((m, i) => ({ ...m, dotted: i > 0, points: period.points[m.id] ?? [] })).filter((l) => l.points.length > 1);
  const open = period.open;
  const span = open ? Math.max(cycleDays, daysBetween(open, today), 1) : 1;
  const top = Math.max(high / 0.85, ...lines.flatMap((l) => l.points.map((p) => p.used)));
  const x = (date: string) => Math.round((daysBetween(open!, date) / span) * 1000) / 10;
  const y = (used: number) => Math.round((110 - (used / top) * 104) * 10) / 10;
  const key = lines.map((l) => `${l.dotted ? "dotted" : "solid"} ${l.name}`).join(" · ");
  return (
    <section aria-labelledby="this-cycle" className={`rounded-2xl border bg-card px-4 py-3.5 ${className}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="this-cycle" className="text-sm font-semibold">
          <Link href="/electricity" className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
            This cycle
          </Link>
        </h2>
        <span className="truncate text-xs text-muted-foreground">{key}</span>
      </div>
      {!open || lines.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Nothing to draw for this cycle yet.</p>
      ) : (
        <div className="relative mt-3 pr-9">
          <svg viewBox="0 0 100 114" preserveAspectRatio="none" role="img" aria-label={`Units used since ${dayMonthIn(open, today)}: ${lines.map((l) => `${l.name} ${Math.round(l.points.at(-1)!.used / 100)}`).join(", ")}. Up to ${dayMonthIn(addDays(open, span), today)}.`} className="h-32 w-full">
            {[low, high].map((limit) => (
              <line key={limit} x1={0} x2={100} y1={y(limit)} y2={y(limit)} stroke="var(--input)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
            ))}
            <g className="home-wipe">
              {lines.map((l) => (
                <polyline key={l.id} points={l.points.map((p) => `${x(p.date)},${y(p.used)}`).join(" ")} fill="none" stroke={l.dotted ? "var(--muted-foreground)" : "var(--foreground)"} strokeWidth={2} strokeDasharray={l.dotted ? "3 4" : undefined} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              ))}
            </g>
          </svg>
          {[low, high].map((limit) => (
            <span key={limit} aria-hidden className="absolute right-0 -translate-y-1/2 font-mono text-[0.6875rem] text-muted-foreground" style={{ top: `${(y(limit) / 114) * 100}%` }}>
              {limit / 100}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
