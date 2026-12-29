"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { attachments } from "@/db/schema";
import { toActionState as failure } from "./errors";
import { recordUpload, removeAttachment, uploadedFrom } from "./files";
import type { ActionState } from "./types";
import { needOfFile } from "@/features/people/access";
import { fileArea } from "@/features/people/file-area";
import { chequeFileName } from "@/features/cheques/file-name";
import { chequeReturnFileName } from "@/features/cheques/return-file";
import { CHEQUE_PHOTO_TYPES, CHEQUE_PHOTO_TYPE_MESSAGE } from "@/features/cheques/photos";
import { renewalFileName, serviceFileName } from "@/features/vehicles/doc-naming";
import { canSeeWarranty } from "@/features/warranties/queries";
import { requireUser } from "@/lib/auth";
import { idFrom, requiredOwner, ValidationError } from "./validation";

// Server Actions are public HTTP endpoints, so every input is validated here, never trusted from
// the form. Form actions return { ok, error } for useActionState; plain-form actions return void.

// ---------------------------------------------------------------------------------------------
// Attachments (files live in the private Supabase Storage bucket)
// ---------------------------------------------------------------------------------------------

export async function uploadAttachment(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await requireUser("signed-in");
    const owner = requiredOwner(fd);
    // The section the file will belong to, not just its record's: a file on a vehicle or a renewal is a
    // Vehicle document (C114), so it needs Add there.
    const { access } = await requireUser(needOfFile(owner.ownerType, "edit"));
    if (owner.ownerType === "warranty" && !(await canSeeWarranty(owner.ownerId, access))) throw new ValidationError("That item could not be found.");
    // The browser has already put the file in storage (C115); this records it after checking it. A file on a
    // renewal or a service is named by the hub from that record (issue #179, V.1a), never by the uploader.
    const nameFor =
      owner.ownerType === "vehicle_renewal"
        ? (mimeType: string) => renewalFileName(owner.ownerId, mimeType)
        : owner.ownerType === "vehicle_service"
          ? (mimeType: string) => serviceFileName(owner.ownerId, mimeType)
          : owner.ownerType === "cheque"
            ? (mimeType: string) => chequeFileName(owner.ownerId, mimeType)
            : owner.ownerType === "cheque_return"
              ? (mimeType: string) => chequeReturnFileName(owner.ownerId, mimeType)
            : undefined;
    await recordUpload(owner, uploadedFrom(fd), owner.ownerType === "cheque" ? CHEQUE_PHOTO_TYPES : undefined, owner.ownerType === "cheque" ? CHEQUE_PHOTO_TYPE_MESSAGE : undefined, null, nameFor);
    refresh();
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}

export async function deleteAttachment(fd: FormData): Promise<void> {
  await requireUser("signed-in");
  const id = idFrom(fd);
  const [row] = await db.select().from(attachments).where(eq(attachments.id, id));
  if (!row) return;
  // Edit in the section the file belongs to: Vehicle documents for a vehicle's papers, Vehicles for its cover.
  const { access } = await requireUser(await needToChangeFile(row));
  // A private item's files are not there for anyone but the owners.
  if (row.ownerType === "warranty" && !(await canSeeWarranty(row.ownerId, access))) return;
  await removeAttachment(row);
  refresh();
}

/** Edit in the section a stored file belongs to; "owner" for a file no section covers. */
async function needToChangeFile(row: { id: string; ownerType: string; ownerId: string }) {
  const area = await fileArea(row);
  return area === "owner" ? ("owner" as const) : { area, level: "edit" as const };
}
