"use client";

import { Plus } from "lucide-react";
import { useRef, useState, type ReactNode, type RefObject } from "react";
import { useSheetDraft } from "@/components/ui/use-sheet-draft";
import { useFirstAdd } from "@/components/shared/first-add";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHandle, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

/**
 * A button that opens a bottom sheet (DESIGN.md, Sheets; boards HAddReadings, HBillForms): a grab
 * handle, a mono breadcrumb, the title in Geist, a close button, then the form. On a wide
 * screen it opens as a larger window in the middle of the screen instead of a strip at the bottom
 * (S.1, owner's list item 6). `children` may be a function that receives `close`, for
 * forms that should close the sheet after saving.
 */
export function SheetButton({
  label,
  title,
  crumb,
  description,
  bare,
  wide,
  variant = "outline",
  size = "default",
  plus = true,
  grow = false,
  first = false,
  className,
  children,
}: {
  label: ReactNode;
  title: string;
  /** The breadcrumb above the title, e.g. "/ Electricity / New reading". */
  crumb: string;
  description?: string;
  /** Only the title on one line with the close button, as on the "Read the meters" board: no breadcrumb. */
  bare?: boolean;
  /** A larger window on a computer, for a form that is the whole job (C423). */
  wide?: boolean;
  variant?: "default" | "outline" | "secondary" | "ghost";
  size?: "default" | "sm" | "lg";
  plus?: boolean;
  /** The sheet grows out of the button and goes back into it (C419, C436), instead of sliding up. */
  grow?: boolean;
  /** The page's own "Add": while the page is empty its form is opened by the empty page's button instead (C467). */
  first?: boolean;
  /** Extra classes for the button itself. */
  className?: string;
  children: ReactNode | ((close: () => void) => ReactNode);
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const page = useFirstAdd();
  const shared = first ? page : null;
  const open = shared ? shared.open : ownOpen;
  const setOpen = shared ? shared.setOpen : setOwnOpen;
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {shared?.empty ? (
        // Keeps the title at its height.
        <span className="min-h-11" />
      ) : (
        <SheetTrigger ref={button} render={<Button type="button" variant={variant} size={size} className={className} />}>
          {plus ? <Plus aria-hidden /> : null}
          {label}
        </SheetTrigger>
      )}
      <SheetBody title={title} crumb={crumb} description={description} bare={bare} wide={wide} growFrom={grow ? (shared?.empty ? shared.button : button) : undefined} close={() => setOpen(false)}>
        {children}
      </SheetBody>
    </Sheet>
  );
}

/**
 * The same sheet without a button of its own, opened and closed by its parent (V.1a: the vehicle's Add
 * menu opens the form the person chose). Use it when something other than a trigger decides to open it.
 */
export function SheetPanel({
  open,
  onOpenChange,
  title,
  crumb,
  description,
  bare,
  growFrom,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  crumb: string;
  description?: string;
  /** Only the title on one line with the close button: no breadcrumb. */
  bare?: boolean;
  /** What was pressed to open it, when it should grow out of that (C419). */
  growFrom?: RefObject<HTMLElement | null>;
  children: ReactNode | ((close: () => void) => ReactNode);
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetBody title={title} crumb={crumb} description={description} bare={bare} growFrom={growFrom} close={() => onOpenChange(false)}>
        {children}
      </SheetBody>
    </Sheet>
  );
}

/** The sheet's content: the grab handle, breadcrumb, title, close button and the form. Shared by both of the above. */
export function SheetBody({
  title,
  crumb,
  description,
  bare = false,
  wide = false,
  growFrom,
  close,
  children,
}: {
  title: string;
  crumb: string;
  description?: string;
  bare?: boolean;
  wide?: boolean;
  growFrom?: RefObject<HTMLElement | null>;
  close: () => void;
  children: ReactNode | ((close: () => void) => ReactNode);
}) {
  const draft = useSheetDraft(crumb, title);
  return (
    <SheetContent
      side="bottom"
      growFrom={growFrom}
      className={`mx-auto max-h-[92svh] w-full max-w-xl gap-0 overflow-y-auto overscroll-contain rounded-t-[1.75rem] border-x-0 border-t border-border bg-card px-4 pt-2.5 pb-[calc(1.75rem+env(safe-area-inset-bottom))] md:my-auto md:max-h-[86svh] ${wide ? "md:max-w-[min(60rem,calc(100vw-4rem))]" : "md:max-w-2xl"} md:rounded-[1.75rem] md:border md:px-8 md:pt-7 md:pb-8 md:data-[side=bottom]:top-0 md:data-[side=bottom]:h-fit md:data-[side=bottom]:bottom-0 ${bare ? "md:px-5 md:pt-3 md:pb-5 [&>[data-slot=sheet-close]]:top-[1.4375rem] md:[&>[data-slot=sheet-close]]:top-2 md:[&>[data-slot=sheet-close]]:right-2.5" : ""}`}
    >
      <SheetHandle />
      {bare ? null : <p className="font-mono text-[0.65625rem] tracking-[0.14em] text-primary uppercase">{crumb}</p>}
      <SheetTitle className="mt-0.5 pr-12 font-display text-[1.625rem] leading-tight font-semibold tracking-tight">{title}</SheetTitle>
      {description ? <SheetDescription className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</SheetDescription> : null}
      <div ref={draft} className="@container mt-4">{typeof children === "function" ? children(close) : children}</div>
    </SheetContent>
  );
}
