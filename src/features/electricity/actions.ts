"use server";

import { eq, inArray, isNull } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { electricityBills, electricityLiveSwitches, electricityMeters, electricityReadings } from "@/db/schema";
import { toActionState } from "@/features/shared/errors";
import type { ActionState } from "@/features/shared/types";
import { idFrom, ValidationError } from "@/features/shared/validation";
import { parsePayment } from "@/features/bills/validate";
import { toCents } from "@/lib/decimal";
import { isValidDate } from "@/lib/dates";
import { todayInAppTz } from "@/lib/format";
import { parseBill } from "./bill-validate";
import { currentLive, switchProblem } from "./live";
import { cleanKwh, parseBatch } from "./readings-batch";
import { checkReadingFits, toReading, wholeUnits } from "./usage";
import { parseMeter, parseReading } from "./validate";
import { requireUser } from "@/lib/auth";

// Server Actions are public HTTP endpoints, so every input is validated here.

function raw(fd: FormData, keys: string[]) {
  const out: Record<string, string | undefined> = {};
  for (const k of keys) {
    const v = fd.get(k);
    out[k] = typeof v === "string" ? v : undefined;
  }
  return out;
}

function meterFields(fd: FormData) {
  const r = parseMeter(raw(fd, ["name", "accountNumber", "notes"]));
  if (!r.ok) throw new ValidationError(r.error);
  return r.value;
}

export async function createMeter(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await requireUser("owner");
    await db.insert(electricityMeters).values(meterFields(fd));
    refresh();
    return { ok: true };
  } catch (err) {
    return toActionState(err);
  }
}

export async function updateMeter(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await requireUser("owner");
    await db.update(electricityMeters).set(meterFields(fd)).where(eq(electricityMeters.id, idFrom(fd)));
    refresh();
    return { ok: true };
  } catch (err) {
    return toActionState(err);
  }
}

export async function archiveMeter(fd: FormData): Promise<void> {
  await requireUser("owner");
  await db.update(electricityMeters).set({ archivedAt: new Date() }).where(eq(electricityMeters.id, idFrom(fd)));
  refresh();
}

export async function unarchiveMeter(fd: FormData): Promise<void> {
  await requireUser("owner");
  await db.update(electricityMeters).set({ archivedAt: null }).where(eq(electricityMeters.id, idFrom(fd)));
  refresh();
}

/** Permanent: the meter and (by cascade) all its readings and bills. */
export async function deleteMeter(fd: FormData): Promise<void> {
  await requireUser("owner");
  const id = idFrom(fd);
  await db.delete(electricityMeters).where(eq(electricityMeters.id, id));
  refresh();
}

/** Parses the form, checks the reading fits among the meter's other readings, returns the row to save. */
async function readingToSave(fd: FormData, meterId: string, editingId?: string) {
  const parsed = parseReading(raw(fd, ["readingDate", "value", "note"]));
  if (!parsed.ok) throw new ValidationError(parsed.error);
  const f = parsed.value;

  const others = (await db.select().from(electricityReadings).where(eq(electricityReadings.meterId, meterId)))
    .filter((r) => r.id !== editingId)
    .map(toReading);
  const fit = checkReadingFits(others, {
    date: f.readingDate,
    value: toCents(f.value),
    replacedFinal: null,
    createdAt: new Date(),
  });
  if (!fit.ok) throw new ValidationError(fit.error);
  return f;
}

export async function addReading(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await requireUser({ area: "electricity_readings", level: "edit" });
    const meterId = idFrom(fd, "meterId");
    const [meter] = await db.select({ id: electricityMeters.id }).from(electricityMeters).where(eq(electricityMeters.id, meterId));
    if (!meter) throw new ValidationError("That meter could not be found.");
    const f = await readingToSave(fd, meterId);
    await db.insert(electricityReadings).values({ meterId, ...f, source: "manual" });
    refresh();
    return { ok: true };
  } catch (err) {
    return toActionState(err);
  }
}

/**
 * One date and a reading for each active meter, saved together or not at all.
 * Each value is checked against that meter's other readings.
 */
