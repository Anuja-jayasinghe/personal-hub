"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { cursorAtEnd, DIGITS, digitsLeft, DigitWindows } from "@/components/electricity/digit-windows";
import { SaveButton } from "@/components/shared/save-button";
import { Button } from "@/components/ui/button";
import { switchLiveMeter, updateReadingRow } from "@/features/electricity/actions";
import { fullReading, keptDigits, previewReading, rolledOver, unusualRise } from "@/features/electricity/readings-batch";
import { formatKwh } from "@/features/electricity/usage";
import { initialActionState } from "@/features/shared/types";
import { toCents } from "@/lib/decimal";

/**
 * After the readings are saved: which meter is the house on? Each shows its new reading and nothing is
 * chosen for you (C217). Choosing the meter already live changes nothing. A live meter moves, so if the one
 * chosen only took its last reading, its real one is asked for first (C477).
 */
export function LiveQuestion({ meters, carried = null, liveId, date, onDone }: { meters: { id: string; name: string; reading: string; given: number; lastDate: string | null }[]; carried?: { meterId: string; readingId: string } | null; liveId: string | null; date: string; onDone: () => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [keyed, setKeyed] = useState("");
  // A slip shown once: sending the same digits again saves them, as in the form before (C215).
  const [queried, setQueried] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const question = useRef<HTMLLegendElement>(null);
  useEffect(() => question.current?.focus(), []);

  const filledIn = carried && picked === carried.meterId ? meters.find((m) => m.id === picked) : undefined;
  const last = filledIn ? toCents(filledIn.reading) : null;
  const given = filledIn?.given ?? 0;
  const real = fullReading(keyed, last, given); // three digits are enough here as well (C478)
  const check = previewReading(last, real);
  const turned = !!filledIn?.lastDate && last !== null && rolledOver(keyed, last, given) && unusualRise(last, filledIn.lastDate, toCents(real), date);
  const ready = !!picked && (!filledIn || (real.length === DIGITS && check.state === "ok"));

  const save = () => {
    if (turned && queried !== real) return setQueried(real);
    startTransition(async () => {
      if (!ready || saved) return;
      setError(null);
      // The reading first: if it is refused, the switch must not be left behind.
      if (filledIn && carried && real !== filledIn.reading) {
        const fd = new FormData();
        fd.set("id", carried.readingId);
        fd.set("readingDate", date);
        fd.set(`value:${carried.readingId}`, real);
        const res = await updateReadingRow(initialActionState, fd);
        if (!res.ok) {
          setError(res.error ?? "Could not save the reading.");
          return;
        }
      }
      if (picked !== liveId) {
        const fd = new FormData();
        fd.set("meterId", picked);
        fd.set("switchedOn", date);
        const res = await switchLiveMeter(fd);
        if (!res.ok) {
          setError(res.error ?? "Could not save the switch.");
          return;
        }
      }
      setSaved(true);
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <fieldset className="grid gap-3 @sm:grid-cols-2">
        {/* The Save button that had the focus is gone: it goes to the question, not to the whole window with a ring around it. */}
        <legend ref={question} tabIndex={-1} className="mb-3 text-base font-semibold outline-none">
          Which meter is live?
        </legend>
        {meters.map((m) => (
          <label key={m.id} className="flex cursor-pointer flex-col gap-1 rounded-2xl border p-4 has-checked:border-foreground has-checked:bg-secondary has-focus-visible:ring-2 has-focus-visible:ring-ring">
            <input type="radio" name="live-meter" value={m.id} checked={picked === m.id} onChange={() => setPicked(m.id)} className="sr-only" />
            <span className="text-sm font-medium">{m.name}</span>
            <span className="font-mono text-2xl font-semibold tabular-nums">{(m.id === filledIn?.id && real.length === DIGITS && real) || m.reading || "–"}</span>
          </label>
        ))}
      </fieldset>
      {filledIn ? (
        <div className="@container flex flex-col gap-3 rounded-[1.25rem] border bg-background px-3 py-3.5 has-[[aria-invalid=true]]:border-destructive has-[input:focus]:border-foreground md:bg-[#0A0A0A]">
          <div className="group relative flex flex-col gap-3">
            <label htmlFor="live-reading" className="text-base font-semibold">
              What does {filledIn.name} read now?
            </label>
            <DigitWindows entry={real} before={filledIn.reading} given={keyed.length > DIGITS - given ? 0 : given} />
            <input
              key={filledIn.id}
              id="live-reading"
              autoFocus
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              enterKeyHint="done"
              autoComplete="off"
              value={keyed}
              onKeyDown={(e) => {
                if (e.key === "Enter") save();
              }}
              aria-describedby="live-reading-hint"
              aria-invalid={check.state === "lower" ? true : undefined}
              onChange={(e) => setKeyed(keptDigits(e.currentTarget.value, last, given))}
              onSelect={(e) => cursorAtEnd(e.currentTarget)}
              className="absolute inset-0 size-full cursor-pointer text-base opacity-0"
            />
          </div>
          <p id="live-reading-hint" aria-live="polite" className="min-h-5 text-[0.8125rem] font-medium">
            {turned ? (
              <span className="text-status-soon">Lower than last time, so it counts as {formatKwh(toCents(real))}. Check it.</span>
            ) : real.length === DIGITS && check.state === "lower" ? (
              <span className="text-destructive">Lower than the last reading ({formatKwh(check.last)}). Check the number.</span>
            ) : real.length === DIGITS && check.state === "ok" && check.delta !== null ? (
              <span className="text-status-ok">+{formatKwh(check.delta)} since the last reading</span>
            ) : (
              <span className="font-normal text-muted-foreground">{keyed ? digitsLeft(keyed.length, given) : <>It was filled in with its last reading, and the live meter moves.</>}</span>
            )}
          </p>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <SaveButton type="button" phase={saved ? "saved" : pending ? "saving" : "idle"} disabled={!ready} onClick={save} onSaved={onDone}>
        {turned && queried === real ? "Save anyway" : "Save"}
      </SaveButton>
      <Button variant="ghost" disabled={pending || saved} onClick={onDone}>
        Not now
      </Button>
    </div>
  );
}
