import { paperDate, type PaperElectricityBill, type PaperItem } from "@/features/bills/paper";
import type { ReminderItem, ReminderResult } from "@/features/reminders/engine";
import { dueWords, toneOf, WINDOW_DAYS, type UpArea, type UpRow, type UpTone } from "@/features/home/home";
import type { TileKey } from "@/features/home/tiles";
import type { Kind } from "@/features/warranties/kinds";
import { daysBetween } from "@/lib/dates";
import { plainAmount, splitAmount } from "@/lib/format";

/**
 * What stands on Home's turntable on a computer (C470): this cycle's usage and everything on the 30-day list, as real
 * things in the order of their dates. Pure: no database, no clock. A date never goes missing: a part that is
 * switched off, and anything without a drawing, stands there as a pin.
 */

export type DiscVehicle = { id: string; nickname: string; registrationNumber: string | null; vehicleType: string | null; make: string | null; model: string | null };
export type DiscCheque = { id: string; kind: "regular" | "blank"; fromParty: string | null; bank: string | null; amount: string | null; chequeDate: string | null };
export type DiscWarranty = { id: string; name: string; kind: Kind; endsOn: string; share: number };

export type DiscArt =
  | { is: "usage" }
  /** `row` is one more true thing about it: how often it comes, or the units on an electricity bill. */
  | { is: "bill"; name: string; what: string; electricity: boolean; amount: string | null; row: [string, string] | null }
  | { is: "cheque"; cheque: DiscCheque }
  | { is: "vehicle"; vehicle: DiscVehicle }
  | { is: "item"; item: Kind; share: number }
  | { is: "pin" };

export type DiscThing = {
  key: string;
  area: UpArea | "usage";
  name: string;
  href: string;
  daysUntil: number;
  /** "18 Dec" */
  day: string;
  tone: UpTone;
  /** "3 days late · 18 Dec · 1,250" */
  line: string;
  /** What its whole section comes to: "6 bills to pay, 31,830 in all". */
  sum: string | null;
  art: DiscArt;
};

/** In a quiet month the disc is topped up to this many coming things, so it never stands bare. */
const AT_LEAST = 3;

/** "in 3 days", "today", "2 days late". */
export const discWords = (days: number): string => (days > 1 ? `in ${dueWords(days)}` : dueWords(days));

/** "Revenue licence" after a name is "revenue licence"; "AC service" stays. */
const lowerFirst = (words: string) => (/^[A-Z][a-z]/.test(words) ? words[0].toLowerCase() + words.slice(1) : words);

const EVERY: Record<PaperItem["frequency"], string> = { one_off: "ONCE", weekly: "EVERY WEEK", monthly: "EVERY MONTH", quarterly: "EVERY 3 MONTHS", yearly: "EVERY YEAR" };

export type DiscInput = {
  rows: readonly UpRow[];
  results: readonly ReminderResult[];
  /** Every dated item, for the quiet month. */
  items: readonly ReminderItem[];
  vehicles: readonly DiscVehicle[];
  billItems: readonly Pick<PaperItem, "id" | "frequency" | "kind">[];
  electricityBills: readonly (Pick<PaperElectricityBill, "id"> & { units: string | null })[];
  cheques: readonly DiscCheque[];
  warranties: readonly DiscWarranty[];
  /** Whether there are meters, and so a cycle to show. */
  metered: boolean;
  hidden: readonly TileKey[];
  sums: Partial<Record<UpArea, string | null>>;
  today: string;
};

