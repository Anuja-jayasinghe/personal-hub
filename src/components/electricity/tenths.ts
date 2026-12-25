/** The digit a meter's tenths wheel holds on this device, and when it may change next (C225). */
export type HeldTenths = { d: number; next: number };

const isDigit = (d: unknown): d is number => typeof d === "number" && d >= 1 && d <= 9;

/**
 * The digit to show (C225, C406): the one held, unless there is none, it is due to change, or a meter beside it
 * shows the same one. A new digit is random from 1 to 9, never the old one and never one shown beside it.
 */
export function pickTenths(held: HeldTenths | null, beside: number[], due: boolean, now: number, random: () => number = Math.random): HeldTenths {
  const good = held !== null && isDigit(held.d);
  if (good && !due && !beside.includes(held.d)) return held;
  const all = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !good || d !== held.d);
  const free = all.filter((d) => !beside.includes(d));
  const from = free.length > 0 ? free : all;
  return { d: from[Math.floor(random() * from.length)], next: now + (60 + random() * 60) * 60_000 };
}

/** The digit before the device's own is known: different for each meter shown together. */
export function firstTenths(name: string, beside: string[]): number {
  return 1 + (([name, ...beside].sort().indexOf(name) * 4 + 2) % 9);
}
