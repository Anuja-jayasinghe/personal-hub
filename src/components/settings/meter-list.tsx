"use client";

import { ChevronDown, Pencil, Plus } from "lucide-react";
import { useTransition } from "react";
import { SwitchLiveButton } from "@/components/electricity/live-switch";
import { MeterForm } from "@/components/electricity/meter-form";
import { SettingsSection } from "@/components/settings/settings-ui";
import { HoldButton } from "@/components/shared/hold-button";
import { HOLD_SECONDS } from "@/components/shared/hold";
import { SheetButton } from "@/components/shared/sheet-button";
import { useUndoToast } from "@/components/shared/undo-toast";
import { Button } from "@/components/ui/button";
import type { ElectricityMeter } from "@/db/schema";
import { archiveMeter, createMeter, deleteMeter, unarchiveMeter, updateMeter } from "@/features/electricity/actions";
import { liveForText, type LiveMeter } from "@/features/electricity/live";
import { formatDate } from "@/lib/format";

type Meter = Pick<ElectricityMeter, "id" | "name" | "accountNumber" | "notes" | "archivedAt" | "createdAt" | "updatedAt">;
type House = { meters: Meter[]; live: LiveMeter | null; today: string };

const dataOf = (meter: Meter) => {
  const fd = new FormData();
  fd.set("id", meter.id);
  return fd;
};

/** What the pencil opens (C462): the details, and under them archive (with Undo) and delete, both held. */
function MeterSheet({ meter, since, today, close }: { meter: Meter; since: string | null; today: string; close: () => void }) {
  const [busy, startTransition] = useTransition();
  const showUndo = useUndoToast();
  const archive = () => {
    close();
    showUndo(`${meter.name} archived.`, () => unarchiveMeter(dataOf(meter)));
    startTransition(() => archiveMeter(dataOf(meter)));
  };
  return (
    <div className="flex flex-col gap-4">
      {since ? (
        <p className="-mt-2 text-[0.8125rem] text-muted-foreground">
          Live {liveForText(since, today)} · switched on {formatDate(since)}
        </p>
      ) : null}
      {meter.archivedAt ? null : <MeterForm action={updateMeter} meter={meter as ElectricityMeter} onDone={close} />}
      <div className="flex flex-col gap-2.5 border-t border-raised pt-4">
        {meter.archivedAt ? null : <HoldButton label="Archive" doneLabel="Archived" seconds={HOLD_SECONDS.undoable} disabled={busy} onDone={archive} />}
        <HoldButton
          label="Hold to delete for good"
          seconds={HOLD_SECONDS.forGood}
          disabled={busy}
          className="border-status-overdue/45"
          onDone={() =>
            startTransition(async () => {
              await deleteMeter(dataOf(meter));
              close();
            })
          }
        />
        <p className="text-xs text-muted-foreground">
          Deleting takes all its readings and bills with it and can&apos;t be undone.{meter.archivedAt ? "" : " Archiving keeps them."}
        </p>
      </div>
    </div>
  );
}

/** One meter: its name (with LIVE when it carries the house), Make live, and a pencil for the rest. */
function MeterRow({ meter, meters, live, today }: House & { meter: Meter }) {
  const [busy, startTransition] = useTransition();
  const current = live ? (meters.find((m) => m.id === live.meterId) ?? null) : null;
  const isLive = current?.id === meter.id;
  return (
    <li className="flex min-h-16 items-center gap-2 py-2">
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className="min-w-0 text-sm break-words">{meter.name}</span>
        {isLive ? <span className="rounded-full border px-2 py-0.5 font-mono text-[0.625rem] tracking-[0.12em] text-muted-foreground">LIVE</span> : null}
      </span>
      {meter.archivedAt ? (
        <Button type="button" variant="outline" disabled={busy} onClick={() => startTransition(() => unarchiveMeter(dataOf(meter)))}>
          Bring back
        </Button>
      ) : meters.length > 1 && !isLive ? (
        // Asks which day it happened first, and keeps the history (C102).
        <SwitchLiveButton target={meter} current={current} since={current ? live!.since : null} today={today} label="Make live" />
      ) : null}
      <SheetButton
        label={
          <>
            <Pencil aria-hidden className="size-4" />
            <span className="sr-only">Edit {meter.name}</span>
          </>
        }
        title={meter.archivedAt ? meter.name : "Edit meter"}
        crumb={`/ Meters / ${meter.id}`}
        bare
        grow
        plus={false}
        variant="ghost"
        className="size-11 px-0"
      >
        {(close) => <MeterSheet meter={meter} since={isLive ? live!.since : null} today={today} close={close} />}
      </SheetButton>
    </li>
  );
}

const card = "flex flex-col divide-y divide-raised rounded-2xl border bg-card px-4";

/**
 * The meters on Meters and rules (S.2a, C106; board Sm, C462): everything about a meter is set up here,
 * including which one is live. Archived meters are tucked below, since they are rare.
 */
export function MeterList({ meters, archived, live, today }: House & { archived: Meter[] }) {
  return (
    <SettingsSection
      label="Meters"
      action={
        <SheetButton
          label={
            <>
              <Plus aria-hidden className="size-4" /> Add<span className="sr-only"> a meter</span>
            </>
          }
          title="Add a meter"
          crumb="/ Meters / New meter"
          bare
          grow
          plus={false}
          variant="default"
          className="min-h-11 rounded-[0.875rem]"
        >
          {(close) => <MeterForm action={createMeter} onDone={close} />}
        </SheetButton>
      }
    >
      {meters.length > 0 ? (
        <ul className={card}>
          {meters.map((m) => (
            <MeterRow key={m.id} meter={m} meters={meters} live={live} today={today} />
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border bg-card px-4 py-3.5 text-sm text-muted-foreground">No meter yet.</p>
      )}

      {archived.length > 0 ? (
        <details className="group/archived rounded-2xl border bg-card px-4">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            Archived meters ({archived.length})
            <ChevronDown aria-hidden className="size-4 transition-transform group-open/archived:rotate-180 motion-reduce:transition-none" />
          </summary>
          <ul className="flex flex-col divide-y divide-raised border-t border-raised">
            {archived.map((m) => (
              <MeterRow key={m.id} meter={m} meters={meters} live={live} today={today} />
            ))}
          </ul>
        </details>
      ) : null}
    </SettingsSection>
  );
}
