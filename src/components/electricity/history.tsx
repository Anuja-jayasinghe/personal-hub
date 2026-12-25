"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useActionState, useCallback, useRef, useState, useTransition, type ReactNode } from "react";
import { CycleChart, MonthBars } from "@/components/electricity/charts";
import { HoldButton } from "@/components/shared/hold-button";
import { HOLD_SECONDS } from "@/components/shared/hold";
import { SheetPanel } from "@/components/shared/sheet-button";
import { SaveButton, type SavePhase } from "@/components/shared/save-button";
import { useUndoToast } from "@/components/shared/undo-toast";
import { Input } from "@/components/ui/input";
import { deleteReadingRow, restoreReadings, updateReadingRow, type DeletedReading } from "@/features/electricity/actions";
import type { Period, PeriodRow } from "@/features/electricity/periods";
import { kwhParts } from "@/features/electricity/overview";
import { chartEnd, shortNames } from "@/features/electricity/charts";
import { initialActionState } from "@/features/shared/types";
import { dayMonthIn } from "@/lib/dates";

export type HistoryMeter = { id: string; name: string };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const short = (month: string) => MONTHS[Number(month.slice(5, 7)) - 1];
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

/** Both meters' figures for one day, in one sheet (C350): change them, or hold to delete them. */
function EditReading({ row, meters, today, onDone }: { row: PeriodRow; meters: HistoryMeter[]; today: string; onDone: () => void }) {
  const [state, action, saving] = useActionState(updateReadingRow, initialActionState);
  const phase: SavePhase = saving ? "saving" : state.ok ? "saved" : "idle";
  const [deleting, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const showUndo = useUndoToast();
  // Held here, so the boxes keep what was typed while the button says "Saved", and after a save that failed.
  const [date, setDate] = useState(row.date);
  const stored = (meterId: string) => (row.cells[meterId]?.id ? whole(row.cells[meterId].value) : "");
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(meters.map((m) => [m.id, stored(m.id)])));
  // Nothing to save until something differs from what is stored (C425).
  const changed = date !== row.date || meters.some((m) => values[m.id].trim() !== stored(m.id));

  const bringBack = async (deleted: DeletedReading[]) => {
    const res = await restoreReadings(deleted);
    // Keep the offer if it failed, with the reason.
    if (!res.ok) showUndo(res.error ?? "Could not bring it back.", () => bringBack(deleted));
  };

  const remove = () =>
    startTransition(async () => {
      const fd = new FormData();
      for (const m of meters) if (row.cells[m.id]?.id) fd.append("id", row.cells[m.id].id!);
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
      <form action={action} onSubmit={(e) => phase !== "idle" && e.preventDefault()} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted-foreground">Date</span>
          <Input type="date" name="readingDate" required max={today} value={date} onChange={(e) => setDate(e.target.value)} className="h-11" />
        </label>
        {/* Always every meter (C422): one that was not read that day has an empty box, and may stay empty. */}
        {meters.map((m) => {
          const cell = row.cells[m.id];
          return (
            <label key={m.id} className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{m.name}, kWh</span>
              {cell?.id ? <input type="hidden" name="id" value={cell.id} /> : null}
              <Input
                name={cell?.id ? `value:${cell.id}` : `add:${m.id}`}
                inputMode="numeric"
                autoComplete="off"
                maxLength={6}
                required={Boolean(cell?.id)}
                placeholder={cell ? `${whole(cell.value)} on the bill` : "Not read that day"}
                value={values[m.id]}
                onChange={(e) => setValues((v) => ({ ...v, [m.id]: e.target.value }))}
                className="h-14 font-mono text-2xl font-semibold tabular-nums placeholder:font-sans placeholder:text-sm placeholder:font-normal"
              />
            </label>
          );
        })}
        {phase === "idle" && (state.error || error) ? (
          <p role="alert" className="text-sm text-destructive">
            {state.error || error}
          </p>
        ) : null}
        <SaveButton type="submit" phase={phase} disabled={deleting || !changed} onSaved={onDone}>
          Save
        </SaveButton>
      </form>
      <HoldButton label="Hold to delete" seconds={HOLD_SECONDS.undoable} onDone={remove} disabled={deleting || phase !== "idle"} />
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
  /** Units left at which a meter changes colour. */
  nearUnits: number;
  today: string;
  canEdit: boolean;
}) {
  const last = periods.length - 1;
  // Counted back from the newest, so a new bill keeps "now" picked.
  const [back, setBack] = useState(0);
  // The row stays while the form shrinks back into it, so the form is not emptied on its way out (C419).
  const [editing, setEditing] = useState<PeriodRow | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const pressed = useRef<HTMLButtonElement>(null);
  const closeEdit = useCallback(() => setEditOpen(false), []);
  const pick = Math.max(0, last - back);
  const period = periods[pick];
  const move = (by: number) => setBack(last - Math.max(0, Math.min(last, pick + by)));
  const from = Math.max(0, Math.min(pick - 3, periods.length - 7));
  const range = period.open ? `${dayMonthIn(period.open, today)} – ${period.close ? dayMonthIn(period.close, today) : "today"}` : period.close ? `Up to ${dayMonthIn(period.close, today)}` : "All readings";
  const columns = { gridTemplateColumns: `4rem repeat(${meters.length}, minmax(0, 1fr))` };
  const names = shortNames(meters.map((m) => m.name));
  const chartMeters = meters.map((m, i) => ({ ...m, short: names[i] }));
  const rules = { low, high, near: nearUnits * 100 };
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
        <CycleChart
          key={period.month}
          period={period}
          end={chartEnd(period, cycleDays, today)}
          meters={chartMeters}
          liveId={liveId}
          rules={rules}
          today={today}
          heading={
            <Stepper pick={pick} last={last} move={move}>
              <span aria-live="polite" className="min-w-[7.125rem] text-center text-sm font-semibold whitespace-nowrap">
                {range}
              </span>
            </Stepper>
          }
        />
      </section>

      <section aria-label="Bill months" className="flex min-w-0 flex-col gap-2.5 rounded-2xl border bg-card px-3 pt-3.5 pb-2.5 xl:col-span-3 xl:row-start-2">
        <MonthBars
          periods={periods}
          from={from}
          pick={pick}
          onPick={(index) => setBack(last - index)}
          meters={chartMeters}
          rules={rules}
          monthName={short}
          heading={
            <Stepper pick={pick} last={last} move={move}>
              <h2 className="min-w-20 text-center text-sm font-semibold whitespace-nowrap">Bill months</h2>
            </Stepper>
          }
        />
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
                    <button type="button" onClick={(e) => {
                        pressed.current = e.currentTarget;
                        setEditing(row);
                        setEditOpen(true);
                      }} aria-label={`Change the reading of ${dayMonthIn(row.date, today)}`} className="grid min-h-12 w-full items-center gap-2.5 rounded-md md:pointer-fine:min-h-8 outline-none hover:bg-secondary/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset" style={columns}>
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

      <SheetPanel open={editOpen} onOpenChange={setEditOpen} growFrom={pressed} title={editing ? `Reading, ${dayMonthIn(editing.date, today)}` : "Reading"} crumb="/ Electricity / Reading" bare>
        {editing ? <EditReading key={editing.key} row={editing} meters={meters} today={today} onDone={closeEdit} /> : null}
      </SheetPanel>
    </div>
  );
}
