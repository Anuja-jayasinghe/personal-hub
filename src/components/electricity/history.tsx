"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useActionState, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { HoldButton } from "@/components/shared/hold-button";
import { HOLD_SECONDS } from "@/components/shared/hold";
import { SheetPanel } from "@/components/shared/sheet-button";
import { SubmitButton } from "@/components/shared/submit-button";
import { useKeepValuesOnError } from "@/components/shared/use-keep-values-on-error";
import { useUndoToast } from "@/components/shared/undo-toast";
import { Input } from "@/components/ui/input";
import { deleteReadingRow, restoreReadings, updateReadingRow, type DeletedReading } from "@/features/electricity/actions";
import type { Period, PeriodRow } from "@/features/electricity/periods";
import { kwhParts } from "@/features/electricity/overview";
import { initialActionState } from "@/features/shared/types";
import { daysBetween, addDays, dayMonthIn } from "@/lib/dates";

export type HistoryMeter = { id: string; name: string };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const short = (month: string) => MONTHS[Number(month.slice(5, 7)) - 1];
/** Meters are told apart by shade; heat is kept for the limit. */
const SHADES = ["var(--foreground)", "#6E6E6E", "#A8A8A8", "#4A4A4A"];
const units = (hundredths: number) => Math.round(hundredths / 100);
const whole = (hundredths: number) => kwhParts(hundredths).value.replace(/,/g, "");

function Stepper({ pick, last, move, children }: { pick: number; last: number; move: (by: number) => void; children: ReactNode }) {
  const arrow = (by: number, label: string, off: boolean, icon: ReactNode) => (
    <button type="button" aria-label={label} disabled={off} onClick={() => move(by)} className="hit-44 flex h-8 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-25">
      {icon}
    </button>
  );
  return (
    <span className="flex items-center gap-1">
      {arrow(-1, "Older bill month", pick === 0, <ChevronLeft aria-hidden className="size-4" />)}
      {children}
      {arrow(1, "Newer bill month", pick === last, <ChevronRight aria-hidden className="size-4" />)}
    </span>
  );
}

/** Units used through the picked bill month, a line per meter against the two limits. Swipe for another month (C230). */
function Chart({ period, meters, liveId, low, high, cycleDays, today, move }: { liveId: string | null; period: Period; meters: HistoryMeter[]; low: number; high: number; cycleDays: number; today: string; move: (by: number) => void }) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const lines = meters.map((m, i) => ({ ...m, shade: SHADES[i % SHADES.length], points: period.points[m.id] ?? [] })).filter((l) => l.points.length > 1);
  if (!period.open || lines.length === 0) return <p className="flex min-h-40 items-center justify-center text-sm text-muted-foreground">Nothing to draw for this month yet.</p>;
  const open = period.open;
  const end = period.close ?? (daysBetween(open, today) > cycleDays ? today : addDays(open, cycleDays));
  const span = Math.max(1, daysBetween(open, end));
  const top = Math.max(high / 0.85, ...lines.flatMap((l) => l.points.map((p) => p.used)));
  const x = (date: string) => Math.round((6 + (daysBetween(open, date) / span) * 488) * 10) / 10;
  const y = (used: number) => Math.round((190 - (used / top) * 170) * 10) / 10;
  const label = lines.map((l) => `${l.name} ${units(l.points.at(-1)!.used)} units`).join(", ");
  return (
    <svg
      viewBox="0 0 530 214"
      role="img"
      aria-label={`Units used since ${dayMonthIn(open, today)}: ${label}.`}
      data-no-gesture
      className="w-full touch-pan-y select-none"
      onPointerDown={(e) => (start.current = { x: e.clientX, y: e.clientY })}
      onPointerUp={(e) => {
        const d = start.current;
        start.current = null;
        if (!d) return;
        const dx = e.clientX - d.x;
        // Pull the older month in from the left, the newer one from the right.
        if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(e.clientY - d.y) * 1.5) move(dx > 0 ? -1 : 1);
      }}
    >
      {[low, high].map((limit, i) => (
        <g key={limit}>
          <line x1={6} x2={494} y1={y(limit)} y2={y(limit)} stroke={i ? "var(--destructive)" : "var(--status-soon)"} strokeDasharray="2 4" opacity={0.8} />
          <text x={500} y={y(limit) + 3} fontSize={11} className="fill-muted-foreground font-mono">
            {limit / 100}
          </text>
        </g>
      ))}
      <line x1={6} x2={494} y1={y(0)} y2={y(0)} stroke="var(--border)" />
      {lines.map((l) => (
        <g key={l.id}>
          {/* The live meter's pace to the end of the running cycle. */}
          {period.running && l.id === liveId && daysBetween(open, l.points.at(-1)!.date) > 0 ? (
            <line
              x1={x(l.points.at(-1)!.date)}
              y1={y(l.points.at(-1)!.used)}
              x2={x(end)}
              y2={y(Math.min(top, (l.points.at(-1)!.used * span) / daysBetween(open, l.points.at(-1)!.date)))}
              stroke={l.shade}
              strokeWidth={2}
              strokeDasharray="5 5"
              opacity={0.6}
            />
          ) : null}
          <polyline points={l.points.map((p) => `${x(p.date)},${y(p.used)}`).join(" ")} fill="none" stroke={l.shade} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
          {l.points.map((p, i) => (
            <circle key={`${p.date}:${i}`} cx={x(p.date)} cy={y(p.used)} r={i === l.points.length - 1 ? 4.5 : 2.5} fill={l.shade}>
              <title>{`${l.name}, ${dayMonthIn(p.date, today)}: ${units(p.used)} units used`}</title>
            </circle>
          ))}
        </g>
      ))}
      <text x={6} y={208} fontSize={11} className="fill-muted-foreground font-mono">
        {dayMonthIn(open, today)}
      </text>
      <text x={494} y={208} fontSize={11} textAnchor="end" className="fill-muted-foreground font-mono">
        {period.close ? dayMonthIn(period.close, today) : dayMonthIn(end, today)}
      </text>
    </svg>
  );
}

