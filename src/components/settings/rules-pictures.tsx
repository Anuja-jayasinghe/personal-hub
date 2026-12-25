import type { SlabInput } from "@/features/settings/rules";
import { addDays, dayMonth } from "@/lib/dates";

/** The pictures beside the rules (C462): what the numbers do, following every tap. No figure of the house is in them. */

const move = "motion-safe:transition-all motion-safe:duration-[420ms] motion-safe:ease-[cubic-bezier(.2,.8,.2,1)]";
const card = "flex flex-col rounded-2xl border bg-card p-5";

function Limit({ units, near, top, name, says }: { units: number; near: number; top: number; name: string; says: string }) {
  const share = (n: number) => `${(Math.min(n, top) / top) * 100}%`;
  const warnAt = Math.max(0, units - near);
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1">
      <div className="relative mb-1.5 h-52 w-full overflow-hidden rounded-xl border bg-black">
        <i className={`absolute inset-x-0 bottom-0 bg-white/8 ${move}`} style={{ height: share(warnAt) }} />
        <i className={`absolute inset-x-0 bg-status-soon/30 ${move}`} style={{ bottom: share(warnAt), height: share(units - warnAt) }} />
        <i className={`absolute inset-x-0 border-t border-foreground ${move}`} style={{ bottom: share(units) }} />
        <b className={`absolute left-3 font-mono text-xs font-medium tabular-nums ${move}`} style={{ bottom: `calc(${share(units)} + 0.375rem)` }}>
          {units}
        </b>
        <span className={`absolute right-3 font-mono text-[0.625rem] text-status-soon tabular-nums ${move}`} style={{ bottom: `calc(${share(warnAt)} - 1.25rem)` }}>
          warns at {warnAt}
        </span>
      </div>
      <span className="text-[0.8125rem] font-medium">{name}</span>
      <span className="text-center text-xs text-muted-foreground">{says}</span>
    </div>
  );
}

/** The two limits as filling columns, and the cycle with its readings. */
export function SlabPicture({ rules }: { rules: SlabInput }) {
  const { lowUnits: low, highUnits: high, nearUnits: near, checkEveryDays: every, billingCycleDays: cycle } = rules;
  const top = Math.max(low, high) * 1.16;
  const reads = Math.floor(cycle / every);
  return (
    <div className={`${card} gap-5`}>
      <div className="flex gap-4">
        <Limit units={low} near={near} top={top} name="One meter" says={`stays at or under ${low}`} />
        <Limit units={high} near={near} top={top} name="The other" says={`may run up to ${high}`} />
      </div>
      <p className="text-[0.8125rem] leading-relaxed text-muted-foreground">
        The first meter to pass <span className="font-semibold text-foreground">{low}</span> becomes the high one.
      </p>
      <div className="flex flex-col gap-2.5 border-t border-raised pt-4">
        <span aria-hidden className="flex h-4 items-end gap-[0.1875rem]">
          {Array.from({ length: cycle }, (_, i) => (
            <i key={i} className={`flex-1 rounded-full ${(i + 1) % every === 0 ? "h-4 bg-foreground" : "h-1.5 bg-[#23252A]"} ${move}`} />
          ))}
        </span>
        <span className="text-xs text-muted-foreground">
          {cycle} days between bills, {reads === 0 ? "no reading asked for" : reads === 1 ? "one reading asked for" : `a reading asked for ${reads} times`}
        </span>
      </div>
    </div>
  );
}

/** How far along the line a day stands: the last days get the most room. */
const along = (daysBefore: number) => (1 - Math.sqrt(daysBefore / 90)) * 100;

/**
 * From when to when something is flagged. Only the earliest picked day decides that (`computeReminders`), so that is
 * all this shows: the line is lit from it to the due date.
 */
export function DaysPicture({ picked, today }: { picked: readonly number[]; today: string }) {
  const first = Math.max(...picked, 0);
  const due = addDays(today, 100);
  const from = along(first);
  return (
    <div className={`${card} gap-1 px-6`}>
      <span className="text-sm font-medium">Insurance, due {dayMonth(due)}</span>
      <span className="text-[0.8125rem] text-muted-foreground">{first === 0 ? "On Home and under the bell on the day, until it is done." : `On Home and under the bell from ${dayMonth(addDays(due, -first))}, until it is done.`}</span>
      <div aria-hidden className="relative mt-10 mb-9 h-0.5 rounded-full bg-border">
        <i className={`absolute inset-y-0 right-0 rounded-full bg-foreground ${move}`} style={{ left: `${from}%` }} />
        <span className={`absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground ${move} ${first === 0 ? "opacity-0" : ""}`} style={{ left: `${from}%` }} />
        <span className={`absolute -top-7 font-mono text-[0.6875rem] whitespace-nowrap ${move} ${first < 3 ? "opacity-0" : ""} ${first === 90 ? "" : "-translate-x-1/2"}`} style={{ left: `${from}%` }}>
          {first} days
        </span>
        <span className={`absolute top-4 font-mono text-[0.625rem] whitespace-nowrap text-muted-foreground ${move} ${first < 7 ? "opacity-0" : ""} ${first === 90 ? "" : "-translate-x-1/2"}`} style={{ left: `${from}%` }}>
          {dayMonth(addDays(due, -first))}
        </span>
        <span className="absolute top-1/2 right-0 size-4 translate-x-1/2 -translate-y-1/2 rounded-full border-[0.1875rem] border-card bg-status-overdue" />
        <span className="absolute -top-7 right-0 font-mono text-[0.6875rem]">due</span>
        <span className="absolute top-4 right-0 font-mono text-[0.625rem] text-muted-foreground">{dayMonth(due)}</span>
      </div>
    </div>
  );
}
