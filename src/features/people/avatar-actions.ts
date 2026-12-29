"use server";

import { refresh } from "next/cache";
import { db } from "@/db";
import { toActionState } from "@/features/shared/errors";
import type { ActionState } from "@/features/shared/types";
import { ValidationError } from "@/features/shared/validation";
import { requireUser } from "@/lib/auth";
import { saveAvatar } from "./avatar-store";
import { mayUse } from "./avatars";

/** Changes the character of the person asking, and nobody else's: the address comes from the session (C466). */
export async function setAvatar(key: string): Promise<ActionState> {
  try {
    const user = await requireUser("signed-in");
    if (!mayUse(key, user.access.owner)) throw new ValidationError("That one is not yours to pick.");
    await saveAvatar(db, user.email, key);
    refresh();
    return { ok: true };
  } catch (err) {
    return toActionState(err);
  }
}
