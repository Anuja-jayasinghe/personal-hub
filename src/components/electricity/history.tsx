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
import { meterStage, type MeterStage } from "@/features/electricity/wheels";
import { initialActionState } from "@/features/shared/types";
import { daysBetween, addDays, dayMonthIn } from "@/lib/dates";

export type HistoryMeter = { id: string; name: string };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const short = (month: string) => MONTHS[Number(month.slice(5, 7)) - 1];
/** In the bars, meters are told apart by shade; in the chart by line, where colour says how near the limit is (C358). */
const SHADES = ["var(--foreground)", "#5A5A5A", "#A8A8A8", "#3A3A3A"];
const OUTLINES = ["var(--foreground)", "#8A8A8A", "#A8A8A8", "#6E6E6E"];
const DASHES = [undefined, "2 5", "9 5", "9 5 2 5"];
const HEAT: Record<MeterStage, string> = { cool: "var(--foreground)", near: "var(--status-soon)", over: "var(--destructive)" };
const units = (hundredths: number) => Math.round(hundredths / 100);
const whole = (hundredths: number) => kwhParts(hundredths).value.replace(/,/g, "");

/** An arrow either side of the title (C235). The title keeps a steady width, so the right arrow stays put while stepping. */
function Stepper({ pick, last, move, children }: { pick: number; last: number; move: (by: number) => void; children: ReactNode }) {
  const arrow = (by: number, label: string, off: boolean, icon: ReactNode) => (
    <button type="button" aria-label={label} disabled={off} onClick={() => move(by)} className="hit-44 -my-2 flex h-8 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-25">
      {icon}
    </button>
  );
  return (
    <span className="-ml-[0.4375rem] flex items-center gap-0.5 self-start">
      {arrow(-1, "Older bill month", pick === 0, <ChevronLeft aria-hidden className="size-4" strokeWidth={2.4} />)}
      {children}
      {arrow(1, "Newer bill month", pick === last, <ChevronRight aria-hidden className="size-4" strokeWidth={2.4} />)}
    </span>
  );
}

type Line = HistoryMeter & { dash?: string; heat: string; points: { date: string; used: number }[] };

/** The key to the chart's lines, drawn as the lines are. */
function Legend({ lines }: { lines: Line[] }) {
  return (
    <span className="flex min-w-0 flex-wrap gap-x-3 gap-y-1 text-[0.6875rem] text-muted-foreground">
      {lines.map((l) => (
        <span key={l.id} className="flex items-center gap-[0.3125rem]">
          <svg width="1.25rem" height="0.375rem" viewBox="0 0 20 6" aria-hidden>
            <path d="M1 3H19" stroke={l.heat} strokeWidth={2} strokeLinecap="round" strokeDasharray={l.dash} />
          </svg>
          {l.name}
        </span>
      ))}
    </span>
  );
}

/**
 * Beside each other on a wide screen, the two charts grow so the page ends level with the menu (C410). On a screen
 * too short for that the page scrolls and they keep a good height; a tall one lets them give a little to fit.
 */
const FILLS = "xl:h-auto xl:min-h-[17.5rem] xl:flex-1 xl:[@media(min-height:58rem)]:min-h-[14rem]";

/**
 * Units used through the picked bill month, a line per meter against the two limits. The lines stretch with
 * the card; the dots and labels are laid over them, so they keep their size on any screen.
 */
