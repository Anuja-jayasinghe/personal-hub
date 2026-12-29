import { eq, like } from "drizzle-orm";
import type { Db } from "@/db/read";
import { appSettings } from "@/db/schema";
import type { AvatarKey } from "./avatars";

/**
 * Each person's character (C466): one `app_settings` row per email address, as with What Home shows. The caller passes
 * the database and has already checked who is asking.
 */
const PREFIX = "avatar:";
export const avatarKey = (email: string) => PREFIX + email.trim().toLowerCase();

/** What is saved for everyone, by address. Check a value with `mayUse` before showing it. */
export async function readAvatars(db: Db): Promise<Map<string, unknown>> {
  const rows = await db.select({ key: appSettings.key, value: appSettings.value }).from(appSettings).where(like(appSettings.key, `${PREFIX}%`));
  return new Map(rows.map((row) => [row.key.slice(PREFIX.length), row.value]));
}

/** Keeps the one a person was given. It never replaces one they have. */
export async function keepFirstAvatar(db: Db, email: string, key: AvatarKey): Promise<void> {
  await db.insert(appSettings).values({ key: avatarKey(email), value: key }).onConflictDoNothing();
}

export async function saveAvatar(db: Db, email: string, key: AvatarKey): Promise<void> {
  await db
    .insert(appSettings)
    .values({ key: avatarKey(email), value: key })
    .onConflictDoUpdate({ target: appSettings.key, set: { value: key, updatedAt: new Date() } });
}

export async function removeAvatar(db: Db, email: string): Promise<void> {
  await db.delete(appSettings).where(eq(appSettings.key, avatarKey(email)));
}
