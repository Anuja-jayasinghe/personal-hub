"use client";

import { useState } from "react";
import { BillForm } from "@/components/electricity/bill-form";
import { BillItemForm } from "@/components/bills/bill-item-form";
import { NoteForm } from "@/components/shared/note-form";
import { SheetButton } from "@/components/shared/sheet-button";
import { TaskForm } from "@/components/shared/task-form";
import { createBill } from "@/features/electricity/actions";
import { createBillItem } from "@/features/bills/actions";
import { createNote, createTask } from "@/features/shared/actions";
import type { OwnerRef } from "@/lib/owners";

/**
 * The "add" forms for tasks, notes and bills as bottom sheets (R.5b; boards HTasksNotes, HBills).
 * Client wrappers, because a sheet closes itself after saving and the panels render on the server.
 */

export function AddTaskSheet({ owner, itemName = "task" }: { owner: OwnerRef | null; itemName?: string }) {
  return (
    <SheetButton label={`Add a ${itemName}`} title={`Add a ${itemName}`} crumb={`/ Tasks / New ${itemName}`} variant="default">
      {(close) => <TaskForm action={createTask} owner={owner} addLabel={`Save ${itemName}`} onDone={close} />}
    </SheetButton>
  );
}

export function AddNoteSheet({ owner, quiet = false }: { owner: OwnerRef | null; quiet?: boolean }) {
  return (
    <SheetButton label="Add a note" title="Add a note" crumb="/ Notes / New note" variant={quiet ? "outline" : "default"}>
      {(close) => <NoteForm action={createNote} owner={owner} onDone={close} />}
    </SheetButton>
  );
}

export type ElectricityBillMeter = {
  id: string;
  label: string;
  previousReading?: string;
  previousDate?: string;
};

const CHOICES = [
  {
    key: "electricity",
    title: "Electricity bill",
    hint: "Enter the meter readings and amount once. Both Bills and Electricity use it.",
  },
  {
    key: "recurring",
    title: "Recurring bill or subscription",
    hint: "Internet, water, insurance or a subscription.",
  },
  {
    key: "once",
    title: "A one-time bill",
    hint: "A repair, school fees or another single payment.",
  },
] as const;

type BillChoice = (typeof CHOICES)[number]["key"];
type BillEntryOptions = {
  defaultDate: string;
  canAddItems: boolean;
  electricityMeters: ElectricityBillMeter[] | null;
};

function AddBillChoice({ defaultDate, canAddItems, electricityMeters, close }: BillEntryOptions & { close: () => void }) {
  const [mode, setMode] = useState<BillChoice | null>(null);
  const [meterId, setMeterId] = useState(electricityMeters?.length === 1 ? electricityMeters[0].id : "");
  const meter = electricityMeters?.find((m) => m.id === meterId);

  if (mode === null) {
    return (
      <div className="grid gap-2">
        {CHOICES.filter((c) => c.key === "electricity" ? electricityMeters !== null : canAddItems).map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setMode(c.key)}
            className="flex flex-col gap-1 rounded-xl border bg-background px-4 py-3 text-left outline-none hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="font-semibold">{c.title}</span>
            <span className="text-sm text-muted-foreground">{c.hint}</span>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={() => setMode(null)} className="hit-44 self-start rounded-md text-sm text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
        ← {CHOICES.find((choice) => choice.key === mode)?.title} · change
      </button>
      {mode === "electricity" ? (
        <>
          {electricityMeters?.length ? (
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">Meter on the bill</span>
              <select value={meterId} onChange={(event) => setMeterId(event.target.value)} className="min-h-11 w-full rounded-lg border bg-background px-3 text-base">
                <option value="" disabled>Choose a meter</option>
                {electricityMeters.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
              </select>
            </label>
          ) : <p className="text-sm text-muted-foreground">Add an active meter before recording an electricity bill.</p>}
          {meter ? (
            <BillForm key={meter.id} action={createBill} meterId={meter.id} defaultDate={defaultDate}
              defaultPrevious={meter.previousReading} previousDate={meter.previousDate} onDone={close} />
          ) : null}
        </>
      ) : <BillItemForm action={createBillItem} defaultDate={defaultDate} onDone={close} mode={mode} />}
    </div>
  );
}

export function AddBillItemSheet(options: BillEntryOptions) {
  return (
    <SheetButton label="Add to Bills" title="What are you adding?" crumb="/ Bills / New" variant="default">
      {(close) => <AddBillChoice {...options} close={close} />}
    </SheetButton>
  );
}
