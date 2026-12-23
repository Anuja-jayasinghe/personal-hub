import { eq, sql } from "drizzle-orm";
import type { Db } from "@/db/read";
import { appSettings } from "@/db/schema";
import { hiddenFrom, type TileKey } from "./tiles";

/**
 * Each person's Home choice: one `app_settings` row per email address, holding what they HID. The caller
 * passes the database and has already checked who is asking.
 */
export const homeTilesKey = (email: string) => `home-tiles:${email.trim().toLowerCase()}`;

export async function readHiddenTiles(db: Db, email: string): Promise<TileKey[]> {
  const [row] = await db.select({ value: appSettings.value }).from(appSettings).where(eq(appSettings.key, homeTilesKey(email)));
  return hiddenFrom(row?.value);
}

/** One statement that merges one tile into what is saved (jsonb `||`), so two switches never undo each other. */
export async function saveTile(db: Db, email: string, key: TileKey, shown: boolean): Promise<void> {
  const patch = { [key]: !shown };
  await db
    .insert(appSettings)
    .values({ key: homeTilesKey(email), value: patch })
    .onConflictDoUpdate({
      target: appSettings.key,
      set: { value: sql`${appSettings.value} || ${JSON.stringify(patch)}::jsonb`, updatedAt: new Date() },
    });
}
