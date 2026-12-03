"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { vaultConfig, writeVaultNote } from "./github";
import { MAX_NOTE_LENGTH, noteName } from "./notes";

export async function saveVaultNote(data: FormData) {
  await requireUser("owner");
  const config = vaultConfig();
  const rawName = data.get("name");
  const revision = data.get("revision");
  const body = data.get("body");
  const name = typeof rawName === "string" ? noteName(rawName) : null;
  if (!name || typeof revision !== "string" || (revision && !/^[0-9a-f]{40}$/i.test(revision))) {
    return { error: "Use a valid note title and reopen the note before saving." };
  }
  if (typeof body !== "string" || body.length > MAX_NOTE_LENGTH) return { error: "Keep the note under 100,000 characters." };
  if (!config) return { error: "Connect a sample vault before saving." };

  try {
    const outcome = await writeVaultNote(config, name, revision, body);
    if (outcome === "conflict") return { error: "This note changed in GitHub or already exists. Your draft is intact. Open the latest note in another tab to compare." };
    if (outcome !== "saved") return { error: "GitHub did not confirm the save. Your draft is intact." };
  } catch {
    return { error: "Could not confirm the save. Your draft is intact. Check the note in another tab before trying again." };
  }
  revalidatePath("/vault");
  return { name };
}
