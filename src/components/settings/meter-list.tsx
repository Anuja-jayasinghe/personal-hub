"use client";

import { Trash2 } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { SwitchLiveButton } from "@/components/electricity/live-switch";
import { MeterForm } from "@/components/electricity/meter-form";
import { SubmitButton } from "@/components/shared/submit-button";
import { useKeepValuesOnError } from "@/components/shared/use-keep-values-on-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ElectricityMeter } from "@/db/schema";
import { archiveMeter, createMeter, deleteMeter, unarchiveMeter, updateMeter } from "@/features/electricity/actions";
import { liveForText, type LiveMeter } from "@/features/electricity/live";
import { initialActionState } from "@/features/shared/types";
import { formatDate } from "@/lib/format";

type Meter = Pick<ElectricityMeter, "id" | "name" | "accountNumber" | "notes" | "archivedAt" | "createdAt" | "updatedAt">;
type House = { meters: Meter[]; live: LiveMeter | null; today: string };

/**
 * One meter (board Sm): its name (with LIVE when it carries the house), Make live and Archive. Tapping
 * the name opens what the board does not draw: edit and delete.
 */
function MeterRow({ meter, meters, live, today }: House & { meter: Meter }) {
  const [open, setOpen] = useState(false);
  const active = !meter.archivedAt;
  const current = live ? (meters.find((m) => m.id === live.meterId) ?? null) : null;
  const isLive = current?.id === meter.id;
  return (
    <li className="flex flex-col">
      <div className="flex min-h-16 flex-wrap items-center gap-2 py-2">
        <button
          type="button"
          aria-expanded={open}
          aria-label={`${meter.name}${isLive ? ", live" : ""}: edit or delete`}
          onClick={() => setOpen((o) => !o)}
          className="flex min-h-11 min-w-24 flex-1 flex-col items-start justify-center gap-1 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="text-sm break-words">{meter.name}</span>
          {isLive ? <span className="rounded-full border px-2 py-0.5 font-mono text-[0.625rem] tracking-[0.12em] text-muted-foreground">LIVE</span> : null}
        </button>
        {active && meters.length > 1 ? (
          isLive ? (
            <Button type="button" variant="outline" disabled>
              Make live
            </Button>
          ) : (
            // Asks which day it happened first, and keeps the history (C102).
            <SwitchLiveButton target={meter} current={current} since={current ? live!.since : null} today={today} label="Make live" />
          )
        ) : null}
        <form action={active ? archiveMeter : unarchiveMeter}>
          <input type="hidden" name="id" value={meter.id} />
          <SubmitButton variant="outline" confirm={active ? `Archive "${meter.name}"? Its readings and bills are kept.` : undefined}>
            {active ? "Archive" : "Bring back"}
          </SubmitButton>
        </form>
      </div>
      {open ? (
        <div className="@container flex flex-col gap-3 pb-4">
          {isLive ? (
            <p className="text-xs text-muted-foreground">
              {liveForText(live!.since, today)} · switched on {formatDate(live!.since)}
            </p>
          ) : null}
          {active ? <MeterForm action={updateMeter} meter={meter as ElectricityMeter} /> : null}
          <form action={deleteMeter}>
            <input type="hidden" name="id" value={meter.id} />
            <SubmitButton variant="ghost" size="sm" confirm={`Permanently delete "${meter.name}" and all its readings and bills? This cannot be undone.`}>
              <Trash2 aria-hidden /> Delete meter
            </SubmitButton>
          </form>
        </div>
      ) : null}
    </li>
  );
}

/** A new meter by name; its account number and notes are added by opening it. */
function AddMeter() {
  const [state, action] = useActionState(createMeter, initialActionState);
  const { formRef, onSubmit } = useKeepValuesOnError(state);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [formRef, state]);
  return (
    <form ref={formRef} action={action} onSubmit={onSubmit} className="flex flex-col gap-2 py-3">
      <div className="flex items-start gap-2">
        <label className="flex min-w-0 flex-1 flex-col">
          <Input name="name" required maxLength={60} aria-label="New meter name" placeholder="New meter name" />
        </label>
        <SubmitButton variant="outline" pendingLabel="Adding…">
          Add
        </SubmitButton>
      </div>
      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}

const card = "flex flex-col divide-y divide-raised rounded-2xl border bg-card px-4";

/**
 * The meters on Meters and rules (S.2a, C106; board Sm): everything about a meter is set up here,
 * including which one is live. Archived meters are tucked below, since they are rare.
 */
export function MeterList({ meters, archived, live, today }: House & { archived: Meter[] }) {
  return (
    <div className="flex flex-col gap-3">
      <ul className={card}>
        {meters.map((m) => (
          <MeterRow key={m.id} meter={m} meters={meters} live={live} today={today} />
        ))}
        <li>
          <AddMeter />
        </li>
      </ul>

      {archived.length > 0 ? (
        <details className="rounded-2xl border bg-card">
          <summary className="cursor-pointer px-4 py-3 text-sm text-muted-foreground">Archived meters ({archived.length})</summary>
          <ul className="flex flex-col divide-y divide-raised border-t px-4">
            {archived.map((m) => (
              <MeterRow key={m.id} meter={m} meters={meters} live={live} today={today} />
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
