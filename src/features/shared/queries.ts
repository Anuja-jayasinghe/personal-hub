import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { connection } from "next/server";
import { readDb } from "@/db/read";
import { attachments, type Attachment } from "@/db/schema";
import type { OwnerType } from "@/lib/owners";

// Every query starts with connection(): database reads must happen at request time, never while
// pre-rendering (Next.js cache components).

/** Attachments for many owners of one type in a single query, grouped by owner id. */
export async function attachmentsByOwner(
  ownerType: OwnerType,
  ownerIds: string[],
): Promise<Map<string, Attachment[]>> {
  await connection();
  const db = await readDb();
  const grouped = new Map<string, Attachment[]>();
  if (ownerIds.length === 0) return grouped;

  const rows = await db
    .select()
    .from(attachments)
    .where(and(eq(attachments.ownerType, ownerType), inArray(attachments.ownerId, ownerIds)))
    .orderBy(attachments.createdAt);

  for (const row of rows) {
    const list = grouped.get(row.ownerId) ?? [];
    list.push(row);
    grouped.set(row.ownerId, list);
  }
  return grouped;
}

export async function getAttachment(id: string) {
  await connection();
  const db = await readDb();
  const [row] = await db.select().from(attachments).where(eq(attachments.id, id));
  return row ?? null;
}
