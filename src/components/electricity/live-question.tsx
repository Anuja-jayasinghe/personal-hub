"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { SaveButton } from "@/components/shared/save-button";
import { Button } from "@/components/ui/button";
import { switchLiveMeter } from "@/features/electricity/actions";

/**
 * After the readings are saved: which meter is the house on? Each shows its new reading and nothing is
 * chosen for you (C217). Choosing the meter already live changes nothing.
 */
export function LiveQuestion({ meters, liveId, date, onDone }: { meters: { id: string; name: string; reading: string }[]; liveId: string | null; date: string; onDone: () => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const question = useRef<HTMLLegendElement>(null);
  useEffect(() => question.current?.focus(), []);

  const save = () =>
    startTransition(async () => {
      if (!picked || saved) return;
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
            <span className="font-mono text-2xl font-semibold tabular-nums">{m.reading || "–"}</span>
          </label>
        ))}
      </fieldset>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <SaveButton type="button" phase={saved ? "saved" : pending ? "saving" : "idle"} disabled={!picked} onClick={save} onSaved={onDone}>
        Save
      </SaveButton>
      <Button variant="ghost" disabled={pending || saved} onClick={onDone}>
        Not now
      </Button>
    </div>
  );
}
