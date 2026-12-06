"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { MeterBadge } from "@/components/electricity/meter-tone";
import { labelTextClass } from "@/components/shared/form-styles";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { addReadings } from "@/features/electricity/actions";
import { previewReading } from "@/features/electricity/readings-batch";
import { formatKwh } from "@/features/electricity/usage";
import { initialActionState } from "@/features/shared/types";
import { dayMonthIn } from "@/lib/dates";
import { fromCents } from "@/lib/decimal";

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
export function BothReadingsForm({ meters, defaultDate, onDone }: { meters: MeterForEntry[]; defaultDate: string; onDone?: () => void }) {
  const [state, formAction] = useActionState(addReadings, initialActionState);
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [date, setDate] = useState(defaultDate);
  const [suggested, setSuggested] = useState<Record<string, string>>({});
  const [review, setReview] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const reviewRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (state.ok) onDone?.();
  }, [state, onDone]);

  function submit(event: FormEvent<HTMLFormElement>) {
    const missing = meters.filter((m) => !typed[m.id]?.trim());
    if (missing.length === meters.length) {
      event.preventDefault();
      setMessage("Enter at least one meter reading to continue.");
      return;
    }
    const invalid = meters.find((m) => {
      const preview = previewReading(m.lastDate && date >= m.lastDate ? m.lastValue : null, typed[m.id] ?? "");
      return preview.state === "lower" || preview.state === "invalid";
    });
    if (invalid) {
      event.preventDefault();
      setMessage(`Check the reading for ${invalid.name}.`);
      event.currentTarget.querySelector<HTMLInputElement>(`[name="value:${invalid.id}"]`)?.focus();
      return;
    }
    if (missing.length === 0) return;

    event.preventDefault();
    const suggestions = Object.fromEntries(missing.flatMap((m) =>
      m.lastValue !== null && m.lastDate && date >= m.lastDate ? [[m.id, fromCents(m.lastValue)]] : [],
    ));
    setTyped((values) => ({ ...values, ...suggestions }));
    setSuggested((values) => ({ ...values, ...suggestions }));
    setReview(missing.map((m) => m.id));
    setMessage("");
    requestAnimationFrame(() => reviewRef.current?.focus());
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
              {m.lastValue !== null && m.lastDate ? (
                <span className="ml-auto font-mono text-[11px] font-normal text-label">
                  last {formatKwh(m.lastValue)} · {dayMonthIn(m.lastDate, defaultDate)}
                </span>
              ) : null}
            </label>
            <Input
              id={`reading-${m.id}`}
              name={`value:${m.id}`}
              inputMode="decimal"
              enterKeyHint="next"
              autoComplete="off"
              maxLength={16}
              value={typed[m.id] ?? ""}
              placeholder={m.lastValue !== null ? formatKwh(m.lastValue).replace(" kWh", "") : "Reading"}
              aria-describedby={hintId}
              aria-invalid={preview.state === "lower" || preview.state === "invalid" ? true : undefined}
              onChange={(e) => {
                setMessage("");
                setTyped((t) => ({ ...t, [m.id]: e.target.value }));
              }}
              className="h-14 font-mono text-2xl font-semibold tracking-[0.12em] tabular-nums"
            />
            <p id={hintId} aria-live="polite" className="min-h-5 text-[13px] font-medium">
              {isSuggested ? <span className="text-status-soon">Filled from the last reading. Check that it is still correct.</span> : null}
              {!isSuggested && preview.state === "ok" && preview.delta !== null ? (
                <span className="text-status-ok">+{formatKwh(preview.delta)} since the last reading</span>
              ) : null}
              {preview.state === "lower" ? (
                <span className="text-destructive">Lower than the last reading ({formatKwh(preview.last)}). Check the number.</span>
              ) : null}
              {preview.state === "invalid" ? <span className="text-destructive">Enter a number like 17489 or 17489.5.</span> : null}
              {preview.state === "empty" ? <span className="font-normal text-muted-foreground">Enter this meter’s reading.</span> : null}
            </p>
          </div>
        );
      })}

      <label className="flex flex-col gap-1 text-sm">
        <span className={labelTextClass}>Reading date (today unless you change it)</span>
        <Input type="date" name="readingDate" required max={defaultDate} value={date} onChange={(e) => {
          setTyped((values) => Object.fromEntries(Object.entries(values).filter(([id, value]) => suggested[id] !== value)));
          setSuggested({});
          setReview([]);
          setDate(e.target.value);
          setMessage("");
        }} className="h-11 max-w-48" />
      </label>

      {message || state.error ? (
        <p role="alert" className="whitespace-pre-line text-sm text-destructive">
          {message || state.error}
        </p>
      ) : null}

      <SubmitButton pendingLabel="Saving…" size="lg" className="w-full">
        {review.length ? "Confirm and save readings" : "Save readings"}
      </SubmitButton>
    </form>
  );
}
