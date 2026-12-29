import "server-only";
import { after } from "next/server";
import { cache } from "react";
import { readDb } from "@/db/read";
import { getAuthState } from "@/lib/auth";
import { safeErrorSummary } from "@/lib/errors";
import { keepFirstAvatar, readAvatars } from "./avatar-store";
import { firstAvatar, mayUse, type AvatarKey } from "./avatars";

/**
 * The character of whoever is asking (C466). The first time, they are given one and it is kept, after the page has been
 * sent. Someone still waiting for approval sees one too, but nothing is saved for them. Null for everyone else.
 */
export const getAvatar = cache(async (): Promise<AvatarKey | null> => {
  const state = await getAuthState();
  if (state.status === "pending") return firstAvatar(state.email, [], false);
  if (state.status !== "ok") return null;
  const { email } = state;
  const owner = state.access.owner;
  try {
    const db = await readDb();
    const all = await readAvatars(db);
    const saved = all.get(email.trim().toLowerCase());
    if (mayUse(saved, owner)) return saved;
    const first = firstAvatar(email, [...all.values()], owner);
    if (saved === undefined) {
      after(() => keepFirstAvatar(db, email, first).catch((err) => console.error(`Could not keep a first avatar: ${safeErrorSummary(err)}`)));
    }
    return first;
  } catch (err) {
    // A picture is never a reason to lose the page.
    console.error(`Could not read the avatars: ${safeErrorSummary(err)}`);
    return firstAvatar(email, [], owner);
  }
});
