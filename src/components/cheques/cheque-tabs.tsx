"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";

/** Keep everyday deposits and security blanks in distinct, keyboard-accessible page views. */
export function ChequeTabs({ regular, blank }: { regular: ReactNode; blank: ReactNode }) {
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
      <div role="tablist" aria-label="Cheque type" onKeyDown={moveTab} className="mb-4 grid grid-cols-2 gap-1 rounded-2xl border bg-raised/50 p-1">
        <button type="button" role="tab" id="cheque-tab-regular" tabIndex={active === "regular" ? 0 : -1} aria-selected={active === "regular"} aria-controls="cheque-panel-regular" onClick={() => setActive("regular")} className="min-h-11 rounded-xl px-3 text-sm font-medium text-muted-foreground transition-colors aria-selected:bg-card aria-selected:text-foreground aria-selected:shadow-sm">Deposit cheques</button>
        <button type="button" role="tab" id="cheque-tab-blank" tabIndex={active === "blank" ? 0 : -1} aria-selected={active === "blank"} aria-controls="cheque-panel-blank" onClick={() => setActive("blank")} className="min-h-11 rounded-xl px-3 text-sm font-medium text-muted-foreground transition-colors aria-selected:bg-card aria-selected:text-foreground aria-selected:shadow-sm">Blank · security</button>
      </div>
      <section role="tabpanel" id="cheque-panel-regular" aria-labelledby="cheque-tab-regular" hidden={active !== "regular"}>{regular}</section>
      <section role="tabpanel" id="cheque-panel-blank" aria-labelledby="cheque-tab-blank" hidden={active !== "blank"}>{blank}</section>
    </div>
  );
}
