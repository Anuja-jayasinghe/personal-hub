"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { warrantyCovers, warrantyItems } from "@/db/schema";
import type { Access } from "@/features/people/access";
import { deleteSharedDataOf } from "@/features/shared/cleanup";
import type { ActionState } from "@/features/shared/types";
import { idFrom, ValidationError } from "@/features/shared/validation";
import { requireUser } from "@/lib/auth";
import { safeErrorSummary } from "@/lib/errors";
import { todayInAppTz } from "@/lib/format";
import { leadCover } from "./logic";
import { canSeeWarranty } from "./queries";
import { parseWarranty, VISIBILITIES, type Visibility } from "./validate";

// Every action needs Edit in Warranties and then checks the record itself (WARR-003): Server Actions are
// public HTTP endpoints, so an id in a form proves nothing.

const KEYS = ["name", "kind", "mode", "purchasedOn", "months", "endsOn", "seller", "serialNumber"];

const NOT_FOUND = "That item could not be found.";

/** Never logs the error itself: a failed query's message carries its parameters (serial numbers, prices). */
function failure(err: unknown): ActionState {
  if (err instanceof ValidationError) return { ok: false, error: err.message };
  console.error(`Warranty action failed: ${safeErrorSummary(err)}`);
  return { ok: false, error: "Something went wrong. Please try again." };
}

function rawFrom(fd: FormData) {
  const raw: Record<string, string | undefined> = {};
  for (const k of KEYS) {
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

function parsed(fd: FormData) {
  const r = parseWarranty(rawFrom(fd));
  if (!r.ok) throw new ValidationError(r.error);
  return r.value;
}

export async function createWarranty(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const { access } = await requireUser({ area: "warranties", level: "edit" });
    const { item, period } = parsed(fd);
    // Only an owner may make something private: a shared person would lose sight of what they just added.
    const visibility: Visibility = access.owner ? visibilityFrom(fd) : "shared";
    const id = await db.transaction(async (tx) => {
      const [row] = await tx.insert(warrantyItems).values({ ...item, visibility }).returning({ id: warrantyItems.id });
      if (period) await tx.insert(warrantyCovers).values({ ...period, label: "Warranty", itemId: row.id });
      return row.id;
    });
    refresh();
    return { ok: true, id };
  } catch (err) {
    return failure(err);
  }
}

/**
 * Saves what the form shows and nothing else, so the details it no longer shows are kept (C282, until
 * step 13). The period is the item's one cover: it is only rewritten when its end date changes.
 */
export async function updateWarranty(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const { access } = await requireUser({ area: "warranties", level: "edit" });
    const id = await visibleItem(idFrom(fd), access);
    const { item, period } = parsed(fd);
    const covers = await db.select().from(warrantyCovers).where(eq(warrantyCovers.itemId, id));
    const lead = leadCover(covers, todayInAppTz()) ?? covers[0] ?? null;
    if (period && !period.startsOn) {
      const [saved] = await db.select({ purchasedOn: warrantyItems.purchasedOn }).from(warrantyItems).where(eq(warrantyItems.id, id));
      if (saved.purchasedOn && period.endsOn < saved.purchasedOn) throw new ValidationError("The end date is before the day you bought it.");
    }
    await db.transaction(async (tx) => {
      await tx
        .update(warrantyItems)
        .set(access.owner ? { ...item, visibility: visibilityFrom(fd) } : item)
        .where(eq(warrantyItems.id, id));
      // Left alone when nothing about it changed; a length that now gives the same end date is still a change.
      const sameEnd = (period?.endsOn ?? null) === (lead?.endsOn ?? null);
      if (sameEnd && (!period?.months || (period.months === lead?.months && period.startsOn === lead?.startsOn))) return;
      if (!lead) {
        if (period) await tx.insert(warrantyCovers).values({ ...period, label: "Warranty", itemId: id });
        return;
      }
      await tx
        .update(warrantyCovers)
        .set({ startsOn: period?.startsOn ?? lead.startsOn, months: period?.months ?? null, endsOn: period?.endsOn ?? null })
        .where(eq(warrantyCovers.id, lead.id));
    });
    refresh();
    return { ok: true };
  } catch (err) {
    return failure(err);
  }
}

/** No redirect: it runs when the Undo message goes, wherever the person is by then. */
export async function deleteWarranty(fd: FormData): Promise<void> {
  const { access } = await requireUser({ area: "warranties", level: "edit" });
  const id = await visibleItem(idFrom(fd), access);
  await deleteSharedDataOf("warranty", id);
  await db.delete(warrantyItems).where(eq(warrantyItems.id, id));
  refresh();
}
