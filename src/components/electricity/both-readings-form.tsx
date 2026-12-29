"use client";

import { useActionState, useCallback, useState, type FormEvent } from "react";
import { cursorAtEnd, DIGITS, digitsLeft, DigitWindows } from "@/components/electricity/digit-windows";
import { LiveQuestion } from "@/components/electricity/live-question";
import { SaveButton, type SavePhase } from "@/components/shared/save-button";
import { DateInput } from "@/components/ui/date-input";
import { addReadings } from "@/features/electricity/actions";
import { computeLimits, type LimitRules } from "@/features/electricity/limits";
import { carriedOver, cleanKwh, fullReading, givenDigits, keptDigits, previewReading, rolledOver, unusualRise, wholeUnits } from "@/features/electricity/readings-batch";
import { formatKwh } from "@/features/electricity/usage";
import { initialActionState } from "@/features/shared/types";
import { dayMonthIn } from "@/lib/dates";
import { toCents } from "@/lib/decimal";

export type MeterForEntry = {
  id: string;
  name: string;
  /** The meter's newest reading in hundredths of a kWh, if it has one. */
  lastValue: number | null;
  /** "YYYY-MM-DD" of that reading. */
  lastDate: string | null;
  /** Units used since its last bill, in hundredths; null while that is not known. */
  used: number | null;
};

const HEAT = { ok: "var(--foreground)", near: "var(--status-soon)", over: "var(--destructive)" };
const five = (hundredths: number) => String(Math.floor(hundredths / 100)).padStart(DIGITS, "0");