/** Both meters' figures for one day, in one sheet (C350): change them, or hold to delete them. */
function EditReading({ row, meters, today, onDone }: { row: PeriodRow; meters: HistoryMeter[]; today: string; onDone: () => void }) {
  const [state, action] = useActionState(updateReadingRow, initialActionState);
  const { formRef, onSubmit } = useKeepValuesOnError(state);
  const [deleting, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const showUndo = useUndoToast();
  const edited = meters.flatMap((m) => (row.cells[m.id]?.id ? [{ ...m, cell: row.cells[m.id] }] : []));
  const [replaced, setReplaced] = useState<Record<string, boolean>>(() => Object.fromEntries(edited.map((e) => [e.cell.id!, e.cell.replacedFinal !== null])));

  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);

  const bringBack = async (deleted: DeletedReading[]) => {
    const res = await restoreReadings(deleted);
    // Keep the offer if it failed, with the reason.
    if (!res.ok) showUndo(res.error ?? "Could not bring it back.", () => bringBack(deleted));
  };

  const remove = () =>
    startTransition(async () => {
      const fd = new FormData();
      for (const e of edited) fd.append("id", e.cell.id!);
      const res = await deleteReadingRow(fd);
      if (!res.ok || !res.deleted) {
        setError(res.error ?? "Could not delete it.");
        return;
      }
      const deleted = res.deleted;
      onDone();
      showUndo(`Reading of ${dayMonthIn(row.date, today)} deleted.`, () => bringBack(deleted));
    });

  return (
    <div className="flex flex-col gap-3">
      <form ref={formRef} action={action} onSubmit={onSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted-foreground">Date</span>
          <Input type="date" name="readingDate" required max={today} defaultValue={row.date} className="h-11" />
        </label>
        {edited.map((e) => (
          <div key={e.cell.id} className="flex flex-col gap-2">
            <input type="hidden" name="id" value={e.cell.id!} />
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{e.name}, kWh</span>
              <Input name={`value:${e.cell.id}`} inputMode="numeric" autoComplete="off" maxLength={6} required defaultValue={whole(e.cell.value)} className="h-14 font-mono text-2xl font-semibold tabular-nums" />
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" name={`replaced:${e.cell.id}`} checked={replaced[e.cell.id!] ?? false} onChange={(ev) => setReplaced((v) => ({ ...v, [e.cell.id!]: ev.target.checked }))} className="size-4" />
              Meter replaced
            </label>
            {replaced[e.cell.id!] ? (
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-muted-foreground">Old meter&apos;s final reading</span>
                <Input name={`replacedFinal:${e.cell.id}`} inputMode="numeric" autoComplete="off" maxLength={6} required defaultValue={e.cell.replacedFinal === null ? "" : whole(e.cell.replacedFinal)} className="h-11 max-w-40 font-mono tabular-nums" />
              </label>
            ) : null}
          </div>
        ))}
        {state.error || error ? (
          <p role="alert" className="text-sm text-destructive">
            {state.error || error}
          </p>
        ) : null}
        <SubmitButton pendingLabel="Saving…" size="lg" className="w-full">
          Save
        </SubmitButton>
      </form>
      <HoldButton label="Hold to delete" seconds={HOLD_SECONDS.undoable} onDone={remove} disabled={deleting} />
    </div>
  );
}

/**
 * Everything on the Electricity page under the meters' figures, by bill month (C230 to C240): the meters stay
 * on today, and one pick moves the chart, the bill months and the readings together. Phone order: meters,
 * chart, bill months, readings (C232). Wide: readings beside the meters, the rest under them (C231).
 */
export function ElectricityHistory({
  top,
  periods,
  meters,
  liveId,
  low,
  high,
  cycleDays,
  today,
  canEdit,
}: {
  top: ReactNode;
  periods: Period[];
  meters: HistoryMeter[];
  liveId: string | null;
  /** The two limits, hundredths. */
  low: number;
  high: number;
  cycleDays: number;
  today: string;
  canEdit: boolean;
}) {
  const last = periods.length - 1;
  // Counted back from the newest, so a new bill keeps "now" picked.
  const [back, setBack] = useState(0);
  const [editing, setEditing] = useState<PeriodRow | null>(null);
  const pick = Math.max(0, last - back);
  const period = periods[pick];
  const move = (by: number) => setBack(last - Math.max(0, Math.min(last, pick + by)));
  const max = Math.max(1, ...periods.flatMap((p) => meters.map((m) => p.used[m.id] ?? 0)));
  const from = Math.max(0, Math.min(pick - 3, periods.length - 7));
  const shown = periods.slice(from, from + 7);
  const usedLine = meters.map((m) => `${m.name} ${period.used[m.id] === null || period.used[m.id] === undefined ? "–" : units(period.used[m.id]!)}`).join(" · ");
  const range = period.open ? `${dayMonthIn(period.open, today)} – ${period.close ? dayMonthIn(period.close, today) : "today"}` : period.close ? `Up to ${dayMonthIn(period.close, today)}` : "All readings";
  const columns = { gridTemplateColumns: `4.5rem repeat(${meters.length}, minmax(0, 1fr))` };
  const billDay = period.open && meters.some((m) => period.bill[m.id] !== null) ? period.open : null;

  return (
    <div className="grid grid-cols-1 gap-3 md:gap-5 xl:grid-cols-3">
      <div className="flex min-w-0 flex-col gap-3 md:gap-5 xl:col-span-2 xl:col-start-1 xl:row-start-1">{top}</div>

      <section aria-label="This cycle" className="flex min-w-0 flex-col gap-2 rounded-2xl border bg-card p-4 xl:col-start-1 xl:row-start-2">
        <Stepper pick={pick} last={last} move={move}>
          <span aria-live="polite" className="min-w-40 text-center text-sm font-semibold">
            {range}
          </span>
        </Stepper>
        <p className="flex flex-wrap gap-x-4 text-xs text-muted-foreground">
          {meters.map((m, i) => (
            <span key={m.id} className="flex items-center gap-1.5">
              <span aria-hidden className="h-[3px] w-3.5 rounded-full" style={{ background: SHADES[i % SHADES.length] }} />
              {m.name}
            </span>
          ))}
        </p>
        <Chart period={period} meters={meters} liveId={liveId} low={low} high={high} cycleDays={cycleDays} today={today} move={move} />
      </section>

      <section aria-label="Bill months" className="flex min-w-0 flex-col gap-3 rounded-2xl border bg-card p-4 xl:col-span-2 xl:col-start-2 xl:row-start-2">
        <Stepper pick={pick} last={last} move={move}>
          <h2 className="min-w-28 text-center text-sm font-semibold">Bill months</h2>
        </Stepper>
        <p aria-live="polite" className="font-mono text-xs text-muted-foreground">
          {short(period.month)}
          {period.running ? " so far" : ""} · {usedLine}
        </p>
        <div className="flex min-h-40 flex-1 items-stretch gap-0.5">
          {shown.map((p, i) => (
            <button
              key={`${p.month}:${from + i}`}
              type="button"
              aria-label={`${short(p.month)} ${p.month.slice(0, 4)} bill`}
              aria-pressed={from + i === pick}
              onClick={() => setBack(last - from - i)}
              className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1.5 rounded-xl py-1 font-mono text-[11px] opacity-45 outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-secondary aria-pressed:opacity-100"
            >
              <span aria-hidden className="flex h-32 items-end gap-[3px]">
                {meters.map((m, k) => (
                  <span key={m.id} className="w-2.5 rounded-t" style={{ height: `${((p.used[m.id] ?? 0) / max) * 100}%`, background: SHADES[k % SHADES.length] }} />
                ))}
              </span>
              {short(p.month)}
            </button>
          ))}
        </div>
      </section>

      <section aria-label="Readings" className="flex min-w-0 flex-col self-start rounded-2xl border bg-card px-4 pt-3 pb-1 xl:col-start-3 xl:row-start-1">
        <Stepper pick={pick} last={last} move={move}>
          <h2 className="min-w-32 text-center text-sm font-semibold">Readings · {short(period.month)}</h2>
        </Stepper>
        <div className="grid gap-2.5 pt-2 pb-1.5 text-xs text-muted-foreground" style={columns}>
          <span />
          {meters.map((m) => (
            <span key={m.id} className="truncate pr-10 text-right">
              {m.name}
            </span>
          ))}
        </div>
        {billDay ? (
          <div role="group" aria-label={`Bill on ${dayMonthIn(billDay, today)}`} className="grid min-h-10 items-center gap-2.5 border-t font-mono font-medium text-[#8AB8FF]" style={columns}>
            <span className="text-sm leading-tight">
              {dayMonthIn(billDay, today)}
              <span className="block text-[11px]">BILL</span>
            </span>
            {meters.map((m) => (
              <span key={m.id} className="pr-10 text-right text-[17px] tabular-nums">
                {period.bill[m.id] === null || period.bill[m.id] === undefined ? "–" : whole(period.bill[m.id]!)}
              </span>
            ))}
          </div>
        ) : null}
        {period.rows.length === 0 ? <p className="border-t py-3 text-sm text-muted-foreground">No readings in this bill month yet.</p> : null}
        <ul>
          {period.rows.map((row) => {
            const editable = canEdit && meters.some((m) => row.cells[m.id]?.id);
            const cells = (
              <>
                <span className="text-left font-mono text-[13px] text-muted-foreground">{row.date === today ? "Today" : dayMonthIn(row.date, today)}</span>
                {meters.map((m) => {
                  const c = row.cells[m.id];
                  return (
                    <span key={m.id} className="flex items-baseline justify-end gap-1.5 font-mono tabular-nums">
                      <span className="text-[15px] font-medium">{c ? whole(c.value) : ""}</span>
                      <span className="w-9 shrink-0 text-left text-[11px] text-muted-foreground">{c && c.delta !== null ? `+${whole(c.delta)}` : ""}</span>
                    </span>
                  );
                })}
              </>
            );
            return (
              <li key={row.key} className="border-t">
                {editable ? (
                  <button type="button" onClick={() => setEditing(row)} aria-label={`Change the reading of ${dayMonthIn(row.date, today)}`} className="grid min-h-11 w-full items-center gap-2.5 rounded-md outline-none hover:bg-secondary/60 focus-visible:ring-2 focus-visible:ring-ring" style={columns}>
                    {cells}
                  </button>
                ) : (
                  <div className="grid min-h-11 items-center gap-2.5" style={columns}>
                    {cells}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <SheetPanel open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} title={editing ? `Reading, ${dayMonthIn(editing.date, today)}` : "Reading"} crumb="/ Electricity / Reading">
        {editing ? <EditReading key={editing.key} row={editing} meters={meters} today={today} onDone={() => setEditing(null)} /> : null}
      </SheetPanel>
    </div>
  );
}
