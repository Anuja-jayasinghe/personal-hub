"use client";

import { ChevronDown, MoreHorizontal, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { createBill, addReading } from "@/features/electricity/actions";
import { SheetButton } from "@/components/shared/sheet-button";
import { BillForm } from "@/components/electricity/bill-form";
import { BothReadingsForm, type MeterForEntry } from "@/components/electricity/both-readings-form";
import { ReadingForm } from "@/components/electricity/reading-form";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

/**
 * A button that opens a small floating card attached to it (C78). Click to open; a click outside,
 * Escape or the button again closes it, and focus goes back to the button. `children` may be a
 * function that receives `close`, for forms that should close the card after saving.
 */
export function PopoverButton({
  label,
  ariaLabel,
  variant = "outline",
  icon,
  align = "start",
  className,
  children,
}: {
  /** Extra classes for the button itself (the vehicle header sizes Manage to sit beside Add). */
  className?: string;
  label?: string;
  ariaLabel?: string;
  variant?: "outline" | "ghost" | "default";
  icon?: "plus" | "more" | "chevron";
  align?: "start" | "end";
  children: ReactNode | ((close: () => void) => ReactNode);
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button type="button" variant={variant} size={label ? "sm" : "icon-sm"} aria-label={ariaLabel} className={className} />}>
        {icon === "plus" ? <Plus aria-hidden /> : null}
        {label}
        {icon === "more" ? <MoreHorizontal aria-hidden /> : null}
        {icon === "chevron" ? <ChevronDown aria-hidden /> : null}
      </PopoverTrigger>
      <PopoverContent align={align} aria-label={ariaLabel ?? label} className="@container">
        {typeof children === "function" ? children(close) : children}
      </PopoverContent>
    </Popover>
  );
}

/** "+ Add reading": one meter's reading in a bottom sheet that closes itself after saving (R.3b). */
export function AddReadingButton({ meterId, meterName, defaultDate }: { meterId: string; meterName: string; defaultDate: string }) {
  return (
    <SheetButton label="Add reading" title={`Read ${meterName}`} crumb={`/ ${meterName} / New reading`}>
      {(close) => <ReadingForm action={addReading} meterId={meterId} defaultDate={defaultDate} onDone={close} />}
    </SheetButton>
  );
}

/** "+ Add bill": the bill form in a bottom sheet; the previous reading comes from the last bill (C73). */
export function AddBillButton({
  meterId,
  meterName,
  defaultDate,
  defaultPrevious,
  previousDate,
}: {
  meterId: string;
  meterName: string;
  defaultDate: string;
  defaultPrevious?: string;
  previousDate?: string;
}) {
  return (
    <SheetButton
      label="Add bill"
      title="Add this month's bill"
      crumb={`/ ${meterName} / New bill`}
      description={defaultPrevious !== undefined ? "Copy the figures off the paper bill. The previous reading comes from the last bill." : undefined}
    >
      {(close) => (
        <BillForm action={createBill} meterId={meterId} defaultDate={defaultDate} defaultPrevious={defaultPrevious} previousDate={previousDate} onDone={close} />
      )}
    </SheetButton>
  );
}

/** "Read the meters": every meter's reading in one bottom sheet (2b.1, R.3b), closing itself after saving. The primary action of the page. */
export function AddBothReadingsButton({ meters, liveId, askLive, defaultDate, compact = false }: { meters: MeterForEntry[]; liveId?: string | null; askLive?: boolean; defaultDate: string; compact?: boolean }) {
  return (
    <SheetButton
      label="Read the meters"
      title="Read the meters"
      crumb="/ Electricity / New reading"
      description="Enter what each dial shows. If only one changed, you can review and confirm the previous value for the other."
      variant={compact ? "outline" : "default"}
      size={compact ? "sm" : "lg"}
      plus={compact}
    >
      {(close) => <BothReadingsForm meters={meters} liveId={liveId} askLive={askLive} defaultDate={defaultDate} onDone={close} />}
    </SheetButton>
  );
}