/** One reading for each meter, saved together. With two meters, one may be typed and the other takes its last reading (C477). */
export function BothReadingsForm({ meters: current, rules, liveId = null, askLive = false, defaultDate, onDone }: { meters: MeterForEntry[]; rules: LimitRules; liveId?: string | null; askLive?: boolean; defaultDate: string; onDone?: () => void }) {
  const [state, formAction, pending] = useActionState(addReadings, initialActionState);
  // As they were when the form opened: a save refreshes the page underneath, and the figures must not jump while it says "Saved".
  const [meters] = useState(current);
  // What was pressed: the last three digits, or all five (C478). `typed` is the reading it stands for.
  const [keyed, setKeyed] = useState<Record<string, string>>({});
  const [date, setDate] = useState(defaultDate);
  const given = (m: MeterForEntry) => givenDigits(m, date, defaultDate);
  const full = (m: MeterForEntry, digits: string) => fullReading(digits, m.lastValue, given(m));
  const typed: Record<string, string> = Object.fromEntries(meters.map((m) => [m.id, full(m, keyed[m.id] ?? "")]));
  const [asking, setAsking] = useState(false);
  // The values already queried as unusual: sending the same ones again saves them (C215).
  const [queried, setQueried] = useState("");

  // With two meters, saving is followed by "which meter is live?" (C217).
  // A back-dated reading says nothing about which meter is live now.
  const ask = askLive && meters.length > 1 && date === defaultDate;
  const saved = useCallback(() => (ask ? setAsking(true) : onDone?.()), [ask, onDone]);
  const phase: SavePhase = pending ? "saving" : state.ok ? "saved" : "idle";

  const rise = (m: MeterForEntry) => {
    const value = cleanKwh(typed[m.id]);
    return value !== null && m.lastValue !== null && !!m.lastDate && date >= m.lastDate && unusualRise(m.lastValue, m.lastDate, toCents(value), date);
  };
  const unusual = meters.filter(rise);
  const signature = JSON.stringify([date, unusual.map((m) => typed[m.id])]);

  // Only one was read, and it has moved: the other stands where it stood (C477).
  const carried = carriedOver(meters, typed, date, defaultDate);
  const readingOf = (m: MeterForEntry) => typed[m.id] || (carried?.id === m.id ? carried.value : "");

  // Save waits until each meter has a reading that can be right (C418).
  const complete = (m: MeterForEntry) => {
    if (carried?.id === m.id) return true;
    if (typed[m.id]?.length !== DIGITS) return false;
    return previewReading(m.lastDate && date >= m.lastDate ? m.lastValue : null, typed[m.id]).state === "ok";
  };
  const filled = meters.every((m) => readingOf(m).length === DIGITS);
  const ready = meters.every(complete);

  function submit(event: FormEvent<HTMLFormElement>) {
    if (!ready || phase !== "idle") {
      event.preventDefault();
    } else if (unusual.length > 0 && queried !== signature) {
      event.preventDefault();
      setQueried(signature);
    }
  }

  // What each meter would stand at with the figures typed so far, and the limit it then works to (C82).
  const usedNow = (m: MeterForEntry) => {
    const value = typed[m.id]?.length === DIGITS ? cleanKwh(typed[m.id]) : null;
    if (m.used === null || value === null || m.lastValue === null || !m.lastDate || date < m.lastDate) return m.used;
    return m.used + Math.max(0, toCents(value) - wholeUnits(m.lastValue));
  };
  const limits = computeLimits(meters.map((m) => ({ id: m.id, used: usedNow(m), dailyAverage: null, projected: null })), rules).meters;

  const type = (m: MeterForEntry, field: HTMLInputElement) => {
    const digits = keptDigits(field.value, m.lastValue, given(m));
    const value = full(m, digits);
    setKeyed((t) => ({ ...t, [m.id]: digits }));
    // The other meter takes its last reading: nothing more to type.
    if (carriedOver(meters, { ...typed, [m.id]: value }, date, defaultDate)) return;
    // All are in: on to the meter that has none yet.
    const next = meters.find((o) => o.id !== m.id && !typed[o.id]);
    if (value.length === DIGITS && (typed[m.id] ?? "").length < DIGITS && next && document.activeElement === field) {
      field.form?.querySelector<HTMLInputElement>(`#${CSS.escape(`reading-${next.id}`)}`)?.focus({ preventScroll: true });
    }
  };

  if (asking) {
    return <LiveQuestion meters={meters.map((m) => ({ id: m.id, name: m.name, reading: readingOf(m), given: given(m), lastDate: m.lastDate }))} carried={carried && state.id ? { meterId: carried.id, readingId: state.id } : null} liveId={liveId} date={date} onDone={() => onDone?.()} />;
  }

  return (
    <form action={formAction} onSubmit={submit} className="relative flex flex-col gap-3.5">
      <div className="grid items-stretch gap-3 @lg:grid-cols-2 @3xl:gap-4">
      {meters.map((m) => {
        const entry = typed[m.id] ?? "";
        const partial = entry.length > 0 && entry.length < DIGITS;
        const preview = previewReading(m.lastDate && date >= m.lastDate ? m.lastValue : null, partial ? "" : entry);
        const before = m.lastValue === null ? null : five(m.lastValue);
        const limit = limits.find((l) => l.id === m.id)!;
        const digits = keyed[m.id] ?? "";
        // Someone typing all five has the first two in their own boxes as well.
        const own = digits.length > DIGITS - given(m) ? 0 : given(m);
        const turned = rise(m) && rolledOver(digits, m.lastValue, given(m));
        const isCarried = carried?.id === m.id;
        const hintId = `reading-hint-${m.id}`;
        return (
          <div
            key={m.id}
            className={`flex min-w-0 flex-col gap-3 rounded-[1.25rem] border bg-background px-3 py-3.5 @3xl:gap-4 @3xl:rounded-3xl @3xl:p-5 transition-colors has-[[aria-invalid=true]]:border-destructive md:bg-[#0A0A0A] ${turned || (rise(m) && queried) ? "border-status-soon" : "has-[[data-reading]:focus]:border-foreground"}`}
          >
            {/* The field lies unseen over the name, the bar and the windows, so a tap on any of them types (C211). */}
            <div className="group relative flex flex-col gap-3 @3xl:gap-5">
              <span className="flex items-center gap-2.5">
                <label htmlFor={`reading-${m.id}`} className="min-w-0 truncate text-base font-semibold @3xl:text-xl">
                  {m.name}
                </label>
                {m.id === liveId ? (
                  <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[0.6875rem] font-medium tracking-[0.08em] @3xl:text-[0.8125rem]">
                    <svg viewBox="0 0 10 20" aria-hidden className="h-5 w-2.5">
                      <path d="M5 0V13" stroke="#2E2E2E" strokeWidth="2.5" />
                      <path className="motion-safe:animate-[hub-feed_0.9s_linear_infinite]" d="M5 0V13" stroke="currentColor" strokeWidth="2.5" strokeDasharray="5 7" />
                      <circle cx="5" cy="15" r="4" fill="currentColor" />
                    </svg>
                    LIVE
                  </span>
                ) : null}
                {limit.known ? (
                  <span className="ml-auto shrink-0 font-mono text-[0.8125rem] @3xl:text-base" style={{ color: HEAT[limit.state] }}>
                    {Math.floor(limit.used / 100)} of {Math.round(limit.limit / 100)}
                  </span>
                ) : null}
              </span>
              <span aria-hidden className="block h-1.5 @3xl:h-2 overflow-hidden rounded-full bg-[#242424]">
                <span className="block h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${Math.min(100, (limit.used / limit.limit) * 100)}%`, background: HEAT[limit.state] }} />
              </span>
              {/* The last reading waits in the windows, dim, so you know which meter this is; what you type turns white over it (C417). */}
              <DigitWindows entry={entry} before={before} given={own} carried={isCarried} />
              <input
                id={`reading-${m.id}`}
                data-reading
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                enterKeyHint="next"
                autoComplete="off"
                value={digits}
                aria-describedby={hintId}
                aria-invalid={preview.state === "lower" || preview.state === "invalid" ? true : undefined}
                onChange={(e) => type(m, e.currentTarget)}
                // The cursor is not seen, so a tap in the middle must not leave it there.
                onSelect={(e) => cursorAtEnd(e.currentTarget)}
                className="absolute inset-0 size-full cursor-pointer text-base opacity-0"
              />
            </div>
            <input type="hidden" name={`value:${m.id}`} value={entry} />
            {isCarried ? <input type="hidden" name={`last:${m.id}`} value={carried.value} /> : null}
            <p id={hintId} aria-live="polite" className="min-h-5 text-[0.8125rem] font-medium @3xl:min-h-6 @3xl:text-base">
              {turned ? <span className="text-status-soon">Lower than last time, so it counts as {formatKwh(toCents(entry))}. Check it.</span> : null}
              {!turned && preview.state === "ok" && preview.delta !== null ? (
                <span className="text-status-ok">+{formatKwh(preview.delta)} since the last reading</span>
              ) : null}
              {preview.state === "lower" ? (
                <span className="text-destructive">Lower than the last reading ({formatKwh(preview.last)}). Check the number.</span>
              ) : null}
              {preview.state === "invalid" ? <span className="text-destructive">Enter a whole number like 17489.</span> : null}
              {!turned && rise(m) && queried ? <span className="block text-status-soon">This much is unusual usage. Check it.</span> : null}
              {preview.state === "empty" ? (
                <span className="font-normal text-muted-foreground">
                  {isCarried ? <>Same as last time<span className="sr-only">: {before}</span></> : partial ? digitsLeft(digits.length, given(m)) : before ? <>Last reading{m.lastDate ? `, ${dayMonthIn(m.lastDate, defaultDate)}` : ""}<span className="sr-only">: {before}</span>{given(m) ? " · type the last three" : ""}</> : "No reading yet."}
                </span>
              ) : null}
            </p>
          </div>
        );
      })}
      </div>

      {/* The word is the control: it opens the calendar (C227, C416). It sits on the title's line, before the close button. */}
      <div className="absolute -top-[3.5rem] right-8 md:right-7">
        <DateInput
          name="readingDate"
          aria-label="Reading date"
          required
          max={defaultDate}
          value={date}
          words={date === defaultDate ? "Today" : dayMonthIn(date, defaultDate)}
          onChange={(e) => {
            if (!e.target.value) return;
            // Another day may need all five digits: what was typed stays, as the reading it stood for.
            setKeyed(typed);
            setDate(e.target.value);
          }}
          className="min-h-11 rounded-full px-3.5 font-mono text-[0.8125rem] text-muted-foreground hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {state.error && phase === "idle" ? (
        <p role="alert" className="whitespace-pre-line text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <SaveButton type="submit" phase={phase} disabled={!ready} onSaved={saved}>
        {queried === signature && unusual.length > 0 ? "Save anyway" : filled ? "Save readings" : meters.length === 1 ? "Enter the reading" : meters.length === 2 && date === defaultDate && !meters.some((m) => typed[m.id].length === DIGITS) ? "Enter a reading" : meters.length === 2 ? "Enter both readings" : "Enter every reading"}
      </SaveButton>
    </form>
  );
}
