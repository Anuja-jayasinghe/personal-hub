/** How long the Undo message stays up, and so how long a delete waits (DESIGN.md, C350). */
export const UNDO_WINDOW_MS = 6000;

/**
 * Deletes that wait for their Undo (C350). A record is hidden at once and really deleted when the window
 * closes. One timer per record: asking twice restarts it, so Undo can never leave an older one running.
 */
export function createPendingDeletes(onChange: (hidden: ReadonlySet<string>) => void, delayMs: number = UNDO_WINDOW_MS) {
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const hidden = new Set<string>();
  const set = (id: string, hide: boolean) => {
    if (hide) hidden.add(id);
    else hidden.delete(id);
    onChange(new Set(hidden));
  };
  /** Hides `id` and runs the delete later. Returns the Undo. */
  return function schedule(id: string, run: () => Promise<void>, onFail: () => void): () => void {
    clearTimeout(timers.get(id));
    set(id, true);
    timers.set(
      id,
      setTimeout(() => {
        timers.delete(id);
        run().catch(() => {
          set(id, false);
          onFail();
        });
      }, delayMs),
    );
    return () => {
      // Too late once the delete has started: the record stays hidden.
      if (!timers.has(id)) return;
      clearTimeout(timers.get(id));
      timers.delete(id);
      set(id, false);
    };
  };
}
