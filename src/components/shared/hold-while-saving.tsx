"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

const HoldContext = createContext<(() => () => void) | null>(null);

/**
 * Leaves its part of the page as it is while a form inside is saving. The fresh page arrives together with the
 * answer, and often without the button the form was opened from ("Renew" goes once it is renewed), which would
 * take the open form away before it has said "Saved" (C434). The fresh page shows as soon as the form is gone.
 */
export function HoldWhileSaving({ children }: { children: ReactNode }) {
  const [held, setHeld] = useState<{ node: ReactNode; forms: number } | null>(null);
  const latest = useRef(children);
  useEffect(() => {
    latest.current = children;
  }, [children]);
  const hold = useCallback(() => {
    const node = latest.current;
    setHeld((h) => (h ? { ...h, forms: h.forms + 1 } : { node, forms: 1 }));
    return () => setHeld((h) => (h && h.forms > 1 ? { ...h, forms: h.forms - 1 } : null));
  }, []);
  return <HoldContext value={hold}>{held ? held.node : children}</HoldContext>;
}

/** For the save button: holds the page around it, if that asked for it, while `active` and until it is gone. */
export function useHoldWhileSaving(active: boolean) {
  const hold = useContext(HoldContext);
  useEffect(() => (active ? hold?.() : undefined), [active, hold]);
}
