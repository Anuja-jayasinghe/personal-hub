"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { LiveQuestion } from "@/components/electricity/live-question";
import { SubmitButton } from "@/components/shared/submit-button";
import { DateInput } from "@/components/ui/date-input";
import { Input } from "@/components/ui/input";
import { addReadings } from "@/features/electricity/actions";
import { computeLimits, type LimitRules } from "@/features/electricity/limits";
import { cleanKwh, previewReading, unusualRise, wholeUnits } from "@/features/electricity/readings-batch";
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
/** Five whole digits, as on the meter's own dial (C212). */
const DIGITS = 5;
const five = (hundredths: number) => String(Math.floor(hundredths / 100)).padStart(DIGITS, "0");

/** Collect a complete batch and pause for review before saving any suggested reading. */
export function BothReadingsForm({ meters, rules, liveId = null, askLive = false, defaultDate, onDone }: { meters: MeterForEntry[]; rules: LimitRules; liveId?: string | null; askLive?: boolean; defaultDate: string; onDone?: () => void }) {
  const [state, formAction] = useActionState(addReadings, initialActionState);
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [date, setDate] = useState(defaultDate);
  const [suggested, setSuggested] = useState<Record<string, string>>({});
  const [review, setReview] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  // The values already queried as unusual: sending the same ones again saves them (C215).
  const [queried, setQueried] = useState("");
  const [replaced, setReplaced] = useState<Record<string, boolean>>({});
  const [oldFinal, setOldFinal] = useState<Record<string, string>>({});
  const reviewRef = useRef<HTMLParagraphElement>(null);

  // With two meters, saving is followed by "which meter is live?" (C217).
  // A back-dated reading says nothing about which meter is live now.
  const ask = askLive && meters.length > 1 && date === defaultDate;
  useEffect(() => {
    if (state.ok && !ask) onDone?.();
  }, [state, ask, onDone]);

  const rise = (m: MeterForEntry) => {
    const value = cleanKwh(typed[m.id]);
    return !replaced[m.id] && value !== null && m.lastValue !== null && !!m.lastDate && date >= m.lastDate && unusualRise(m.lastValue, m.lastDate, toCents(value), date);
  };
  const unusual = meters.filter(rise);
  const signature = JSON.stringify([date, unusual.map((m) => typed[m.id])]);

  function submit(event: FormEvent<HTMLFormElement>) {
    const missing = meters.filter((m) => !typed[m.id]?.trim());
    if (missing.length === meters.length) {
      event.preventDefault();
      setMessage("Enter at least one meter reading to continue.");
      return;
    }
    const short = meters.find((m) => typed[m.id] && typed[m.id].length < DIGITS);
    if (short) {
      event.preventDefault();
      setMessage(`${short.name} needs all five digits.`);
      event.currentTarget.querySelector<HTMLInputElement>(`[name="value:${short.id}"]`)?.focus();
      return;
    }
    const invalid = meters.find((m) => {
      const preview = previewReading(m.lastDate && date >= m.lastDate ? m.lastValue : null, typed[m.id] ?? "");
      return (preview.state === "lower" && !replaced[m.id]) || preview.state === "invalid";
    });
    if (invalid) {
      event.preventDefault();
      setMessage(`Check the reading for ${invalid.name}.`);
      event.currentTarget.querySelector<HTMLInputElement>(`[name="value:${invalid.id}"]`)?.focus();
      return;
    }
    if (missing.length === 0) {
      if (unusual.length > 0 && queried !== signature) {
        event.preventDefault();
        setQueried(signature);
      }
      return;
    }

    event.preventDefault();
    const suggestions = Object.fromEntries(missing.flatMap((m) =>
      m.lastValue !== null && m.lastDate && date >= m.lastDate ? [[m.id, five(m.lastValue)]] : [],
    ));
    setTyped((values) => ({ ...values, ...suggestions }));
    setSuggested((values) => ({ ...values, ...suggestions }));
    setReview(missing.map((m) => m.id));
    setMessage("");
    requestAnimationFrame(() => reviewRef.current?.focus());
  }

  // What each meter would stand at with the figures typed so far, and the limit it then works to (C82).
  const usedNow = (m: MeterForEntry) => {
    const value = typed[m.id]?.length === DIGITS ? cleanKwh(typed[m.id]) : null;
    if (m.used === null || value === null || replaced[m.id] || m.lastValue === null || !m.lastDate || date < m.lastDate) return m.used;
    return m.used + Math.max(0, toCents(value) - wholeUnits(m.lastValue));
  };
  const limits = computeLimits(meters.map((m) => ({ id: m.id, used: usedNow(m), dailyAverage: null, projected: null })), rules).meters;

  const type = (m: MeterForEntry, field: HTMLInputElement) => {
    const value = field.value.replace(/\D/g, "").slice(0, DIGITS);
    setMessage("");
    setTyped((t) => ({ ...t, [m.id]: value }));
    // All five are in: on to the meter that has none yet.
    const next = meters.find((o) => o.id !== m.id && !typed[o.id]);
    if (value.length === DIGITS && (typed[m.id] ?? "").length < DIGITS && next && document.activeElement === field) {
      field.form?.querySelector<HTMLInputElement>(`[name="value:${next.id}"]`)?.focus({ preventScroll: true });
    }
  };

  if (state.ok && ask) {
    return <LiveQuestion meters={meters.map((m) => ({ id: m.id, name: m.name, reading: typed[m.id] ?? "" }))} liveId={liveId} date={date} onDone={() => onDone?.()} />;
  }

  return (
    <form action={formAction} onSubmit={submit} className="relative flex flex-col gap-3.5">
      {review.length ? (
        <p ref={reviewRef} tabIndex={-1} className="rounded-xl border border-status-soon/50 bg-raised p-3 text-sm">
          <strong className="block">Confirm {meters.filter((m) => review.includes(m.id)).map((m) => m.name).join(", ")}</strong>
          Check each highlighted meter. Enter any missing reading or edit the suggested value, then confirm and save.
        </p>
      ) : null}
      <div className="grid items-stretch gap-3 @lg:grid-cols-2">
      {meters.map((m) => {
        const entry = typed[m.id] ?? "";
        const partial = entry.length > 0 && entry.length < DIGITS;
        const preview = previewReading(m.lastDate && date >= m.lastDate ? m.lastValue : null, partial ? "" : entry);
        const before = m.lastValue === null ? null : five(m.lastValue);
        const limit = limits.find((l) => l.id === m.id)!;
        const isSuggested = suggested[m.id] !== undefined && suggested[m.id] === typed[m.id];
        const hintId = `reading-hint-${m.id}`;
        return (
          <div
            key={m.id}
            className={`flex min-w-0 flex-col gap-3 rounded-[1.25rem] border bg-background px-3 py-3.5 transition-colors has-[[aria-invalid=true]]:border-destructive md:bg-[#0A0A0A] ${review.includes(m.id) || (rise(m) && queried) ? "border-status-soon" : "has-[[data-reading]:focus]:border-foreground"}`}
          >
            {/* The field lies unseen over the name, the bar and the windows, so a tap on any of them types (C211). */}
            <div className="group relative flex flex-col gap-3">
              <span className="flex items-center gap-2.5">
                <label htmlFor={`reading-${m.id}`} className="min-w-0 truncate text-base font-semibold">
                  {m.name}
                </label>
                {m.id === liveId ? (
                  <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[0.6875rem] font-medium tracking-[0.08em]">
                    <svg viewBox="0 0 10 20" aria-hidden className="h-5 w-2.5">
                      <path d="M5 0V13" stroke="#2E2E2E" strokeWidth="2.5" />
                      <path className="motion-safe:animate-[hub-feed_0.9s_linear_infinite]" d="M5 0V13" stroke="currentColor" strokeWidth="2.5" strokeDasharray="5 7" />
                      <circle cx="5" cy="15" r="4" fill="currentColor" />
                    </svg>
                    LIVE
                  </span>
                ) : null}
                {limit.known ? (
                  <span className="ml-auto shrink-0 font-mono text-[0.8125rem]" style={{ color: HEAT[limit.state] }}>
                    {Math.floor(limit.used / 100)} of {Math.round(limit.limit / 100)}
                  </span>
                ) : null}
              </span>
              <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-[#242424]">
                <span className="block h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${Math.min(100, (limit.used / limit.limit) * 100)}%`, background: HEAT[limit.state] }} />
              </span>
              {/* The last reading waits in the windows, dim, so you know which meter this is; what you type turns white over it (C417). */}
              <span aria-hidden className="grid grid-cols-5 gap-1.5 self-center">
                {Array.from({ length: DIGITS }, (_, i) => (
                  <span
                    key={i}
                    className={`flex h-[4.25rem] w-[min(3.375rem,15cqw)] items-center justify-center rounded-[0.625rem] border bg-[#161616] font-mono text-[2.125rem] leading-none font-medium @lg:w-[min(3.25rem,7.2cqw)] ${i === entry.length ? "border-input group-has-[input:focus]:border-foreground/70" : "border-input"} ${i < entry.length ? "text-foreground" : "text-[#5C5C5C]"}`}
                  >
                    {entry[i] ?? before?.[i] ?? ""}
                  </span>
                ))}
              </span>
              <input
                id={`reading-${m.id}`}
                name={`value:${m.id}`}
                data-reading
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                enterKeyHint="next"
                autoComplete="off"
                value={entry}
                aria-describedby={hintId}
                aria-invalid={(preview.state === "lower" && !replaced[m.id]) || preview.state === "invalid" ? true : undefined}
                onChange={(e) => type(m, e.currentTarget)}
                // The cursor is not seen, so a tap in the middle must not leave it there.
                onSelect={(e) => {
                  const el = e.currentTarget;
                  if (el.selectionStart === el.selectionEnd && el.selectionEnd !== el.value.length) el.setSelectionRange(el.value.length, el.value.length);
                }}
                className="absolute inset-0 size-full cursor-pointer text-base opacity-0"
              />
            </div>
            <p id={hintId} aria-live="polite" className="min-h-5 text-[0.8125rem] font-medium">
              {isSuggested ? <span className="text-status-soon">Filled from the last reading. Check that it is still correct.</span> : null}
              {!isSuggested && preview.state === "ok" && preview.delta !== null ? (
                <span className="text-status-ok">+{formatKwh(preview.delta)} since the last reading</span>
              ) : null}
              {preview.state === "lower" && !replaced[m.id] ? (
                <span className="text-destructive">Lower than the last reading ({formatKwh(preview.last)}). Check the number.</span>
              ) : null}
              {preview.state === "invalid" ? <span className="text-destructive">Enter a whole number like 17489.</span> : null}
              {rise(m) && queried ? <span className="block text-status-soon">This much is unusual usage. Check it.</span> : null}
              {preview.state === "empty" ? (
                <span className="font-normal text-muted-foreground">
                  {partial ? `${DIGITS - entry.length} more ${DIGITS - entry.length === 1 ? "digit" : "digits"}` : before ? <>Last reading{m.lastDate ? `, ${dayMonthIn(m.lastDate, defaultDate)}` : ""}<span className="sr-only">: {before}</span></> : "No reading yet."}
                </span>
              ) : null}
            </p>
            {/* A lower figure is only right when the meter was swapped. */}
            {preview.state === "lower" || replaced[m.id] ? (
              <>
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input type="checkbox" name={`replaced:${m.id}`} checked={replaced[m.id] ?? false} onChange={(e) => setReplaced((v) => ({ ...v, [m.id]: e.target.checked }))} className="size-4" />
                  Meter replaced
                </label>
                {replaced[m.id] ? (
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="text-muted-foreground">Old meter&apos;s final reading</span>
                    <Input name={`replacedFinal:${m.id}`} value={oldFinal[m.id] ?? ""} onChange={(e) => setOldFinal((v) => ({ ...v, [m.id]: e.target.value }))} inputMode="numeric" autoComplete="off" maxLength={6} required className="h-11 max-w-40 font-mono tabular-nums" />
                  </label>
                ) : null}
              </>
            ) : null}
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
            setTyped((values) => Object.fromEntries(Object.entries(values).filter(([id, value]) => suggested[id] !== value)));
            setSuggested({});
            setReview([]);
            setDate(e.target.value);
            setMessage("");
          }}
          className="min-h-11 rounded-full px-3.5 font-mono text-[0.8125rem] text-muted-foreground hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {message || state.error ? (
        <p role="alert" className="whitespace-pre-line text-sm text-destructive">
          {message || state.error}
        </p>
      ) : null}

      <SubmitButton pendingLabel="Saving…" size="lg" className="w-full">
        {queried === signature && unusual.length > 0 ? "Save anyway" : review.length ? "Confirm and save readings" : "Save readings"}
      </SubmitButton>
    </form>
  );
}
