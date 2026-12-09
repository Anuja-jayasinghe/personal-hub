"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";
import { FileCheck2, ShieldCheck } from "lucide-react";

/** Keep everyday deposits and security blanks in distinct, keyboard-accessible page views. */
export function ChequeTabs({ regular, blank, regularCount, blankCount }: { regular: ReactNode; blank: ReactNode; regularCount: number; blankCount: number }) {
  const [active, setActive] = useState<"regular" | "blank">("regular");
  const moveTab = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = event.key === "ArrowRight" || event.key === "ArrowDown" ? "blank" : event.key === "ArrowLeft" || event.key === "ArrowUp" ? "regular" : event.key === "Home" ? "regular" : event.key === "End" ? "blank" : null;
    if (!next) return;
    event.preventDefault();
    setActive(next);
    event.currentTarget.querySelector<HTMLButtonElement>(`#cheque-tab-${next}`)?.focus();
  };
  return (
    <div>
      <div role="tablist" aria-label="Cheque type" onKeyDown={moveTab} className="mb-4 grid grid-cols-2 gap-1 rounded-2xl border border-border bg-raised/60 p-1.5 shadow-sm">
        <button type="button" role="tab" id="cheque-tab-regular" tabIndex={active === "regular" ? 0 : -1} aria-selected={active === "regular"} aria-controls="cheque-panel-regular" onClick={() => setActive("regular")} className={`group flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${active === "regular" ? "border-primary bg-primary text-primary-foreground shadow-md" : "border-transparent text-foreground/75 hover:border-border hover:bg-card hover:text-foreground"}`}>
          <FileCheck2 aria-hidden className="size-4" /><span>Deposit cheques</span><span className={`min-w-6 rounded-full px-1.5 py-0.5 text-xs tabular-nums ${active === "regular" ? "bg-primary-foreground/20 text-primary-foreground" : "bg-background/70 text-muted-foreground group-hover:bg-background"}`}>{regularCount}</span>
        </button>
        <button type="button" role="tab" id="cheque-tab-blank" tabIndex={active === "blank" ? 0 : -1} aria-selected={active === "blank"} aria-controls="cheque-panel-blank" onClick={() => setActive("blank")} className={`group flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${active === "blank" ? "border-primary bg-primary text-primary-foreground shadow-md" : "border-transparent text-foreground/75 hover:border-border hover:bg-card hover:text-foreground"}`}>
          <ShieldCheck aria-hidden className="size-4" /><span>Blank · security</span><span className={`min-w-6 rounded-full px-1.5 py-0.5 text-xs tabular-nums ${active === "blank" ? "bg-primary-foreground/20 text-primary-foreground" : "bg-background/70 text-muted-foreground group-hover:bg-background"}`}>{blankCount}</span>
        </button>
      </div>
      <section role="tabpanel" id="cheque-panel-regular" aria-labelledby="cheque-tab-regular" hidden={active !== "regular"} className={active === "regular" ? "cheque-panel-enter" : undefined}>{regular}</section>
      <section role="tabpanel" id="cheque-panel-blank" aria-labelledby="cheque-tab-blank" hidden={active !== "blank"} className={active === "blank" ? "cheque-panel-enter" : undefined}>{blank}</section>
    </div>
  );
}
