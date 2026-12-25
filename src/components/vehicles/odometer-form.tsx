"use client";

import { ChevronDown } from "lucide-react";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { SaveButton } from "@/components/shared/save-button";
import { useSaveForm } from "@/components/shared/use-save-form";
import { DateInput } from "@/components/ui/date-input";
import { Input } from "@/components/ui/input";
import type { VehicleOdometerReading } from "@/db/schema";
import type { ActionState } from "@/features/shared/types";
import type { OdometerPoint } from "@/features/vehicles/odometer";
import { historyFor, kmDigits, odometerEntry } from "@/features/vehicles/odometer-entry";
import { dayMonthIn } from "@/lib/dates";

type Props = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  /** Add: the vehicle the reading belongs to. */
  vehicleId?: string;
  /** Edit: the reading to change. */
  reading?: VehicleOdometerReading;
  /** Every dated km of the vehicle: what the number is measured from and has to fit. */
  points: readonly OdometerPoint[];
  /** "YYYY-MM-DD" in the app time zone. */
  today: string;
  onDone?: () => void;
};

const DIGITS = Array.from({ length: 10 }, (_, d) => d);

/** One wheel of the odometer: it rolls to its digit. The last one is steel, as on the vehicle's page. */
function Wheel({ digit, typed, steel }: { digit: number; typed: boolean; steel: boolean }) {
  return (
    <span
      className={`h-[4.75rem] overflow-hidden rounded-[0.875rem] border transition-colors @lg:h-[6.5rem] @lg:rounded-2xl ${
        steel ? "border-transparent bg-[linear-gradient(#6f7a8a,#9aa6b8_45%,#9aa6b8_55%,#6f7a8a)]" : "border-foreground/12 bg-[linear-gradient(#0c0c0d,#1b1c1f_45%,#1b1c1f_55%,#0c0c0d)] group-has-[input:focus]:border-foreground/30"
      }`}
    >
      <span className="flex h-[1000%] flex-col transition-transform duration-[450ms] ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none" style={{ transform: `translateY(-${digit * 10}%)` }}>
        {DIGITS.map((d) => (
          <span
            key={d}
            className={`flex flex-1 items-center justify-center font-mono text-[2.375rem] leading-none font-medium transition-colors @lg:text-[3.375rem] ${steel ? (typed ? "text-black" : "text-black/40") : typed ? "text-foreground" : "text-[#5C5C5C]"}`}
          >
            {d}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * Add / edit a dated odometer reading (addOdometerReading / updateOdometerReading), on the vehicle's own wheels
 * (C451). The last reading stands dim in them until something is typed; digits come in from the right, as on the
 * calculator, and the line under them says how far was driven or what does not fit.
 */
export function OdometerForm({ action, vehicleId, reading, points, today, onDone }: Props) {
  const { formRef, formProps, phase, error, ready, finish } = useSaveForm(action, { editing: Boolean(reading), onSaved: onDone });
  const [typed, setTyped] = useState(reading ? String(reading.km) : "");
  const [untouched, setUntouched] = useState(Boolean(reading));
  const [date, setDate] = useState(reading?.readingDate ?? today);
  const [note, setNote] = useState(reading?.note ?? "");
  const [noting, setNoting] = useState(false);
  const noteField = useRef<HTMLInputElement>(null);

  const entry = odometerEntry(historyFor(points, reading?.id), typed, date, today);
  const shown = typed || String(entry.before ?? 0);
  const wheels = Math.max(6, shown.length);
  const digits = shown.padStart(wheels, "0");
  const withNote = noting || note !== "";

  return (
    <form ref={formRef} {...formProps} className="relative flex flex-col gap-3.5">
      {reading ? <input type="hidden" name="id" value={reading.id} /> : <input type="hidden" name="vehicleId" value={vehicleId} />}
      {/* The field lies unseen over the wheels, so a tap on any of them types (as for the meters, C211). */}
      <div className="group relative">
        <span aria-hidden className="grid gap-1.5 @lg:gap-2.5" style={{ gridTemplateColumns: `repeat(${wheels}, minmax(0, 1fr))` }}>
          {Array.from(digits, (d, i) => (
            // Counted from the right, so a wheel stays the same one when another comes in front.
            <Wheel key={wheels - i} digit={Number(d)} typed={i >= wheels - typed.length} steel={i === wheels - 1} />
          ))}
        </span>
        <input
          name="km"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          enterKeyHint="done"
          autoComplete="off"
          required
          aria-label="Odometer, km"
          aria-describedby="odometer-line"
          aria-invalid={entry.state === "wrong" || undefined}
          value={typed}
          onChange={(e) => {
            const next = kmDigits(e.target.value);
            // The first digit typed over a stored reading starts a new number, as on a calculator.
            setTyped(untouched && next.length === typed.length + 1 && next.startsWith(typed) ? next.slice(-1) : next);
            setUntouched(false);
          }}
          // The cursor is not seen, so a tap in the middle must not leave it there.
          onSelect={(e) => {
            const el = e.currentTarget;
            if (el.selectionStart === el.selectionEnd && el.selectionEnd !== el.value.length) el.setSelectionRange(el.value.length, el.value.length);
          }}
          className="absolute inset-0 size-full cursor-pointer text-base opacity-0"
        />
      </div>
      <p id="odometer-line" aria-live="polite" className={`min-h-5 text-sm ${entry.state === "wrong" ? "text-destructive" : "text-muted-foreground"}`}>
        {entry.delta !== null ? <span className="font-medium text-covered">+{entry.delta.toLocaleString("en-LK")} km </span> : null}
        {entry.words}
        {entry.state === "empty" && entry.before !== null ? <span className="sr-only">: {entry.before} km</span> : null}
      </p>

      {/* The day it was read is a word on the title's line; it opens the calendar (C227, C416). */}
      <div className="absolute -top-[3.5rem] right-8 md:right-7">
        <DateInput
          name="readingDate"
          aria-label="The day it was read"
          required
          max={today}
          value={date}
          words={
            <>
              {date === today ? "Today" : dayMonthIn(date, today)}
              <ChevronDown aria-hidden className="size-3.5" />
            </>
          }
          onChange={(e) => e.target.value && setDate(e.target.value)}
          className="flex min-h-11 items-center gap-1.5 rounded-full px-3 font-mono text-[0.8125rem] text-muted-foreground hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {withNote ? null : (
        <button
          type="button"
          onClick={() => {
            flushSync(() => setNoting(true));
            noteField.current?.focus();
          }}
          className="-my-2 min-h-11 self-start rounded-lg text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          + Add a note
        </button>
      )}
      {/* Always in the form, so a note typed before the sheet was shut comes back. */}
      <label className={withNote ? "flex flex-col" : "hidden"}>
        <Input ref={noteField} name="note" enterKeyHint="done" maxLength={200} aria-label="Note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note, e.g. when I bought it" />
      </label>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <SaveButton type="submit" phase={phase} disabled={!ready || entry.state !== "ok"} onSaved={finish}>
        {reading ? "Save changes" : "Save reading"}
      </SaveButton>
    </form>
  );
}
