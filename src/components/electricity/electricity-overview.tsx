import type { ReactNode } from "react";
import { DrawnMeter } from "@/components/electricity/drawn-meter";
import { ElectricityHistory } from "@/components/electricity/history";
import type { ElectricityMeter } from "@/db/schema";
import type { MeterData } from "@/features/electricity/meter-data";
import type { Period } from "@/features/electricity/periods";
import { checkNudge, type LastChecked } from "@/features/electricity/last-checked";
import { adviceFor, type LimitsResult } from "@/features/electricity/limits";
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
 * The Electricity page's view (C220): the drawn meters side by side (swiped on a phone, the next one peeking), "Read
 * the meters" under them on a phone and any warning, then everything else by bill month. Bills and amounts live in Bills (C214).
 */
export function ElectricityOverview({
  meters,
  periods,
  data,
  limits,
  units,
  nameOf,
  checks,
  live,
  liveControlFor,
  cycleDays,
  nearUnits,
  action,
  today,
  canEdit,
}: {
  meters: ElectricityMeter[];
  periods: Period[];
  data: Map<string, MeterData>;
  limits: LimitsResult;
  units: LimitUnits;
  nameOf: (id: string) => string;
  checks: Map<string, LastChecked>;
  live: LiveMeter | null;
  /** The quiet live switch on an idle meter's wire (C131, C218). */
  liveControlFor?: (id: string) => ReactNode;
  cycleDays: number;
  /** Units left at which a meter starts to warm. */
  nearUnits: number;
  /** "Read the meters", under the meters (C222). */
  action?: ReactNode;
  today: string;
  canEdit: boolean;
}) {
  const needed = limits.advice ? adviceFor(limits.meters, live?.meterId ?? null) : null;
  const advice = adviceLine(needed, limits, nameOf, units);
  const nudge = checkNudge(meters.map((m) => ({ name: m.name, check: checks.get(m.id)! })));
  const many = meters.length > 1;
  const limitOf = (id: string) => limits.meters.find((l) => l.id === id)!;

  const top = (
    <>
      <section aria-label="The meters" data-no-gesture className={`-m-1 flex snap-x snap-mandatory gap-3 overflow-x-auto p-1 [scrollbar-width:none] md:m-0 md:grid md:overflow-visible md:p-0 ${many ? "md:grid-cols-2 md:gap-5" : ""}`}>
        {meters.map((m) => {
          const limit = limitOf(m.id);
          return (
            <div key={m.id} className={`shrink-0 snap-start md:w-auto ${many ? "w-[84%]" : "w-full"}`}>
              <DrawnMeter
                name={m.name}
                used={limit.known ? limit.used : null}
                left={limit.known ? limit.left : null}
                reading={data.get(m.id)!.readingRows[0]?.value ?? null}
                live={live ? live.meterId === m.id : null}
                nearUnits={nearUnits}
                wireControl={liveControlFor?.(m.id)}
                large
                beside={meters.filter((o) => o.id !== m.id).map((o) => o.name)}
              />
            </div>
          );
        })}
      </section>

      {action}

      {advice ? (
        <Note tone={needed?.kind === "over" ? "over" : "near"} role={needed?.kind === "over" ? "alert" : "status"}>
          {advice}
        </Note>
      ) : null}
      {nudge ? <Note tone="near">{nudge}</Note> : null}
    </>
  );

  return (
    <ElectricityHistory
      top={top}
      periods={periods}
      meters={meters.map((m) => ({ id: m.id, name: m.name }))}
      liveId={live?.meterId ?? null}
      low={units.low * 100}
      high={units.high * 100}
      cycleDays={cycleDays}
      chartOrder={[...meters].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime() || a.name.localeCompare(b.name)).map((m) => m.id)}
      nearUnits={nearUnits}
      today={today}
      canEdit={canEdit}
    />
  );
}
