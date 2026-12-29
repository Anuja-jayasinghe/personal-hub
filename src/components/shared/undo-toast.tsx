"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { createPendingDeletes, UNDO_WINDOW_MS } from "@/components/shared/pending-deletes";
import { Button } from "@/components/ui/button";

/** Without `undo` it is only a message: no ring and no button. */
type Toast = { id: number; text: string; undo?: () => Promise<void> };
type Show = (text: string, undo?: () => Promise<void>) => void;

type DeleteSoon = (id: string, text: string, run: () => Promise<void>) => void;

const ToastContext = createContext<{ show: Show; deleteSoon: DeleteSoon; gone: ReadonlySet<string> }>({ show: () => {}, deleteSoon: () => {}, gone: new Set() });

/**
 * The Undo message (C350): a pill above the phone's menu with one sentence, a ring that empties over 6
 * seconds and Undo. It lives at the top of the app, so it survives the page refreshing after the action it
 * can undo. Show it with `useUndoToast()`.
 */
export function UndoToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [mounted, setMounted] = useState(false);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- the portal target only exists in the browser
  useEffect(() => setMounted(true), []);

  const hide = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setToast(null);
  }, []);

  const show = useCallback<Show>(
    (text, undo) => {
      if (timer.current) clearTimeout(timer.current);
      setToast({ id: Date.now(), text, undo });
      timer.current = setTimeout(hide, UNDO_WINDOW_MS);
    },
    [hide],
  );

  useEffect(() => () => (timer.current ? clearTimeout(timer.current) : undefined), []);

  /** Records hidden while their Undo is still open, or already deleted. */
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  // Held here, at the top of the app, so a delete still happens after the person moves to another page.
  const [schedule] = useState(() => createPendingDeletes(setGone));
  const deleteSoon = useCallback<DeleteSoon>(
    (id, text, run) => {
      const undo = schedule(id, run, () => show("That did not delete."));
      show(text, async () => undo());
    },
    [schedule, show],
  );
  const value = useMemo(() => ({ show, deleteSoon, gone }), [show, deleteSoon, gone]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {mounted && toast
        ? createPortal(
            <div
              key={toast.id}
              role="status"
              className="fixed inset-x-4 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-50 mx-auto flex min-h-[2.875rem] w-fit items-center gap-2.5 rounded-full border border-input bg-popover py-1 pr-1 pl-4 text-sm font-medium shadow-[0_1.25rem_2.5rem_-1.25rem_rgb(0_0_0/0.8)] motion-safe:animate-[hub-toast-in_0.3s_ease-out_both] md:bottom-6"
            >
              <span className="pr-2">{toast.text}</span>
              {toast.undo ? (
                <>
                  {/* The ring empties over the time the message stays. */}
                  <svg aria-hidden viewBox="0 0 36 36" className="size-5 shrink-0 -rotate-90 fill-none">
                    <circle cx="18" cy="18" r="15.915" strokeWidth="4" className="stroke-foreground/20" />
                    <circle cx="18" cy="18" r="15.915" strokeWidth="4" strokeDasharray="100" className="stroke-foreground motion-safe:animate-[hub-ring_6s_linear_forwards]" />
                  </svg>
                  <Button
                    size="sm"
                    className="rounded-full"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        await toast.undo?.();
                        // Leave a message the undo itself put up (why it failed).
                        setToast((current) => (current?.id === toast.id ? null : current));
                      })
                    }
                  >
                    {pending ? "Undoing…" : "Undo"}
                  </Button>
                </>
              ) : null}
            </div>,
            document.body,
          )
        : null}
    </ToastContext.Provider>
  );
}

/** Shows the Undo message: `show("Meter B's Nov bill is paid.", async () => { ... })`. */
export function useUndoToast(): Show {
  return useContext(ToastContext).show;
}

/** Hides `id` at once and runs the delete when its Undo message has gone (C350). */
export function useDeleteSoon(): DeleteSoon {
  return useContext(ToastContext).deleteSoon;
}

/** Leaves out a row whose record is waiting to be deleted. */
export function UnlessDeleted({ id, children }: { id: string; children: ReactNode }) {
  return useContext(ToastContext).gone.has(id) ? null : children;
}