export async function addReadings(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await requireUser({ area: "electricity_readings", level: "edit" });
    const meters = await db
      .select({ id: electricityMeters.id, name: electricityMeters.name })
      .from(electricityMeters)
      .where(isNull(electricityMeters.archivedAt));
    const text = (key: string) => {
      const v = fd.get(key);
      return typeof v === "string" ? v : undefined;
    };
    const parsed = parseBatch(
      text("readingDate"),
      // A meter left blank takes its last reading when the form says so (C477); it is checked like a typed one.
      meters.map((m) => ({ meterId: m.id, name: m.name, raw: text(`value:${m.id}`)?.trim() || text(`last:${m.id}`) })),
    );
    if (!parsed.ok) throw new ValidationError(parsed.error);
    if (parsed.date > todayInAppTz()) throw new ValidationError("Reading date cannot be in the future.");

    const existing = await db
      .select()
      .from(electricityReadings)
      .where(inArray(electricityReadings.meterId, parsed.rows.map((r) => r.meterId)));
    const problems: string[] = [];
    for (const row of parsed.rows) {
      const fit = checkReadingFits(existing.filter((r) => r.meterId === row.meterId).map(toReading), {
        date: parsed.date,
        value: toCents(row.value),
        replacedFinal: null,
        createdAt: new Date(),
      });
      if (!fit.ok) problems.push(`${row.name}: ${fit.error}`);
    }
    if (problems.length > 0) throw new ValidationError(problems.join("\n"));

    // One statement, so either every reading is saved or none is.
    const saved = await db
      .insert(electricityReadings)
      .values(parsed.rows.map((row) => ({ meterId: row.meterId, readingDate: parsed.date, value: row.value, source: "manual" as const })))
      .returning({ id: electricityReadings.id, meterId: electricityReadings.meterId });
    refresh();
    // The reading that was filled in, so it can still be corrected when that meter turns out to be the live one.
    const filledIn = saved.find((r) => !text(`value:${r.meterId}`)?.trim());
    return filledIn ? { ok: true, id: filledIn.id } : { ok: true };
  } catch (err) {
    return toActionState(err);
  }
}

/** One row of the Readings list, both meters at once: saved together or not at all (C350). A meter not read that day can be filled in (C422). */
export async function updateReadingRow(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await requireUser({ area: "electricity_readings", level: "edit" });
    const ids = fd.getAll("id").filter((v): v is string => typeof v === "string");
    const rows = ids.length ? await db.select().from(electricityReadings).where(inArray(electricityReadings.id, ids)) : [];
    if (rows.length === 0 || rows.length !== ids.length) throw new ValidationError("That reading could not be found.");
    const text = (key: string) => {
      const v = fd.get(key);
      return typeof v === "string" ? v : undefined;
    };
    const meters = await db.select({ id: electricityMeters.id, name: electricityMeters.name }).from(electricityMeters);
    const nameOf = (id: string) => meters.find((m) => m.id === id)?.name ?? "Meter";
    const missing = meters.filter((m) => !rows.some((r) => r.meterId === m.id) && text(`add:${m.id}`)?.trim());
    const others = await db.select().from(electricityReadings).where(inArray(electricityReadings.meterId, [...rows.map((r) => r.meterId), ...missing.map((m) => m.id)]));
    const changes: { id: string; values: ReturnType<typeof keptIfSame> }[] = [];
    for (const row of rows) {
      const parsed = parseReading({
        readingDate: text("readingDate"),
        value: text(`value:${row.id}`),
        note: row.note ?? "",
      });
      if (!parsed.ok) throw new ValidationError(parsed.error);
      if (parsed.value.readingDate > todayInAppTz()) throw new ValidationError("Reading date cannot be in the future.");
      const values = keptIfSame(row, parsed.value);
      const fit = checkReadingFits(others.filter((r) => r.meterId === row.meterId && !ids.includes(r.id)).map(toReading), {
        date: values.readingDate,
        value: toReading({ ...row, ...values }).value,
        replacedFinal: toReading({ ...row, ...values }).replacedFinal,
        createdAt: row.createdAt,
      });
      if (!fit.ok) throw new ValidationError(`${nameOf(row.meterId)}: ${fit.error}`);
      changes.push({ id: row.id, values });
    }
    const added: (typeof electricityReadings.$inferInsert)[] = [];
    for (const m of missing) {
      const parsed = parseReading({ readingDate: text("readingDate"), value: text(`add:${m.id}`) });
      if (!parsed.ok) throw new ValidationError(`${m.name}: ${parsed.error}`);
      const fit = checkReadingFits(others.filter((r) => r.meterId === m.id).map(toReading), {
        date: parsed.value.readingDate,
        value: toCents(parsed.value.value),
        replacedFinal: null,
        createdAt: new Date(),
      });
      if (!fit.ok) throw new ValidationError(`${m.name}: ${fit.error}`);
      added.push({ meterId: m.id, ...parsed.value, source: "manual" });
    }
    await db.transaction(async (tx) => {
      for (const c of changes) await tx.update(electricityReadings).set(c.values).where(eq(electricityReadings.id, c.id));
      if (added.length > 0) await tx.insert(electricityReadings).values(added);
    });
    refresh();
    return { ok: true };
  } catch (err) {
    return toActionState(err);
  }
}

