import "server-only";
import { and, asc, eq, inArray, type SQL } from "drizzle-orm";
import { connection } from "next/server";
import { readDb } from "@/db/read";
import { warrantyCovers, warrantyItems, type WarrantyCover, type WarrantyItem } from "@/db/schema";
import { allows, type Access } from "@/features/people/access";
import { UUID_RE } from "@/features/shared/validation";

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

/** One item with its period, or null when it is not there for this person. */
export async function getWarranty(id: string, access: Access): Promise<WarrantyRow | null> {
  await connection();
  if (!UUID_RE.test(id) || !allows(access, "warranties", "see")) return null;
  const db = await readDb();
  const [item] = await db.select().from(warrantyItems).where(and(eq(warrantyItems.id, id), visibleTo(access)));
  if (!item) return null;
  const covers = await db.select().from(warrantyCovers).where(eq(warrantyCovers.itemId, id)).orderBy(asc(warrantyCovers.endsOn), asc(warrantyCovers.label));
  return { ...item, covers };
}

/** The per-record check for actions and private files: the section, then the private flag. */
export async function canSeeWarranty(id: string, access: Access): Promise<boolean> {
  await connection();
  if (!UUID_RE.test(id) || !allows(access, "warranties", "see")) return false;
  const db = await readDb();
  const [row] = await db.select({ id: warrantyItems.id }).from(warrantyItems).where(and(eq(warrantyItems.id, id), visibleTo(access)));
  return row !== undefined;
}
