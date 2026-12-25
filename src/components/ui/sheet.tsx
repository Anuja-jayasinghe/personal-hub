"use client"

import * as React from "react"
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { useGrowFrom } from "@/components/ui/use-grow-from"
import { useSheetDrag } from "@/components/ui/use-sheet-drag"
import { XIcon } from "lucide-react"

function Sheet({ ...props }: SheetPrimitive.Root.Props) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({ ...props }: SheetPrimitive.Trigger.Props) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({ ...props }: SheetPrimitive.Close.Props) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({ ...props }: SheetPrimitive.Portal.Props) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({ className, ...props }: SheetPrimitive.Backdrop.Props) {
  return (
    <SheetPrimitive.Backdrop
      data-slot="sheet-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-black/10 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 supports-backdrop-filter:backdrop-blur-xs",
        className
      )}
      {...props}
    />
  )
}

/** Fields that open a picker when focused: on a phone that picker would cover the sheet the moment it opens. */
const PICKER_TYPES = new Set(["date", "time", "month", "week", "datetime-local"])
const FIRST_TABBABLE =
  'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])'

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  growFrom,
  ...props
}: SheetPrimitive.Popup.Props & {
  side?: "top" | "right" | "bottom" | "left"
  showCloseButton?: boolean
  /** What was pressed: the sheet grows out of it and goes back into it (C419), instead of sliding up. */
  growFrom?: React.RefObject<HTMLElement | null>
}) {
  // A bottom sheet closes on a swipe down from its top area (issue #176): through the dialog's own Close
  // button, so focus, scroll lock and onOpenChange behave exactly as for the X or Escape.
  const closeRef = React.useRef<HTMLButtonElement>(null)
  const dragRef = useSheetDrag(side === "bottom", () => closeRef.current?.click())
  const growRef = useGrowFrom(growFrom)
  const popupRef = React.useRef<HTMLElement | null>(null)
  const setPopup = React.useCallback(
    (el: HTMLElement | null) => {
      popupRef.current = el
      dragRef(el)
      growRef(el)
    },
    [dragRef, growRef]
  )
  // Focus goes to the first field on open (the dialog's default), except that on a touch screen a date field is
  // never focused automatically: iOS would open the date picker straight away. The sheet itself takes the focus
  // then (what the dialog already does for a sheet opened by touch); text fields keep their focus as before.
  const initialFocus = (openType: string) => {
    const popup = popupRef.current
    const first = popup?.querySelector<HTMLElement>(FIRST_TABBABLE)
    const touch = openType === "touch" || openType === "pen" || (typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches)
    if (popup && touch && first instanceof HTMLInputElement && PICKER_TYPES.has(first.type)) return popup
    return true
  }
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Popup
        ref={setPopup}
        initialFocus={initialFocus}
        data-slot="sheet-content"
        data-side={side}
        className={cn(
          "fixed z-50 flex flex-col gap-4 bg-popover bg-clip-padding text-sm text-popover-foreground shadow-lg transition duration-200 ease-in-out data-ending-style:opacity-0 data-starting-style:opacity-0 data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:border-t data-[side=bottom]:data-ending-style:translate-y-[2.5rem] data-[side=bottom]:data-starting-style:translate-y-[2.5rem] data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-r data-[side=left]:data-ending-style:translate-x-[-2.5rem] data-[side=left]:data-starting-style:translate-x-[-2.5rem] data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-l data-[side=right]:data-ending-style:translate-x-[2.5rem] data-[side=right]:data-starting-style:translate-x-[2.5rem] data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:border-b data-[side=top]:data-ending-style:translate-y-[-2.5rem] data-[side=top]:data-starting-style:translate-y-[-2.5rem] data-[side=left]:sm:max-w-sm data-[side=right]:sm:max-w-sm",
          growFrom && "transition-none data-ending-style:opacity-100 data-starting-style:opacity-100 data-[side=bottom]:data-ending-style:translate-y-0 data-[side=bottom]:data-starting-style:translate-y-0",
          className
        )}
        {...props}
      >
        {children}
        {side === "bottom" && !showCloseButton && (
          <SheetPrimitive.Close ref={closeRef} className="hidden" tabIndex={-1} aria-hidden />
        )}
        {showCloseButton && (
          <SheetPrimitive.Close
            ref={closeRef}
            data-slot="sheet-close"
            render={
              <Button
                variant="ghost"
                className="absolute top-1.5 right-1.5 size-11"
                size="icon-sm"
              />
            }
          >
            <XIcon
            />
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Popup>
    </SheetPortal>
  )
}

/**
 * The grab handle at the top of a phone's bottom sheet (DESIGN.md, 40 by 5). It looks the same as it always did;
 * it now also marks where to swipe down to close (`useSheetDrag`), with a wider tap area and no browser panning
 * of its own, and a window on a wide screen has none.
 */
function SheetHandle({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden
      data-slot="sheet-handle"
      className={cn(
        "relative mx-auto mb-3 block h-[0.3125rem] w-10 touch-none rounded-full bg-border after:absolute after:-inset-x-10 after:-inset-y-3 after:content-[''] md:hidden",
        className
      )}
      {...props}
    />
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-0.5 p-4", className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("mt-auto flex flex-col gap-2 p-4", className)}
      {...props}
    />
  )
}

function SheetTitle({ className, ...props }: SheetPrimitive.Title.Props) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn(
        "font-heading text-base font-medium text-foreground",
        className
      )}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: SheetPrimitive.Description.Props) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHandle,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
