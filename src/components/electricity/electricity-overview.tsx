import type { ReactNode } from "react";
import { CycleChart } from "@/components/electricity/cycle-chart";
import { DrawnMeter } from "@/components/electricity/drawn-meter";
import { toneFor } from "@/components/electricity/meter-tone";
import { MonthlyChart } from "@/components/electricity/monthly-chart";
import type { ElectricityBill, ElectricityMeter } from "@/db/schema";
import type { MeterData } from "@/features/electricity/meter-data";
import { checkNudge, type LastChecked } from "@/features/electricity/last-checked";
import type { LimitsResult } from "@/features/electricity/limits";
import type { LiveMeter } from "@/features/electricity/live";
import { adviceLine, type LimitUnits } from "@/features/electricity/limits-text";

/** A short note in a state colour: amber for "near" or a due check, red for "over". */
function Note({ tone, children, role = "status" }: { tone: "near" | "over"; children: React.ReactNode; role?: "status" | "alert" }) {
  return (
    <p
      role={role}
      className={`flex gap-2.5 rounded-xl px-4 py-3 text-sm leading-relaxed ${tone === "over" ? "bg-status-overdue-soft text-status-overdue" : "bg-status-soon-soft text-status-soon"}`}
    >
      <span aria-hidden className={`mt-1.5 size-2 shrink-0 rounded-full ${tone === "over" ? "bg-status-overdue" : "bg-status-soon-mark"}`} />
      <span>{children}</span>
    </p>
  );
}

/**
 * The Electricity page's view of all meters (C220): the drawn meters side by side, "Read the meters" under
 * them, any warning, then the cycle chart and the monthly chart. Bills and amounts live in Bills (C214).
 */
export function ElectricityOverview({
  meters,
  allMeters,
  bills,
  data,
  toneIndexOf,
  limits,
  units,
  nameOf,
  checks,
  live,
  liveControlFor,
  cycleDays,
  nearUnits,
  action,
}: {
  meters: ElectricityMeter[];
  allMeters: ElectricityMeter[];
  bills: ElectricityBill[];
  data: Map<string, MeterData>;
  toneIndexOf: (id: string) => number;
  limits: LimitsResult;
  units: LimitUnits;
  nameOf: (id: string) => string;
  checks: Map<string, LastChecked>;
  live: LiveMeter | null;
  /** The owner's quiet live switch for a meter's instrument (C131); none for everyone else. */
  liveControlFor?: (id: string) => ReactNode;
  cycleDays: number;
  /** Units left at which a meter starts to warm. */
  nearUnits: number;
  /** "Read the meters", under the meters (C222). */
  action?: ReactNode;
}) {
  const advice = adviceLine(limits.advice, limits, nameOf, units, live?.meterId ?? null);
  const nudge = checkNudge(meters.map((m) => ({ name: m.name, check: checks.get(m.id)! })));
  const limitOf = (id: string) => limits.meters.find((l) => l.id === id)!;
  return (
    <div className="flex flex-col gap-3 md:gap-5">
      <section aria-label="The meters" className="grid gap-3 sm:grid-cols-2 sm:gap-5">
        {meters.map((m) => {
          const limit = limitOf(m.id);
          return (
            <DrawnMeter
              key={m.id}
              name={m.name}
              used={limit.known ? limit.used : null}
              left={limit.known ? limit.left : null}
              reading={data.get(m.id)!.readingRows[0]?.value ?? null}
              live={live ? live.meterId === m.id : null}
              nearUnits={nearUnits}
              wireControl={liveControlFor?.(m.id)}
            />
          );
        })}
      </section>

      {action}

      {advice ? (
        <Note tone={limits.advice?.kind === "over" ? "over" : "near"} role={limits.advice?.kind === "over" ? "alert" : "status"}>
          {advice}
        </Note>
      ) : null}
      {nudge ? <Note tone="near">{nudge}</Note> : null}

      <div className="min-w-0">
        <CycleChart
          low={units.low * 100}
          high={units.high * 100}
          cycleDays={cycleDays}
          lines={meters.map((m) => {
            const d = data.get(m.id)!;
            return {
              id: m.id,
              name: m.name,
              stroke: toneFor(toneIndexOf(m.id)).stroke,
              points: d.cycle,
              projected: d.usage.state === "ok" ? d.usage.projected : null,
            };
          })}
        />
      </div>

      <MonthlyChart meters={allMeters} bills={bills} />
    </div>
  );
}