/** A stored decimal is not rewritten by saving the same whole number (C359). */
function keptIfSame<T extends { value: string }>(stored: { value: string }, next: T): T {
  return wholeUnits(toCents(stored.value)) === toCents(next.value) ? { ...next, value: stored.value } : next;
}

/** A deleted reading as it was stored, so Undo can put exactly it back. */
export type DeletedReading = {
  id: string;
  meterId: string;
  readingDate: string;
  value: string;
  source: "manual" | "auto";
  note: string | null;
  replacedFinalValue: string | null;
  createdAt: string;
};

/** Deletes one row of the Readings list at once and hands it back for Undo. */
export async function deleteReadingRow(fd: FormData): Promise<{ ok: boolean; error?: string; deleted?: DeletedReading[] }> {
  try {
    await requireUser({ area: "electricity_readings", level: "edit" });
    const ids = fd.getAll("id").filter((v): v is string => typeof v === "string");
    const rows = ids.length ? await db.delete(electricityReadings).where(inArray(electricityReadings.id, ids)).returning() : [];
    if (rows.length === 0) throw new ValidationError("That reading could not be found.");
    refresh();
    return {
      ok: true,
      deleted: rows.map((r) => ({ id: r.id, meterId: r.meterId, readingDate: r.readingDate, value: r.value, source: r.source, note: r.note, replacedFinalValue: r.replacedFinalValue, createdAt: r.createdAt.toISOString() })),
    };
  } catch (err) {
    return toActionState(err);
  }
}

/** Undo of a delete. What comes back from the browser is checked like any other input. */
export async function restoreReadings(deleted: DeletedReading[]): Promise<ActionState> {
  try {
    await requireUser({ area: "electricity_readings", level: "edit" });
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const kwh = /^\d{1,10}(\.\d{1,2})?$/;
    if (!Array.isArray(deleted) || deleted.length === 0 || deleted.length > 10) throw new ValidationError("There is nothing to bring back.");
    const rows = deleted.map((r) => {
      const createdAt = new Date(r.createdAt);
      const good =
        uuid.test(r.id) && uuid.test(r.meterId) && isValidDate(r.readingDate) && r.readingDate <= todayInAppTz() && kwh.test(r.value) &&
        (r.replacedFinalValue === null || kwh.test(r.replacedFinalValue)) && (r.source === "manual" || r.source === "auto") &&
        (r.note === null || (typeof r.note === "string" && r.note.length <= 500)) && !Number.isNaN(createdAt.getTime());
      if (!good) throw new ValidationError("That reading could not be brought back.");
      return { id: r.id, meterId: r.meterId, readingDate: r.readingDate, value: r.value, source: r.source, note: r.note, replacedFinalValue: r.replacedFinalValue, createdAt };
    });
    const others = await db.select().from(electricityReadings).where(inArray(electricityReadings.meterId, rows.map((r) => r.meterId)));
    for (const row of rows) {
      if (others.some((r) => r.id === row.id)) continue;
      const candidate = toReading(row);
      const fit = checkReadingFits(others.filter((r) => r.meterId === row.meterId).map(toReading), { date: candidate.date, value: candidate.value, replacedFinal: candidate.replacedFinal, createdAt: row.createdAt });
      if (!fit.ok) throw new ValidationError(fit.error);
    }
    await db.insert(electricityReadings).values(rows).onConflictDoNothing();
    refresh();
    return { ok: true };
  } catch (err) {
    return toActionState(err);
  }
}

// ---- Bills ----

const BILL_KEYS = ["billDate", "readingDate", "previousReading", "currentReading", "units", "amount", "paidDate", "notes"];

function billFields(fd: FormData) {
  const r = parseBill(raw(fd, BILL_KEYS));
  if (!r.ok) throw new ValidationError(r.error);
  return r.value;
}

export async function createBill(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await requireUser({ area: "electricity_bills", level: "edit" });
    const meterId = idFrom(fd, "meterId");
    const [meter] = await db.select({ id: electricityMeters.id }).from(electricityMeters).where(eq(electricityMeters.id, meterId));
    if (!meter) throw new ValidationError("That meter could not be found.");
    if (!cleanKwh(String(fd.get("currentReading") ?? ""))) throw new ValidationError("The reading must be a whole number of up to five digits.");
    await db.insert(electricityBills).values({ meterId, ...billFields(fd) });
    refresh();
    return { ok: true };
  } catch (err) {
    return toActionState(err);
  }
}

