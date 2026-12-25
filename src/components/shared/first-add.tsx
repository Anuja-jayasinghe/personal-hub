"use client";

import { createContext, useContext, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Button } from "@/components/ui/button";

type FirstAdd = { empty: boolean; open: boolean; setOpen: (open: boolean) => void; button: RefObject<HTMLButtonElement | null> };

const FirstAddContext = createContext<FirstAdd | null>(null);

/** What the "Add" button of a page needs to know when the page may be empty (null anywhere else). */
export const useFirstAdd = () => useContext(FirstAddContext);

/**
 * Around a page that may have nothing on it yet. The form belongs to the "Add" in the header, which stays in place when
 * the first save fills the page, so a photo still on its way, or its "Save again", is not lost. While the page is empty
 * that button is not drawn, and the one on the empty page (`FirstAddButton`) opens the form instead.
 */
export function FirstAddProvider({ empty, children }: { empty: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const value = useMemo(() => ({ empty, open, setOpen, button }), [empty, open]);
  return <FirstAddContext value={value}>{children}</FirstAddContext>;
}

/** The one button on an empty page. */
export function FirstAddButton({ children }: { children: ReactNode }) {
  const first = useFirstAdd();
  return (
    <Button ref={first?.button} type="button" aria-haspopup="dialog" onClick={() => first?.setOpen(true)} className="min-h-12.5 min-w-45 rounded-[0.875rem] px-6 text-base font-semibold">
      {children}
    </Button>
  );
}
