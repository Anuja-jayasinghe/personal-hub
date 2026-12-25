"use client";

import { Plus } from "lucide-react";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

/** What the slip is open for: a new bill, or the record it changes. */
export type Writing = { type: "new" } | { type: "item" | "reading" | "payment"; id: string } | null;

const SlipContext = createContext<{ writing: Writing; setWriting: (writing: Writing) => void } | null>(null);

/** Shares the open slip between the page header's button and the papers (boards Bm: "Add a bill" sits in the header). */
export function BillSlipProvider({ children }: { children: ReactNode }) {
  const [writing, setWriting] = useState<Writing>(null);
  const value = useMemo(() => ({ writing, setWriting }), [writing]);
  return <SlipContext value={value}>{children}</SlipContext>;
}

export function useBillSlip() {
  const slip = useContext(SlipContext);
  if (!slip) throw new Error("useBillSlip needs a BillSlipProvider");
  return slip;
}

/** A round + on a phone, "Add a bill" on a computer. */
export function AddBillButton() {
  const { setWriting } = useBillSlip();
  return (
    <button
      type="button"
      aria-label="Add a bill"
      onClick={() => setWriting({ type: "new" })}
      className="flex size-11 shrink-0 items-center justify-center rounded-full border border-input bg-raised text-[0.9375rem] font-semibold outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring md:-my-1 md:h-12 md:w-auto md:border-primary md:bg-primary md:px-6 md:text-primary-foreground md:hover:bg-primary/80"
    >
      <Plus aria-hidden className="size-5 md:hidden" />
      <span className="max-md:hidden">Add a bill</span>
    </button>
  );
}