export function discThings(input: DiscInput): DiscThing[] {
  const { today } = input;
  const byId = new Map<string, ReminderItem>([...input.items, ...input.results.map((r) => r.item)].map((i) => [i.id, i]));

  const thing = (row: Pick<UpRow, "key" | "label" | "href" | "area" | "daysUntil" | "date">): DiscThing => {
    const item = byId.get(row.key);
    const made = item ? makeOf(row, item, input) : { name: row.label, art: { is: "pin" } as DiscArt, detail: null };
    const day = paperDate(row.date, today);
    const off = (input.hidden as readonly string[]).includes(row.area);
    return {
      key: row.key,
      area: row.area,
      name: made.name,
      href: row.href,
      daysUntil: row.daysUntil,
      day,
      tone: toneOf(row.daysUntil),
      line: [discWords(row.daysUntil), day, made.detail].filter(Boolean).join(" · "),
      sum: input.sums[row.area] ?? null,
      art: off ? { is: "pin" } : made.art,
    };
  };

  // Only a warranty that still runs: one that has ended is not late, there is nothing to do about it.
  const warranties = input.warranties
    .map((w) => ({ w, days: daysBetween(today, w.endsOn) }))
    .filter(({ days }) => days >= 0)
    .map(({ w, days }): DiscThing => {
      const day = paperDate(w.endsOn, today);
      return { key: `warranty:${w.id}`, area: "warranties", name: `${w.name} warranty`, href: `/warranties/${w.id}`, daysUntil: days, day, tone: toneOf(days), line: `${days === 0 ? "ends today" : `ends ${discWords(days)}`} · ${day}`, sum: null, art: { is: "item", item: w.kind, share: w.share } };
    });

  const near = [...input.rows.map(thing), ...warranties.filter((w) => w.daysUntil <= WINDOW_DAYS)];

  // A quiet month: the next vehicle dates and warranties beyond the 30 days, until three things are coming.
  const room = Math.max(0, AT_LEAST - near.filter((t) => t.daysUntil >= 0).length);
  const later = [
    ...input.items
      .filter((i) => i.href.startsWith("/vehicles") && daysBetween(today, i.dueDate) > WINDOW_DAYS)
      .map((i) => thing({ key: i.id, label: i.title, href: i.href, area: "vehicles", daysUntil: daysBetween(today, i.dueDate), date: i.dueDate })),
    ...warranties.filter((w) => w.daysUntil > WINDOW_DAYS),
  ]
    .sort((a, b) => a.daysUntil - b.daysUntil || a.name.localeCompare(b.name))
    .slice(0, room);

  const usage: DiscThing[] = input.metered ? [{ key: "usage", area: "usage", name: "This cycle", href: "/electricity", daysUntil: 0, day: "today", tone: "later", line: "", sum: null, art: { is: "usage" } }] : [];
  // What is due today comes before today's usage.
  return [...near, ...usage, ...later].sort((a, b) => a.daysUntil - b.daysUntil || Number(a.area === "usage") - Number(b.area === "usage") || a.name.localeCompare(b.name));
}

/** What a dated item is called, how it is drawn, and the figure beside its date. */
function makeOf(row: Pick<UpRow, "label" | "area">, item: ReminderItem, input: DiscInput): { name: string; art: DiscArt; detail: string | null } {
  const id = item.id.slice(item.id.indexOf(":") + 1);
  const { name: title, amount } = splitAmount(item.title);
  const plain = amount === null ? null : plainAmount(Number(amount.replace(/[^\d.]/g, "")));

  if (row.area === "bills") {
    if (item.id.startsWith("electricity-bill:")) {
      const bill = input.electricityBills.find((b) => b.id === id);
      const name = `Electricity ${item.notice?.who ?? ""}`.trim();
      return { name, detail: plain, art: { is: "bill", name, what: "ELECTRICITY BILL", electricity: true, amount: plain, row: bill?.units ? ["UNITS", plainAmount(Number(bill.units))] : null } };
    }
    const kept = input.billItems.find((b) => b.id === id);
    return { name: title, detail: plain, art: { is: "bill", name: title, what: kept?.kind === "subscription" ? "SUBSCRIPTION" : "BILL", electricity: false, amount: plain, row: kept ? ["COMES", EVERY[kept.frequency]] : null } };
  }

  if (row.area === "vehicles") {
    const vehicle = input.vehicles.find((v) => v.id === item.ownerId);
    const who = item.notice?.who;
    const what = who && title.endsWith(` · ${who}`) ? title.slice(0, -` · ${who}`.length) : null;
    return { name: what ? `${who} ${lowerFirst(what)}` : title, detail: vehicle?.registrationNumber ?? null, art: vehicle ? { is: "vehicle", vehicle } : { is: "pin" } };
  }

  if (row.area === "cheques") {
    const cheque = input.cheques.find((c) => c.id === item.ownerId);
    const who = cheque?.fromParty ?? "Cheque";
    const stale = item.id.startsWith("cheque-stale:");
    const name = stale ? `${who} ${title.startsWith("Cheque went") ? "went stale" : "goes stale"}` : who;
    return { name, detail: cheque?.amount ? plainAmount(Number(cheque.amount)) : null, art: cheque ? { is: "cheque", cheque } : { is: "pin" } };
  }

  return { name: title, detail: plain, art: { is: "pin" } };
}

