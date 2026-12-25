"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { LiveQuestion } from "@/components/electricity/live-question";
import { MeterBadge } from "@/components/electricity/meter-tone";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { addReadings } from "@/features/electricity/actions";
import { cleanKwh, previewReading, unusualRise, wholeUnits } from "@/features/electricity/readings-batch";
import { formatKwh } from "@/features/electricity/usage";
import { initialActionState } from "@/features/shared/types";
import { dayMonthIn } from "@/lib/dates";
import { fromCents, toCents } from "@/lib/decimal";

export type MeterForEntry = {
  id: string;
  name: string;
  toneIndex: number;
  /** The meter's newest reading in hundredths of a kWh, if it has one. */
  lastValue: number | null;
  /** "YYYY-MM-DD" of that reading. */
  lastDate: string | null;
};

/** Collect a complete batch and pause for review before saving any suggested reading. */
export function BothReadingsForm({ meters, liveId = null, askLive = false, defaultDate, onDone }: { meters: MeterForEntry[]; liveId?: string | null; askLive?: boolean; defaultDate: string; onDone?: () => void }) {
  const [state, formAction] = useActionState(addReadings, initialActionState);
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [date, setDate] = useState(defaultDate);
  const [suggested, setSuggested] = useState<Record<string, string>>({});
  const [review, setReview] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  // The values already queried as unusual: sending the same ones again saves them (C215).
  const [queried, setQueried] = useState("");
  const dateRef = useRef<HTMLInputElement>(null);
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
      m.lastValue !== null && m.lastDate && date >= m.lastDate ? [[m.id, fromCents(wholeUnits(m.lastValue)).replace(/\.00$/, "")]] : [],
    ));
    setTyped((values) => ({ ...values, ...suggestions }));
    setSuggested((values) => ({ ...values, ...suggestions }));
    setReview(missing.map((m) => m.id));
    setMessage("");
    requestAnimationFrame(() => reviewRef.current?.focus());
  }

  if (state.ok && ask) {
    return <LiveQuestion meters={meters.map((m) => ({ id: m.id, name: m.name, reading: typed[m.id] ?? "" }))} liveId={liveId} date={date} onDone={() => onDone?.()} />;
  }

  return (
    <form action={formAction} onSubmit={submit} className="flex flex-col gap-4">
      {review.length ? (
        <p ref={reviewRef} tabIndex={-1} className="rounded-xl border border-status-soon/50 bg-raised p-3 text-sm">
          <strong className="block">Confirm {meters.filter((m) => review.includes(m.id)).map((m) => m.name).join(", ")}</strong>
          Check each highlighted meter. Enter any missing reading or edit the suggested value, then confirm and save.
        </p>
      ) : null}
      {meters.map((m) => {
        const preview = previewReading(m.lastDate && date >= m.lastDate ? m.lastValue : null, typed[m.id] ?? "");
        const isSuggested = suggested[m.id] !== undefined && suggested[m.id] === typed[m.id];
        const hintId = `reading-hint-${m.id}`;
        return (
          <div key={m.id} className={`flex flex-col gap-2 rounded-2xl bg-background p-3.5 ring-1 has-[[aria-invalid=true]]:ring-destructive ${review.includes(m.id) ? "ring-status-soon" : "ring-border"}`}>
            <label htmlFor={`reading-${m.id}`} className="flex items-center gap-2 text-sm font-medium">
              <MeterBadge name={m.name} />
              {m.name}
            </label>
            <Input
              id={`reading-${m.id}`}
              name={`value:${m.id}`}
              inputMode="numeric"
              enterKeyHint="next"
              autoComplete="off"
              maxLength={6}
              value={typed[m.id] ?? ""}
              placeholder="Reading"
              aria-describedby={hintId}
              aria-invalid={(preview.state === "lower" && !replaced[m.id]) || preview.state === "invalid" ? true : undefined}
              onChange={(e) => {
                setMessage("");
                setTyped((t) => ({ ...t, [m.id]: e.target.value }));
              }}
              className="h-14 font-mono text-2xl font-semibold tracking-[0.12em] tabular-nums"
            />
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
              {preview.state === "empty" ? <span className="font-normal text-muted-foreground">Enter this meter’s reading.</span> : null}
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

      {/* The word is the control: it opens the device's own date picker (C227). */}
      <div className="flex justify-center">
        <button
          type="button"
          aria-label={`Reading date: ${date === defaultDate ? "today" : dayMonthIn(date, defaultDate)}. Change`}
          onClick={() => {
            const input = dateRef.current;
            if (input?.showPicker) input.showPicker();
            else input?.focus();
          }}
          className="min-h-11 rounded-full px-4 text-sm font-medium underline decoration-input underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {date === defaultDate ? "Today" : dayMonthIn(date, defaultDate)}
        </button>
        <input ref={dateRef} type="date" name="readingDate" required max={defaultDate} value={date} tabIndex={-1} aria-hidden onChange={(e) => {
          if (!e.target.value) return;
          setTyped((values) => Object.fromEntries(Object.entries(values).filter(([id, value]) => suggested[id] !== value)));
          setSuggested({});
          setReview([]);
          setDate(e.target.value);
          setMessage("");
        }} className="sr-only" />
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
