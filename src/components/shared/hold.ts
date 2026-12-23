/** Press and hold to delete (C326): the fill after `dt` more seconds, filling while held and draining in 0.4 s once let go. */
export function holdStep(fill: number, held: boolean, dt: number, seconds: number): number {
  const next = fill + (held ? dt / seconds : -dt / 0.4);
  return Math.min(1, Math.max(0, next));
}

/** How long to hold, in seconds: longer for what cannot be undone (C350). */
export const HOLD_SECONDS = { undoable: 1.1, forGood: 2.2 } as const;
