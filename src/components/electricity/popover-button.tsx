"use client";

import { ChevronDown, MoreHorizontal, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { SheetButton } from "@/components/shared/sheet-button";
import { BothReadingsForm, type MeterForEntry } from "@/components/electricity/both-readings-form";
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

/**
 * "Read the meters": every meter's reading in one bottom sheet (2b.1, R.3b), closing itself after saving. A
 * white pill in the header on a computer, a quiet full-width button in the page on a phone (C222).
 */
export function AddBothReadingsButton({ meters, liveId, askLive, defaultDate, place }: { meters: MeterForEntry[]; liveId?: string | null; askLive?: boolean; defaultDate: string; place: "header" | "page" }) {
  return (
    <SheetButton
      label="Read the meters"
      title="Read the meters"
      crumb="/ Electricity / New reading"
      description="Enter what each dial shows. If only one changed, you can review and confirm the previous value for the other."
      variant={place === "header" ? "default" : "secondary"}
      size="lg"
      plus={false}
      className={place === "header" ? "-my-1 hidden rounded-full px-6 md:inline-flex" : "h-[3.375rem] w-full rounded-2xl border-foreground/40 text-base md:hidden"}
    >
      {(close) => <BothReadingsForm meters={meters} liveId={liveId} askLive={askLive} defaultDate={defaultDate} onDone={close} />}
    </SheetButton>
  );
}