/** The line under a bill: all that is to pay. Null when there is only the one, whose amount already shows. */
export function billsSum(input: { cents: number; count: number; withoutAmount: number }): string | null {
  if (input.count < 2) return null;
  if (input.withoutAmount === input.count) return `${input.count} bills to pay`;
  const total = plainAmount(input.cents / 100);
  return `${input.count} bills to pay, ${total} ${input.withoutAmount > 0 ? `without the ${input.withoutAmount} not entered` : "in all"}`;
}

export function vehiclesSum(rows: readonly UpRow[]): string | null {
  const mine = rows.filter((r) => r.area === "vehicles");
  const late = mine.filter((r) => r.daysUntil < 0).length;
  if (late > 1) return `${late} dates late`;
  return mine.length > 1 ? `${mine.length} dates in ${WINDOW_DAYS} days` : null;
}

/** From the phone's tile, so both always say the same: "3 held" is "3 cheques held". */
export const chequesSum = (figure: string): string | null => (/^\d+ held$/.test(figure) && figure !== "1 held" ? figure.replace(" ", " cheques ") : null);

/* ---- Where things stand. Lengths are hundredths of the disc's width, so the drawing needs no measuring. ---- */

/** The disc seen from above and in front: half its depth and the height of its edge. */
export const DISC = { depth: 10, edge: 2.1 };
/** Things stand no closer than this, in degrees. With more than fit, the rest wait behind the back edge and come round. */
const CLOSEST = 36;
/** A bare disc keeps four places. */
export const placesFor = (count: number): number => Math.max(4, count);
export const stepFor = (places: number): number => Math.max(360 / places, CLOSEST);

/** How far a place is from the front, the short way round, in places. */
export function placeFrom(at: number, front: number, places: number): number {
  const d = at - front;
  return d - places * Math.round(d / places);
}

export type Pose = { x: number; y: number; scale: number; light: number; order: number; seen: number; rimX: number; rimY: number; rimScale: number; rim: number; caption: number };

/** Where a thing stands `offset` places from the front: its foot from the middle of the disc, its size and its light. */
export function poseAt(offset: number, places: number): Pose {
  const step = stepFor(places);
  const degrees = offset * step;
  const a = (degrees * Math.PI) / 180;
  const beyond = Math.abs(degrees);
  const sin = Math.sin(a);
  const near = Math.cos(a);
  const crowded = places * step > 360.5;
  return {
    x: 34 * sin,
    y: 6 * near,
    scale: (0.75 + 0.25 * near + Math.max(0, near - 0.9) * 1.2) / 1.12,
    light: 0.26 + 0.74 * ((near + 1) / 2) ** 1.15,
    order: Math.round((near + 1) * 100),
    // More than a full turn of things: they fade out at the very back, where the next ones come in.
    seen: crowded ? Math.max(0, Math.min(1, (172 - beyond) / 26)) : 1,
    rimX: 44.25 * sin,
    rimY: 8.85 * near,
    rimScale: 0.84 + 0.16 * near,
    rim: near > -0.2 && beyond < 180 ? Math.max(0, 0.35 + 0.65 * near) : 0,
    caption: near > 0.9 || near < -0.3 || beyond > 180 ? 0 : 1,
  };
}
