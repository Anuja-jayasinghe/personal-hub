"use client";

import { SheetButton } from "@/components/shared/sheet-button";
import { ClaimForm } from "@/components/warranties/claim-form";
import { CoverForm } from "@/components/warranties/cover-form";
import { WarrantyForm } from "@/components/warranties/warranty-form";
import type { WarrantyClaim, WarrantyCover, WarrantyItem } from "@/db/schema";

export function AddWarrantySheet({ chooseVisibility }: { chooseVisibility: boolean }) {
  return (
    <SheetButton label="Add an item" title="Something under warranty" crumb="/ Warranties / New" variant="default">
      {(close) => <WarrantyForm chooseVisibility={chooseVisibility} onDone={close} />}
    </SheetButton>
  );
}

export function EditWarrantySheet({ item, chooseVisibility }: { item: WarrantyItem; chooseVisibility: boolean }) {
  return (
    <SheetButton label="Edit" title="Edit the item" crumb={`/ Warranties / ${item.name}`} plus={false}>
      {(close) => <WarrantyForm item={item} chooseVisibility={chooseVisibility} onDone={close} />}
    </SheetButton>
  );
}

export function CoverSheet({ itemId, cover }: { itemId: string; cover?: WarrantyCover }) {
  return (
    <SheetButton label={cover ? "Edit" : "Add cover"} title={cover ? "Edit the cover" : "What else is covered"} crumb="/ Warranties / Cover" variant={cover ? "ghost" : "outline"} size="sm" plus={!cover}>
      {(close) => <CoverForm itemId={itemId} cover={cover} onDone={close} />}
    </SheetButton>
  );
}

export function ClaimSheet({ itemId, claim, today }: { itemId: string; claim?: WarrantyClaim; today: string }) {
  return (
    <SheetButton label={claim ? "Update" : "Log a claim"} title={claim ? "Update the claim" : "A warranty claim"} crumb="/ Warranties / Claim" variant={claim ? "ghost" : "outline"} size="sm" plus={!claim}>
      {(close) => <ClaimForm itemId={itemId} claim={claim} today={today} onDone={close} />}
    </SheetButton>
  );
}
