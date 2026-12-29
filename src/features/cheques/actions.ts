"use server";

import { and, eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { attachments, cheques } from "@/db/schema";
import { CHEQUE_PHOTO_TYPES, CHEQUE_PHOTO_TYPE_MESSAGE, chequePhotoName, photoSides, sideName } from "@/features/cheques/photos";
import { deleteSharedDataOf } from "@/features/shared/cleanup";
import { discardUpload, insertAttachment, signUpload, verifyUpload, type UploadInfo } from "@/features/shared/files";
import type { ActionState } from "@/features/shared/types";
import { idFrom, UUID_RE, ValidationError } from "@/features/shared/validation";
import { extensionFor } from "@/features/vehicles/doc-names";
import { requireUser } from "@/lib/auth";
import { safeErrorSummary } from "@/lib/errors";
import { todayInAppTz } from "@/lib/format";
import { pathBelongsTo } from "@/lib/upload-rules";
import { canMove, undoneState } from "./logic";
import { depositedOnAfter, parseCheque, parseStatusChange } from "./validate";

// Cheques are owners only (issue #178, C158): every action asks for "owner" first. Server Actions are
// public HTTP endpoints, so every input is validated here, and no message repeats what was typed.

/**
 * An error as the form's result. Unlike `toActionState` it never logs the error itself: a failed query's
 * message may carry its parameters, including a name or amount (issue #178).
 */
function failure(err: unknown): ActionState {
  if (err instanceof ValidationError) return { ok: false, error: err.message };
  console.error(`Cheque action failed: ${safeErrorSummary(err)}`);
  return { ok: false, error: "Something went wrong. Please try again." };
}

const KEYS = ["kind", "fromParty", "amount", "bank", "chequeDate", "note"];

function rawFrom(fd: FormData, keys: readonly string[]) {
  const raw: Record<string, string | undefined> = {};
  for (const k of keys) {
    const v = fd.get(k);
    raw[k] = typeof v === "string" ? v : undefined;
  }
  return raw;
}

export async function createCheque(_prev: ActionState, fd: FormData): Promise<ActionState & { id?: string }> {
  try {
    await requireUser("owner");
    const r = parseCheque(rawFrom(fd, KEYS), todayInAppTz());
    if (!r.ok) throw new ValidationError(r.error);
    const [{ id }] = await db.insert(cheques).values(r.value).returning({ id: cheques.id });
    refresh();
    return { ok: true, id };
  } catch (err) {
    return failure(err);
  }
}

export async function updateCheque(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await requireUser("owner");
    const id = idFrom(fd);
    const [existing] = await db.select().from(cheques).where(eq(cheques.id, id));
    if (!existing) throw new ValidationError("That cheque could not be found.");
    const r = parseCheque(rawFrom(fd, KEYS), todayInAppTz(), existing.chequeDate);
    if (!r.ok) throw new ValidationError(r.error);
    if ((existing.status === "returned_to_issuer" || existing.status === "discarded") && r.value.kind !== "blank") {
      throw new ValidationError("Put this blank cheque back to waiting before changing its type.");
    }
    if (existing.depositedOn && (!r.value.chequeDate || r.value.kind === "blank" || r.value.chequeDate > existing.depositedOn)) {
      throw new ValidationError("The cheque date cannot be after its recorded deposit date.");
    }
    const updated = await db.update(cheques).set(r.value).where(and(eq(cheques.id, id), eq(cheques.status, existing.status), eq(cheques.kind, existing.kind))).returning({ id: cheques.id });
    if (updated.length === 0) throw new ValidationError("That cheque changed in the meantime. Reload the page.");
    refresh();
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}

/** A signed blank cheque was filled in and taken to the bank in one step. Keep its identity and photos. */
export async function writeAndDepositCheque(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await requireUser("owner");
    const id = idFrom(fd);
    const [existing] = await db.select().from(cheques).where(eq(cheques.id, id));
    if (!existing) throw new ValidationError("That cheque could not be found.");
    if (existing.kind !== "blank" || existing.status !== "waiting") throw new ValidationError("That blank cheque changed. Reload the page.");
    const fields = parseCheque({ kind: "regular", fromParty: existing.fromParty ?? "", bank: existing.bank ?? "", note: existing.note ?? "", ...rawFrom(fd, ["amount", "chequeDate"]) }, todayInAppTz());
    if (!fields.ok) throw new ValidationError(fields.error);
    if (!fields.value.amount || !fields.value.chequeDate) throw new ValidationError("Enter the written amount and date before recording the deposit.");
    const change = parseStatusChange({ ...rawFrom(fd, ["depositedOn"]), status: "deposited" }, todayInAppTz(), fields.value.chequeDate);
    if (!change.ok) throw new ValidationError(change.error);
    const event = { from: "waiting" as const, to: "deposited" as const, at: new Date().toISOString(), depositedOn: change.value.depositedOn, completedOn: null, kindFrom: "blank" as const, kindTo: "regular" as const };
    const updated = await db.update(cheques).set({ kind: "regular", amount: fields.value.amount, chequeDate: fields.value.chequeDate, status: "deposited", depositedOn: change.value.depositedOn, statusHistory: sql`${cheques.statusHistory} || ${JSON.stringify(event)}::jsonb` })
      .where(and(eq(cheques.id, id), eq(cheques.kind, "blank"), eq(cheques.status, "waiting"))).returning({ id: cheques.id });
    if (updated.length === 0) throw new ValidationError("That blank cheque changed. Reload the page.");
    refresh();
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}

/**
 * Moves a cheque to another status and appends the transition to its history. A returned cheque remains
 * unresolved until settled. The update only applies if the status is still the one that was read, so two
 * taps at once cannot both win.
 */
export async function setChequeStatus(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await requireUser("owner");
    const id = idFrom(fd);
    const [existing] = await db.select().from(cheques).where(eq(cheques.id, id));
    if (!existing) throw new ValidationError("That cheque could not be found.");
    const change = parseStatusChange(rawFrom(fd, ["status", "depositedOn", "completedOn", "settlementNote", "discardReason"]), todayInAppTz(), existing.chequeDate);
    if (!change.ok) throw new ValidationError(change.error);
    if (!canMove(existing.status, change.value.status, existing.kind)) throw new ValidationError("That cheque cannot move to that status from where it is. Reload the page.");
    const nextDeposit = depositedOnAfter(change.value.status, change.value, existing.depositedOn);
    if (change.value.completedOn && nextDeposit && change.value.completedOn < nextDeposit) throw new ValidationError("The completion date cannot be before the deposit date.");
    const event = { from: existing.status, to: change.value.status, at: new Date().toISOString(), depositedOn: nextDeposit, completedOn: change.value.completedOn ?? null, settlementNote: change.value.status === "settled" ? change.value.settlementNote ?? null : null, ...(change.value.discardReason ? { discardReason: change.value.discardReason } : {}) };
    const updated = await db
      .update(cheques)
      .set({ status: change.value.status, depositedOn: nextDeposit, completedOn: change.value.completedOn, settlementNote: change.value.status === "settled" ? change.value.settlementNote : null, statusHistory: sql`${cheques.statusHistory} || ${JSON.stringify(event)}::jsonb` })
      .where(and(eq(cheques.id, id), eq(cheques.status, existing.status), eq(cheques.kind, existing.kind)))
      .returning({ id: cheques.id });
    if (updated.length === 0) throw new ValidationError("That cheque changed in the meantime. Reload the page.");
    refresh();
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}

/**
 * Takes back the last move. Nothing leaves the history: an entry marked `undo` is added. Which move is
 * taken back is worked out from the saved history, never from the request.
 */
export async function undoChequeMove(fd: FormData): Promise<ActionState> {
  try {
    await requireUser("owner");
    const id = idFrom(fd);
    const [existing] = await db.select().from(cheques).where(eq(cheques.id, id));
    if (!existing) throw new ValidationError("That cheque could not be found.");
    const back = undoneState(existing);
    if (!back) throw new ValidationError("There is no move to undo.");
    if (!back.ok) throw new ValidationError(back.error);
    const { status, kind, depositedOn, completedOn, settlementNote, clearsWriting } = back.value;
    const event = { from: existing.status, to: status, at: new Date().toISOString(), depositedOn, completedOn, settlementNote, undo: true as const, ...(clearsWriting ? { kindFrom: existing.kind, kindTo: kind } : {}) };
    const updated = await db
      .update(cheques)
      .set({ status, kind, depositedOn, completedOn, settlementNote, ...(clearsWriting ? { amount: null, chequeDate: null } : {}), statusHistory: sql`${cheques.statusHistory} || ${JSON.stringify(event)}::jsonb` })
      // Guarded on how long the history was, so two taps cannot take back two moves.
      .where(and(eq(cheques.id, id), eq(cheques.status, existing.status), sql`jsonb_array_length(${cheques.statusHistory}) = ${existing.statusHistory.length}`))
      .returning({ id: cheques.id });
    if (updated.length === 0) throw new ValidationError("That cheque changed in the meantime. Reload the page.");
    refresh();
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}

type SideUpload = { id: string; file: UploadInfo };
type SidePhoto = { id: string; side: 1 | 2; path: string };

/** Reserves a private upload path for one side of a saved cheque, even when that side already has a photo. */
export async function prepareChequeSide(input: SideUpload): Promise<{ ok: true; path: string; signedUrl: string } | { ok: false; error: string }> {
  try {
    await requireUser("owner");
    if (typeof input.id !== "string" || !UUID_RE.test(input.id)) throw new ValidationError("That cheque could not be found.");
    const [cheque] = await db.select({ id: cheques.id }).from(cheques).where(eq(cheques.id, input.id));
    if (!cheque) throw new ValidationError("That cheque could not be found.");
    return { ok: true, ...(await signUpload({ ownerType: "cheque", ownerId: cheque.id }, input.file, CHEQUE_PHOTO_TYPES, CHEQUE_PHOTO_TYPE_MESSAGE)) };
  } catch (err) {
    return { ok: false, error: failure(err).error ?? "Something went wrong. Please try again." };
  }
}

/**
 * Saves one side of a cheque: a first photo, or a new one in place of the old. The new file is checked and
 * recorded before the old one goes, in one transaction, so a failed upload keeps the old photo.
 */
export async function saveChequePhoto(input: SidePhoto): Promise<ActionState> {
  try {
    await requireUser("owner");
    await storeSide(input);
    refresh();
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}

/** Not exported, so not callable from outside: the check is made by saveChequePhoto. */
async function storeSide({ id, side, path }: SidePhoto): Promise<void> {
  if (typeof id !== "string" || !UUID_RE.test(id) || (side !== 1 && side !== 2)) throw new ValidationError("That cheque could not be found.");
  const [cheque] = await db.select({ date: cheques.chequeDate }).from(cheques).where(eq(cheques.id, id));
  if (!cheque) throw new ValidationError("That cheque could not be found.");
  const owner = { ownerType: "cheque" as const, ownerId: id };
  if (typeof path !== "string" || !pathBelongsTo(path, owner)) throw new ValidationError("Choose a photo to upload.");
  const photos = await db.select().from(attachments).where(and(eq(attachments.ownerType, "cheque"), eq(attachments.ownerId, id)));
  // A path that is already saved belongs to that row: it is never discarded below.
  if (photos.some((p) => p.storagePath === path)) throw new ValidationError("Already saved.");
  const sides = photoSides(photos);
  const old = side === 1 ? sides.front : sides.back;
  try {
    const stored = await verifyUpload(owner, path, CHEQUE_PHOTO_TYPES, CHEQUE_PHOTO_TYPE_MESSAGE);
    const other = side === 1 ? sides.back : sides.front;
    const otherName = other ? sideName(cheque.date, other.fileName, side === 1 ? 2 : 1) : null;
    const fileName = chequePhotoName(cheque.date, otherName ? [otherName] : [], extensionFor(stored.mimeType), side);
    await db.transaction(async (tx) => {
      if (old) await tx.delete(attachments).where(eq(attachments.id, old.id));
      if (other && otherName) await tx.update(attachments).set({ fileName: otherName }).where(eq(attachments.id, other.id));
      await insertAttachment(tx, owner, { path, fileName }, stored);
    });
  } catch (err) {
    await discardUpload(path);
    throw err;
  }
  if (old) await discardUpload(old.storagePath);
}

/** Removes one side's photo. The other is first named for its own side, so it does not move across. */
export async function removeChequePhoto(fd: FormData): Promise<void> {
  await requireUser("owner");
  const id = idFrom(fd);
  const [row] = await db.select().from(attachments).where(and(eq(attachments.id, id), eq(attachments.ownerType, "cheque")));
  if (!row) return;
  const [cheque] = await db.select({ date: cheques.chequeDate }).from(cheques).where(eq(cheques.id, row.ownerId));
  const { front, back } = photoSides(await db.select().from(attachments).where(and(eq(attachments.ownerType, "cheque"), eq(attachments.ownerId, row.ownerId))));
  const other = front?.id === id ? back : front;
  await db.transaction(async (tx) => {
    await tx.delete(attachments).where(eq(attachments.id, id));
    if (other && other.id !== id) await tx.update(attachments).set({ fileName: sideName(cheque?.date ?? null, other.fileName, other === back ? 2 : 1) }).where(eq(attachments.id, other.id));
  });
  await discardUpload(row.storagePath);
  refresh();
}

/** Permanent: the cheque, its photos and its private return document. */
export async function deleteCheque(fd: FormData): Promise<void> {
  await requireUser("owner");
  const id = idFrom(fd);
  // Polymorphic attachments cannot cascade from cheques: remove private files before their record.
  await deleteSharedDataOf("cheque", id);
  await deleteSharedDataOf("cheque_return", id);
  await db.delete(cheques).where(eq(cheques.id, id));
  refresh();
}