/** The slip's change to a bill (C355): this reading and the amount; the units follow the reading. */
export async function updateBillReading(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await requireUser({ area: "electricity_bills", level: "edit" });
    const id = idFrom(fd);
    const [bill] = await db.select().from(electricityBills).where(eq(electricityBills.id, id));
    if (!bill) throw new ValidationError("That bill could not be found.");
    const typed = String(fd.get("currentReading") ?? "").trim();
    if (!cleanKwh(typed)) throw new ValidationError("The reading must be a whole number of up to five digits.");
    // The slip shows whole units, so an older decimal reading left as shown is not a change.
    const same = Math.floor(Number(bill.currentReading)) === Number(cleanKwh(typed));
    const r = parseBill({
      billDate: bill.billDate,
      readingDate: bill.readingDate,
      previousReading: bill.previousReading,
      currentReading: same ? bill.currentReading : cleanKwh(typed)!,
      amount: String(fd.get("amount") ?? ""),
    });
    if (!r.ok) throw new ValidationError(r.error);
    // An unchanged reading keeps the units on the paper bill (a replaced meter's were typed by hand).
    await db
      .update(electricityBills)
      .set({ currentReading: r.value.currentReading, units: same ? bill.units : r.value.units, amount: r.value.amount })
      .where(eq(electricityBills.id, id));
    refresh();
    return { ok: true };
  } catch (err) {
    return toActionState(err);
  }
}

/** The slip's change to a paid bill (C355): the amount and the day it was paid. */
export async function updateBillPaid(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await requireUser({ area: "electricity_bills", level: "edit" });
    const id = idFrom(fd);
    const r = parsePayment({ paidDate: String(fd.get("paidDate") ?? ""), amount: String(fd.get("amount") ?? "") });
    if (!r.ok) throw new ValidationError(r.error);
    await db.update(electricityBills).set({ paidDate: r.value.paidDate, amount: r.value.amount }).where(eq(electricityBills.id, id));
    refresh();
    return { ok: true };
  } catch (err) {
    return toActionState(err);
  }
}

/** Permanent: the bill. */
export async function deleteBill(fd: FormData): Promise<void> {
  await requireUser({ area: "electricity_bills", level: "edit" });
  const id = idFrom(fd);
  await db.delete(electricityBills).where(eq(electricityBills.id, id));
  refresh();
}

/** Marks a bill paid on the given date (today in the app time zone when left empty). An invalid date is ignored. */
export async function markBillPaid(fd: FormData): Promise<void> {
  await requireUser({ area: "electricity_bills", level: "edit" });
  const given = fd.get("paidDate");
  const paidDate = typeof given === "string" && given.trim() ? given.trim() : todayInAppTz();
  if (!isValidDate(paidDate)) return;
  await db.update(electricityBills).set({ paidDate }).where(eq(electricityBills.id, idFrom(fd)));
  refresh();
}

export async function markBillUnpaid(fd: FormData): Promise<void> {
  await requireUser({ area: "electricity_bills", level: "edit" });
  await db.update(electricityBills).set({ paidDate: null }).where(eq(electricityBills.id, idFrom(fd)));
  refresh();
}

/**
 * Switches the house to another meter (issue #69, C102): one new row in the switch history, dated the
 * day it happened (today unless given). Returns the new row's id so the Undo message can take it back.
 */
export async function switchLiveMeter(fd: FormData): Promise<ActionState & { switchId?: string }> {
  try {
    await requireUser({ area: "electricity_readings", level: "edit" });
    const meterId = idFrom(fd, "meterId");
    const given = fd.get("switchedOn");
    const today = todayInAppTz();
    const switchedOn = typeof given === "string" && given.trim() ? given.trim() : today;
    const [active, switches] = await Promise.all([
      db.select({ id: electricityMeters.id }).from(electricityMeters).where(isNull(electricityMeters.archivedAt)),
      db.select().from(electricityLiveSwitches),
    ]);
    const activeIds = active.map((m) => m.id);
    const problem = switchProblem({ meterId, date: switchedOn, today, live: currentLive(switches, activeIds), activeIds });
    if (problem) throw new ValidationError(problem);
    const [row] = await db.insert(electricityLiveSwitches).values({ meterId, switchedOn }).returning({ id: electricityLiveSwitches.id });
    refresh();
    return { ok: true, switchId: row.id };
  } catch (err) {
    return toActionState(err);
  }
}

/** Takes a switch back (the Undo message after switching). Only removes that one row. */
export async function undoLiveSwitch(fd: FormData): Promise<void> {
  await requireUser({ area: "electricity_readings", level: "edit" });
  await db.delete(electricityLiveSwitches).where(eq(electricityLiveSwitches.id, idFrom(fd)));
  refresh();
}
