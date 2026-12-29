"use server";

import { refresh } from "next/cache";
import { db } from "@/db";
import { toActionState } from "@/features/shared/errors";
import type { ActionState } from "@/features/shared/types";
import { ValidationError } from "@/features/shared/validation";
import { requireUser } from "@/lib/auth";
import { saveTile } from "./store";
import { isTileKey, tilesFor } from "./tiles";

/** Shows or hides one Home tile for the person asking, and nobody else: the address comes from the session. */
export async function setHomeTile(key: string, shown: boolean): Promise<ActionState> {
  try {
    const user = await requireUser("signed-in");
    if (!isTileKey(key) || !tilesFor(user.access).includes(key) || typeof shown !== "boolean") {
      throw new ValidationError("That is not a tile you can choose.");
    }
    await saveTile(db, user.email, key, shown);
    refresh();
    return { ok: true };
  } catch (err) {
    return toActionState(err);
  }
}
