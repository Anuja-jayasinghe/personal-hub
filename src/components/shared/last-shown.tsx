"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";

/** The lists whose loading screen draws as many frames as the page had last time on this device. */
type List = "vehicles" | "warranties" | "cheques" | "more";
/** More than fit on any screen; the exact number is nobody's business but the page's. */
const MOST = 16;

const key = (list: List) => `hub-shown-${list}`;
const never = () => () => {};
const read = (list: List) => {
  try {
    const kept = window.localStorage.getItem(key(list));
    const count = Number(kept);
    return kept !== null && Number.isInteger(count) && count >= 0 ? Math.min(count, MOST) : null;
  } catch {
    return null;
  }
};

/** How many there were, or null when this device has not shown them yet. */
export const useLastShown = (list: List) => useSyncExternalStore(never, () => read(list), () => null);

/** On the page: keeps only how many there are, never what they are. Draws nothing. */
export function KeepShown({ list, count }: { list: List; count: number }) {
  useEffect(() => {
    try {
      window.localStorage.setItem(key(list), String(Math.min(count, MOST)));
    } catch {}
  }, [list, count]);
  return null;
}

/** On a loading screen: the page's "Add" as it will stand there. An empty page has its button in the middle instead. */
export function StillAdd({ list, children }: { list: List; children: ReactNode }) {
  return useLastShown(list) === 0 ? null : (
    <span inert className="contents">
      {children}
    </span>
  );
}
