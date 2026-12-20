import "server-only";
import { and, asc, eq, inArray, type SQL } from "drizzle-orm";
import { connection } from "next/server";
import { readDb, type Db } from "@/db/read";
import { warrantyClaims, warrantyCovers, warrantyItems, type WarrantyClaim, type WarrantyCover, type WarrantyItem } from "@/db/schema";
import { allows, type Access } from "@/features/people/access";
import { UUID_RE } from "@/features/shared/validation";
import type { Visibility } from "./validate";

/**
 * Warranty reads. Every one that serves a person takes their access and applies the private flag in the
 * query (WARR-003), so a private row never leaves the database for someone else.
 */

/** The owners see everything; everyone else only what is shared. */
function visibleTo(access: Access): SQL | undefined {
  return access.owner ? undefined : eq(warrantyItems.visibility, "shared");
}

export type WarrantyRow = WarrantyItem & { covers: WarrantyCover[] };

/** The items this person may see, by name, each with its covers. */
export async function listWarranties(access: Access): Promise<WarrantyRow[]> {
  await connection();
  if (!allows(access, "warranties", "see")) return [];
  const db = await readDb();
  const items = await db.select().from(warrantyItems).where(visibleTo(access)).orderBy(asc(warrantyItems.name));
  if (items.length === 0) return [];
  const covers = await db
    .select()
    .from(warrantyCovers)
    .where(inArray(warrantyCovers.itemId, items.map((i) => i.id)))
    .orderBy(asc(warrantyCovers.endsOn), asc(warrantyCovers.label));
  return items.map((item) => ({ ...item, covers: covers.filter((c) => c.itemId === item.id) }));
}

/** One item with its covers and claims, or null when it is not there for this person. */
export async function getWarranty(id: string, access: Access): Promise<(WarrantyRow & { claims: WarrantyClaim[] }) | null> {
  await connection();
  if (!UUID_RE.test(id) || !allows(access, "warranties", "see")) return null;
  const db = await readDb();
  const [item] = await db.select().from(warrantyItems).where(and(eq(warrantyItems.id, id), visibleTo(access)));
  if (!item) return null;
  const [covers, claims] = await Promise.all([
    db.select().from(warrantyCovers).where(eq(warrantyCovers.itemId, id)).orderBy(asc(warrantyCovers.endsOn), asc(warrantyCovers.label)),
    db.select().from(warrantyClaims).where(eq(warrantyClaims.itemId, id)).orderBy(asc(warrantyClaims.claimedOn)),
  ]);
  return { ...item, covers, claims };
}

/** The per-record check for actions and private files: the section, then the private flag. */
export async function canSeeWarranty(id: string, access: Access): Promise<boolean> {
  await connection();
  if (!UUID_RE.test(id) || !allows(access, "warranties", "see")) return false;
  const db = await readDb();
  const [row] = await db.select({ id: warrantyItems.id }).from(warrantyItems).where(and(eq(warrantyItems.id, id), visibleTo(access)));
  return row !== undefined;
}

export type CoverForReminder = { coverId: string; itemId: string; itemName: string; label: string; endsOn: string | null };

/**
 * Covers of items still in use, of one visibility, for the reminder sources. Not filtered by person:
 * the source's section ("warranties", or "owner" for private items) decides who hears it. `from` is for
 * the daily notification run, which has no signed-in person.
 */
export async function listCoversForReminders(visibility: Visibility, from?: Db): Promise<CoverForReminder[]> {
  await connection();
  const db = from ?? (await readDb());
  return db
    .select({ coverId: warrantyCovers.id, itemId: warrantyItems.id, itemName: warrantyItems.name, label: warrantyCovers.label, endsOn: warrantyCovers.endsOn })
    .from(warrantyCovers)
    .innerJoin(warrantyItems, eq(warrantyItems.id, warrantyCovers.itemId))
    .where(and(eq(warrantyItems.visibility, visibility), eq(warrantyItems.status, "active")));
}
