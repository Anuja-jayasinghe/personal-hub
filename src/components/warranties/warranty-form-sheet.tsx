"use client";

import { Pencil, Plus } from "lucide-react";
import { SheetButton } from "@/components/shared/sheet-button";
import { WarrantyForm, type FormValues } from "@/components/warranties/warranty-form";

/** "+ Add" on the wall (C436, C458): the form grows out of the button, like every other form here. */
export function AddWarranty({ today, chooseVisibility }: { today: string; chooseVisibility: boolean }) {
  return (
    <SheetButton
      label={
        <>
          <Plus aria-hidden className="size-4" /> Add<span className="sr-only"> an item</span>
        </>
      }
      title="Add an item"
      crumb="/ Warranties / New item"
      bare
      grow
      first
      wide
      plus={false}
      variant="default"
      className="min-h-11 rounded-[0.875rem]"
    >
      {(close) => (
        <WarrantyForm today={today} files={[]} chooseVisibility={chooseVisibility} initial={{ name: "", kind: "other", mode: "length", purchasedOn: today, months: "12", endsOn: "", seller: "", serialNumber: "", visibility: "private" }} onDone={close} />
      )}
    </SheetButton>
  );
}

/** The same form for an item that is kept: "Edit" at the top of its page. */
export function EditWarranty({ initial, today, files, chooseVisibility }: { initial: FormValues & { id: string }; today: string; files: { id: string; fileName: string }[]; chooseVisibility: boolean }) {
  return (
    <SheetButton
      label={
        <>
          <Pencil aria-hidden className="size-4" /> Edit
        </>
      }
      title="Edit item"
      crumb={`/ ${initial.id} / Edit`}
      bare
      grow
      wide
      plus={false}
      variant="outline"
      className="min-h-11 rounded-[0.875rem]"
    >
      {(close) => <WarrantyForm today={today} files={files} chooseVisibility={chooseVisibility} initial={initial} onDone={close} />}
    </SheetButton>
  );
}
