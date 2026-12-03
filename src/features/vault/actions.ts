"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { listVaultNotes, readVaultCards, vaultConfig, writeVaultNote } from "./github";
import { matchesVaultNote, MAX_NOTE_LENGTH, noteName, sampleNotes, VAULT_SEARCH_LIMIT } from "./notes";

export async function saveVaultNote(data: FormData) {
  await requireUser("owner");
  const config = vaultConfig();
  const rawName = data.get("name");
  const revision = data.get("revision");
  const body = data.get("body");
  const untitled = typeof rawName === "string" && !rawName.trim() && revision === "";
  const name = untitled
    ? `Untitled ${randomUUID().slice(0, 8)}`
    : typeof rawName === "string" ? noteName(rawName) : null;
  if (!name || typeof revision !== "string" || (revision && !/^[0-9a-f]{40}$/i.test(revision))) {
    return { error: "Use a valid note title and reopen the note before saving." };
  }
  if (typeof body !== "string" || body.length > MAX_NOTE_LENGTH) return { error: "Keep the note under 100,000 characters." };
  if (untitled && !body.trim()) return { error: "Write something before saving an untitled note." };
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

export async function searchVaultNotes(value: string) {
  await requireUser("owner");
  const term = typeof value === "string" ? value.trim().slice(0, 120) : "";
  if (!term) return { notes: [], incomplete: false };
  const config = vaultConfig();
  if (!config) return { notes: sampleNotes.filter((note) => matchesVaultNote(note, term)), incomplete: false };

  const names = await listVaultNotes(config);
  const result = await readVaultCards(config, names.slice(0, VAULT_SEARCH_LIMIT));
  return {
    notes: result.notes.filter((note) => matchesVaultNote(note, term)),
    incomplete: result.incomplete || names.length > VAULT_SEARCH_LIMIT,
  };
}
