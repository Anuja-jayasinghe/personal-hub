"use client";

import { useSyncExternalStore } from "react";
import { Slot } from "@/components/shared/slot";
import { dayStamp } from "@/features/home/home";
import { todayInAppTz } from "@/lib/format";

const never = () => () => {};

/**
 * What the browser can say by itself, such as the day; undefined while the page is still HTML. A loading screen reads
 * the clock this way: one that waits for the request is not there at once, and the plain grey page shows instead (C468).
 */
export const useNow = (read: () => string) => useSyncExternalStore(never, read, () => undefined);

/** The day above a title, on a loading screen. */
export function StampNow() {
  return useNow(() => dayStamp(todayInAppTz())) ?? <Slot w={5.5} />;
}
