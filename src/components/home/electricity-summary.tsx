import Link from "next/link";
import { Gauge, TriangleAlert } from "lucide-react";
import { MeterInstrument } from "@/components/electricity/meter-instrument";
import type { ElectricitySnapshot } from "@/features/electricity/snapshot";
import { adviceLine, paceLine, roleChip } from "@/features/electricity/limits-text";
import { formatKwh } from "@/features/electricity/usage";

/** Home reuses the same scale, reading, state, and labels as the Electricity page. */
export function ElectricitySummary({ snapshot, action }: { snapshot: ElectricitySnapshot; action?: React.ReactNode }) {
  const { meters, limits, units, live } = snapshot;
  const nameOf = (id: string) => meters.find((m) => m.id === id)?.name ?? "Meter";
  const advice = adviceLine(limits.advice, limits, nameOf, units, live?.meterId ?? null);
  const pace = paceLine(limits);
  const known = limits.meters.length > 0 && limits.meters.every((meter) => meter.known);
  const used = known ? Math.round(limits.totalUsed / 100) * 100 : null;

  return (
    <section aria-labelledby="home-electricity-title" className="flex flex-col gap-3.5">
      <div className="flex min-h-10 items-center gap-2.5">
        <Gauge aria-hidden className="size-[19px] text-primary" />
        <h2 id="home-electricity-title" className="flex-1 text-base font-semibold">Electricity</h2>
        <Link href="/electricity" className="mr-auto text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Details</Link>
        {action ? <div className="ml-auto">{action}</div> : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {meters.slice(0, 3).map((meter) => {
          const limit = limits.meters.find((item) => item.id === meter.id);
          const data = snapshot.data.get(meter.id);
          const check = snapshot.checks.get(meter.id);
          if (!limit || !check) return null;
          return (
            <MeterInstrument
              key={meter.id}
              size="md"
              meter={{
                id: meter.id,
                name: meter.name,
                href: `/electricity?meter=${encodeURIComponent(meter.id)}`,
                used: limit.known ? limit.used : null,
                left: limit.known ? limit.left : null,
                projected: data?.usage.state === "ok" ? data.usage.projected : null,
                state: limit.state,
                live: live ? live.meterId === meter.id : null,
                reading: data?.readingRows[0]?.value ?? null,
                check,
                role: roleChip(limit.role, units),
              }}
              low={units.low}
              high={units.high}
            />
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border pt-3 text-sm">
        <span className="text-muted-foreground">Used this cycle</span>
        <span className="font-semibold tabular-nums">{used === null ? "Not available" : formatKwh(used)}</span>
        {pace ? <span className="text-muted-foreground">· {pace.text}</span> : null}
      </div>

      {advice ? (
        <p className={`flex items-start gap-2 text-sm leading-relaxed ${limits.advice?.kind === "over" ? "text-status-overdue" : "text-status-soon"}`}>
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>{advice}</span>
        </p>
      ) : null}
    </section>
  );
}
