"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { warrantyClaims, warrantyCovers, warrantyItems } from "@/db/schema";
import type { Access } from "@/features/people/access";
import { deleteSharedDataOf } from "@/features/shared/cleanup";
import type { ActionState } from "@/features/shared/types";
import { idFrom, ValidationError } from "@/features/shared/validation";
import { requireUser } from "@/lib/auth";
import { safeErrorSummary } from "@/lib/errors";
import { todayInAppTz } from "@/lib/format";
import { canSeeWarranty } from "./queries";
import { parseClaim, parseCover, parseItem, VISIBILITIES, type Visibility } from "./validate";

// Every action needs Edit in Warranties and then checks the record itself (WARR-003): Server Actions are
// public HTTP endpoints, so an id in a form proves nothing.

const ITEM_KEYS = ["name", "category", "room", "brand", "model", "serialNumber", "purchasedOn", "seller", "sellerPhone", "price", "paperLocation", "notes", "status"];
const COVER_KEYS = ["label", "provider", "startsOn", "months", "endsOn", "conditions"];
const CLAIM_KEYS = ["claimedOn", "problem", "contact", "reference", "outcome", "cost"];

const NOT_FOUND = "That item could not be found.";

/** Never logs the error itself: a failed query's message carries its parameters (serial numbers, prices). */
function failure(err: unknown): ActionState {
  if (err instanceof ValidationError) return { ok: false, error: err.message };
  console.error(`Warranty action failed: ${safeErrorSummary(err)}`);
  return { ok: false, error: "Something went wrong. Please try again." };
}

function rawFrom(fd: FormData, keys: readonly string[]) {
  const raw: Record<string, string | undefined> = {};
  for (const k of keys) {
    const v = fd.get(k);
    raw[k] = typeof v === "string" ? v : undefined;
  }
  return raw;
}

function visibilityFrom(fd: FormData): Visibility {
  const v = fd.get("visibility");
  if (typeof v !== "string" || !(VISIBILITIES as readonly string[]).includes(v)) return "private";
  return v as Visibility;
}

async function visibleItem(id: string, access: Access): Promise<string> {
  if (!(await canSeeWarranty(id, access))) throw new ValidationError(NOT_FOUND);
  return id;
}

/** The item a cover belongs to, read from the database (never from the form), then checked. */
async function itemOfCover(id: string, access: Access) {
  const [row] = await db.select({ itemId: warrantyCovers.itemId }).from(warrantyCovers).where(eq(warrantyCovers.id, id));
  if (!row) throw new ValidationError(NOT_FOUND);
  return visibleItem(row.itemId, access);
}

async function itemOfClaim(id: string, access: Access) {
  const [row] = await db.select({ itemId: warrantyClaims.itemId }).from(warrantyClaims).where(eq(warrantyClaims.id, id));
  if (!row) throw new ValidationError(NOT_FOUND);
  return visibleItem(row.itemId, access);
}

async function purchaseDateOf(itemId: string): Promise<string | null> {
  const [row] = await db.select({ purchasedOn: warrantyItems.purchasedOn }).from(warrantyItems).where(eq(warrantyItems.id, itemId));
  return row?.purchasedOn ?? null;
}

export async function createWarranty(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const { access } = await requireUser({ area: "warranties", level: "edit" });
    const item = parseItem(rawFrom(fd, ITEM_KEYS));
    if (!item.ok) throw new ValidationError(item.error);
    // Only an owner may make something private: a shared person would lose sight of what they just added.
    const visibility: Visibility = access.owner ? visibilityFrom(fd) : "shared";
    // The first cover is optional and typed in the same form: a length or an end date.
    const raw = rawFrom(fd, COVER_KEYS);
    const wantsCover = Boolean(raw.months?.trim() || raw.endsOn?.trim());
    const cover = wantsCover ? parseCover(raw, item.value.purchasedOn) : null;
    if (cover && !cover.ok) throw new ValidationError(cover.error);

    const id = await db.transaction(async (tx) => {
      const [row] = await tx.insert(warrantyItems).values({ ...item.value, visibility }).returning({ id: warrantyItems.id });
      if (cover?.ok) await tx.insert(warrantyCovers).values({ ...cover.value, itemId: row.id });
      return row.id;
    });
    refresh();
    return { ok: true, id };
  } catch (err) {
    return failure(err);
  }
}

export async function updateWarranty(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const { access } = await requireUser({ area: "warranties", level: "edit" });
    const id = await visibleItem(idFrom(fd), access);
    const item = parseItem(rawFrom(fd, ITEM_KEYS));
    if (!item.ok) throw new ValidationError(item.error);
    await db
      .update(warrantyItems)
      .set(access.owner ? { ...item.value, visibility: visibilityFrom(fd) } : item.value)
      .where(eq(warrantyItems.id, id));
    refresh();
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}

export async function deleteWarranty(fd: FormData): Promise<void> {
  const { access } = await requireUser({ area: "warranties", level: "edit" });
  const id = await visibleItem(idFrom(fd), access);
  await deleteSharedDataOf("warranty", id);
  await db.delete(warrantyItems).where(eq(warrantyItems.id, id));
  redirect("/warranties");
}

export async function createCover(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const { access } = await requireUser({ area: "warranties", level: "edit" });
    const itemId = await visibleItem(idFrom(fd, "itemId"), access);
    const r = parseCover(rawFrom(fd, COVER_KEYS), await purchaseDateOf(itemId));
    if (!r.ok) throw new ValidationError(r.error);
    await db.insert(warrantyCovers).values({ ...r.value, itemId });
    refresh();
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}

export async function updateCover(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const { access } = await requireUser({ area: "warranties", level: "edit" });
    const id = idFrom(fd);
    const itemId = await itemOfCover(id, access);
    const r = parseCover(rawFrom(fd, COVER_KEYS), await purchaseDateOf(itemId));
    if (!r.ok) throw new ValidationError(r.error);
    await db.update(warrantyCovers).set(r.value).where(eq(warrantyCovers.id, id));
    refresh();
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}

export async function deleteCover(fd: FormData): Promise<void> {
  const { access } = await requireUser({ area: "warranties", level: "edit" });
  const id = idFrom(fd);
  await itemOfCover(id, access);
  await db.delete(warrantyCovers).where(eq(warrantyCovers.id, id));
  refresh();
}

export async function createClaim(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const { access } = await requireUser({ area: "warranties", level: "edit" });
    const itemId = await visibleItem(idFrom(fd, "itemId"), access);
    const r = parseClaim(rawFrom(fd, CLAIM_KEYS), todayInAppTz());
    if (!r.ok) throw new ValidationError(r.error);
    await db.insert(warrantyClaims).values({ ...r.value, itemId });
    refresh();
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}

export async function updateClaim(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const { access } = await requireUser({ area: "warranties", level: "edit" });
    const id = idFrom(fd);
    await itemOfClaim(id, access);
    const r = parseClaim(rawFrom(fd, CLAIM_KEYS), todayInAppTz());
    if (!r.ok) throw new ValidationError(r.error);
    await db.update(warrantyClaims).set(r.value).where(eq(warrantyClaims.id, id));
    refresh();
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}

export async function deleteClaim(fd: FormData): Promise<void> {
  const { access } = await requireUser({ area: "warranties", level: "edit" });
  const id = idFrom(fd);
  await itemOfClaim(id, access);
  await db.delete(warrantyClaims).where(eq(warrantyClaims.id, id));
  refresh();
}