function Chart({ period, lines, liveId, low, high, cycleDays, today }: { period: Period; lines: Line[]; liveId: string | null; low: number; high: number; cycleDays: number; today: string }) {
  const drawn = lines.filter((l) => l.points.length > 1);
  if (!period.open || drawn.length === 0) return <p className={`flex h-40 items-center justify-center text-sm text-muted-foreground md:h-[15.625rem] ${FILLS}`}>Nothing to draw for this month yet.</p>;
  const open = period.open;
  const end = period.close ?? (daysBetween(open, today) > cycleDays ? today : addDays(open, cycleDays));
  const span = Math.max(1, daysBetween(open, end));
  const top = Math.max(high / 0.9, ...drawn.flatMap((l) => l.points.map((p) => p.used)));
  // Per cent of the drawing, which leaves a little room for the dots at every edge.
  const at = (day: number) => Math.round((1 + (day / span) * 97) * 100) / 100;
  const x = (date: string) => at(daysBetween(open, date));
  const y = (used: number) => Math.round((97 - (used / top) * 93) * 100) / 100;
  const label = drawn.map((l) => `${l.name} ${units(l.points.at(-1)!.used)} units`).join(", ");

  // The live meter's pace so far, carried on to the end of the running cycle or the top of the chart.
  const live = period.running ? drawn.find((l) => l.id === liveId) : undefined;
  const last = live?.points.at(-1);
  const days = last ? daysBetween(open, last.date) : 0;
  const reach = last && days > 0 && last.used > 0 ? Math.min(span, (top / last.used) * days) : 0;

  return (
    <div role="img" aria-label={`Units used since ${dayMonthIn(open, today)}: ${label}. Limits ${low / 100} and ${high / 100}. Up to ${dayMonthIn(end, today)}.`} className={`relative h-40 md:h-[15.625rem] ${FILLS}`}>
      <div className="absolute inset-y-0 right-[1.625rem] left-0">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="size-full overflow-visible">
          {[low, high].map((limit) => (
            <line key={limit} x1={0} x2={100} y1={y(limit)} y2={y(limit)} stroke="var(--input)" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />
          ))}
          {live && last && reach > days ? (
            <line x1={x(last.date)} y1={y(last.used)} x2={at(reach)} y2={y((last.used * reach) / days)} stroke={live.heat} strokeWidth={1.4} strokeDasharray="6 5" opacity={0.6} vectorEffect="non-scaling-stroke" />
          ) : null}
          {drawn.map((l) => (
            <polyline key={l.id} points={l.points.map((p) => `${x(p.date)},${y(p.used)}`).join(" ")} fill="none" stroke={l.heat} strokeWidth={2.2} strokeDasharray={l.dash} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        {drawn.flatMap((l) =>
          l.points.map((p, i) => (
            // Every reading can be pointed at; only the newest is marked, on the live meter while the month runs.
            <span key={`${l.id}:${p.date}:${i}`} title={`${l.name}, ${dayMonthIn(p.date, today)}: ${units(p.used)} units used`} className="absolute flex size-4 -translate-1/2 items-center justify-center" style={{ left: `${x(p.date)}%`, top: `${y(p.used)}%` }}>
              {i === l.points.length - 1 && (!live || l === live) ? <span className="size-2 rounded-full" style={{ background: l.heat }} /> : null}
            </span>
          )),
        )}
      </div>
      {[low, high].map((limit) => (
        <span key={limit} aria-hidden className="absolute right-0 -translate-y-1/2 font-mono text-[0.6875rem] leading-none text-muted-foreground" style={{ top: `${y(limit)}%` }}>
          {limit / 100}
        </span>
      ))}
    </div>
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
  left,
  nearUnits,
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
  /** Per meter: units left to its limit now, hundredths; null until known. */
  left: Record<string, number | null>;
  /** Units left at which a meter changes colour. */
  nearUnits: number;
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
  const max = Math.max(high, 1, ...periods.flatMap((p) => meters.map((m) => p.used[m.id] ?? 0)));
  const from = Math.max(0, Math.min(pick - 3, periods.length - 7));
  const shown = periods.slice(from, from + 7);
  const usedLine = meters.map((m) => `${m.name} ${period.used[m.id] === null || period.used[m.id] === undefined ? "–" : units(period.used[m.id]!)}`).join(" · ");
  const range = period.open ? `${dayMonthIn(period.open, today)} – ${period.close ? dayMonthIn(period.close, today) : "today"}` : period.close ? `Up to ${dayMonthIn(period.close, today)}` : "All readings";
  const columns = { gridTemplateColumns: `4rem repeat(${meters.length}, minmax(0, 1fr))` };
  // The running month is coloured as its meter is; a past one by the limit it was heading for.
  const leftIn = (id: string) => {
    if (period.running) return left[id] ?? null;
    const used = period.used[id] ?? null;
    return used === null ? null : (used > low ? high : low) - used;
  };
  const lines: Line[] = meters.map((m, i) => ({ ...m, dash: DASHES[i % DASHES.length], heat: HEAT[meterStage(leftIn(m.id), nearUnits)], points: period.points[m.id] ?? [] }));
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const billDay = period.open && meters.some((m) => period.bill[m.id] !== null) ? period.open : null;

  return (
    <div className="grid grid-cols-1 gap-3 md:gap-5 xl:flex-1 xl:grid-cols-6 xl:grid-rows-[auto_1fr]">
      <div className="flex min-w-0 flex-col gap-3 md:gap-5 xl:col-span-4 xl:row-start-1">{top}</div>

      {/* Swipe for another month (C230). */}
      <section
        aria-label="This cycle"
        data-no-gesture
        className="flex min-w-0 touch-pan-y flex-col gap-2.5 rounded-2xl border bg-card px-4 py-3.5 select-none xl:col-span-3 xl:row-start-2"
        onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY })}
        onPointerUp={(e) => {
          const d = swipe.current;
          swipe.current = null;
          if (!d) return;
          const dx = e.clientX - d.x;
          // Pull the older month in from the left, the newer one from the right.
          if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(e.clientY - d.y) * 1.5) move(dx > 0 ? -1 : 1);
        }}
      >
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <Stepper pick={pick} last={last} move={move}>
            <span aria-live="polite" className="min-w-[7.125rem] text-center text-sm font-semibold whitespace-nowrap">
              {range}
            </span>
          </Stepper>
          <Legend lines={lines} />
        </div>
        <Chart period={period} lines={lines} liveId={liveId} low={low} high={high} cycleDays={cycleDays} today={today} />
      </section>

      <section aria-label="Bill months" className="flex min-w-0 flex-col gap-2.5 rounded-2xl border bg-card px-3 pt-3.5 pb-2.5 xl:col-span-3 xl:row-start-2">
        <div className="flex flex-col gap-2 px-1 md:flex-row md:items-center md:justify-between">
          <Stepper pick={pick} last={last} move={move}>
            <h2 className="min-w-20 text-center text-sm font-semibold whitespace-nowrap">Bill months</h2>
          </Stepper>
          <p aria-live="polite" className="min-w-0 font-mono text-xs text-muted-foreground">
            {short(period.month)}
            {period.running ? " so far" : ""} · {usedLine}
          </p>
        </div>
        <div className="flex flex-1 items-stretch gap-0.5">
          {shown.map((p, i) => (
            <button
              key={`${p.month}:${from + i}`}
              type="button"
              aria-label={`${short(p.month)} ${p.month.slice(0, 4)} bill`}
              aria-pressed={from + i === pick}
              onClick={() => setBack(last - from - i)}
              className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1.5 rounded-xl pt-1.5 pb-1 font-mono text-[0.6875rem] text-foreground/45 outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-secondary aria-pressed:text-foreground"
            >
              <span aria-hidden className={`relative h-24 w-full md:h-[13.75rem] xl:h-auto xl:flex-1 ${from + i === pick ? "" : "opacity-45"}`}>
                <span className="absolute inset-0 flex items-end justify-center gap-[0.1875rem]">
                {meters.map((m, k) => (
                  // The month still running is an outline: it is not a bill yet.
                  <span
                    key={m.id}
                    className={`w-[0.6875rem] rounded-t-[0.25rem] ${p.running ? "border-[1.5px] border-b-0 border-dashed" : "rounded-b-[1px]"}`}
                    style={{ height: `${((p.used[m.id] ?? 0) / max) * 100}%`, ...(p.running ? { borderColor: OUTLINES[k % OUTLINES.length] } : { background: SHADES[k % SHADES.length] }) }}
                  />
                ))}
                </span>
              </span>
              {short(p.month)}
            </button>
          ))}
        </div>
      </section>

      {/* Beside the meters it starts level with their squares, 35.4/330 of a meter's width down (C409). One meter's column is always wider than the meter. */}
      <section
        aria-label="Readings"
        className={`flex min-w-0 flex-col rounded-2xl border bg-card px-4 pt-3.5 pb-1 xl:col-span-2 xl:col-start-5 xl:row-start-1 ${meters.length > 1 ? "xl:mt-[min(3.3255rem,10.727%)]" : "xl:mt-[3.3255rem]"}`}
      >
        <Stepper pick={pick} last={last} move={move}>
          <h2 className="min-w-[6.75rem] text-center text-sm font-semibold whitespace-nowrap">Readings · {short(period.month)}</h2>
        </Stepper>
        <div className="grid gap-2.5 pt-2.5 pb-1.5 text-xs text-muted-foreground" style={columns}>
          <span />
          {meters.map((m) => (
            <span key={m.id} className="truncate pr-[2.625rem] text-right">
              {m.name}
            </span>
          ))}
        </div>
        {billDay ? (
          <div role="group" aria-label={`Bill on ${dayMonthIn(billDay, today)}`} className="grid min-h-[3.25rem] items-center gap-2.5 border-t font-mono md:pointer-fine:min-h-[2.3125rem] font-medium text-[#8AB8FF]" style={columns}>
            <span className="text-sm leading-[1.1]">
              {dayMonthIn(billDay, today)}
              <span className="block text-[0.6875rem]">BILL</span>
            </span>
            {meters.map((m) => (
              <span key={m.id} className="pr-[2.625rem] text-right text-[1.0625rem] tabular-nums">
                {period.bill[m.id] === null || period.bill[m.id] === undefined ? "–" : whole(period.bill[m.id]!)}
              </span>
            ))}
          </div>
        ) : null}
        {period.rows.length === 0 ? <p className="border-t py-3 text-sm text-muted-foreground">No readings in this bill month yet.</p> : null}
        {/* Beside the meters the card keeps their height: the readings scroll in it, under the bill's row (C412). */}
        <div className="xl:relative xl:min-h-12 xl:flex-1">
          <ul key={period.month} aria-label="Readings, newest first" tabIndex={canEdit ? undefined : 0} className="hub-scroll-fade outline-none focus-visible:ring-2 focus-visible:ring-ring xl:absolute xl:inset-0 xl:overflow-y-auto xl:[scrollbar-width:none]">
            {period.rows.map((row) => {
              const editable = canEdit && meters.some((m) => row.cells[m.id]?.id);
              const cells = (
                <>
                  <span className="text-left text-[0.8125rem] text-muted-foreground">{row.date === today ? "Today" : dayMonthIn(row.date, today)}</span>
                  {meters.map((m) => {
                    const c = row.cells[m.id];
                    return (
                      <span key={m.id} className="flex items-baseline justify-end gap-2 font-mono tabular-nums">
                        <span className="text-[0.9375rem]">{c ? whole(c.value) : ""}</span>
                        <span className="w-[2.125rem] shrink-0 text-right text-[0.6875rem] text-muted-foreground">{c && c.delta !== null ? `+${whole(c.delta)}` : ""}</span>
                      </span>
                    );
                  })}
                </>
              );
              return (
                <li key={row.key} className="border-t">
                  {editable ? (
                    <button type="button" onClick={() => setEditing(row)} aria-label={`Change the reading of ${dayMonthIn(row.date, today)}`} className="grid min-h-12 w-full items-center gap-2.5 rounded-md md:pointer-fine:min-h-8 outline-none hover:bg-secondary/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset" style={columns}>
                      {cells}
                    </button>
                  ) : (
                    <div className="grid min-h-12 items-center gap-2.5 md:pointer-fine:min-h-8" style={columns}>
                      {cells}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <SheetPanel open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} title={editing ? `Reading, ${dayMonthIn(editing.date, today)}` : "Reading"} crumb="/ Electricity / Reading">
        {editing ? <EditReading key={editing.key} row={editing} meters={meters} today={today} onDone={() => setEditing(null)} /> : null}
      </SheetPanel>
    </div>
  );
}
