"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveVaultNote } from "@/features/vault/actions";
import { linkedNotes, MAX_NOTE_LENGTH, vaultHref, type VaultNote } from "@/features/vault/notes";

const MarkdownPreview = dynamic(() => import("./preview"), {
  loading: () => <p className="text-sm text-muted-foreground">Loading preview…</p>,
});

export function VaultEditor({ note, readOnly, saved }: { note?: VaultNote; readOnly: boolean; saved: boolean }) {
  const router = useRouter();
  const [name, setName] = useState(note?.name ?? "");
  const [body, setBody] = useState(note?.body ?? "");
  const [preview, setPreview] = useState(readOnly);
  const [error, setError] = useState("");
  const [saving, startSave] = useTransition();
  const dirty = name !== (note?.name ?? "") || body !== (note?.body ?? "");
  const links = linkedNotes(body);

  return (
    <form className="min-w-0 space-y-4 rounded-2xl border bg-card p-4 sm:p-6" action={(data) => {
      setError("");
      startSave(async () => {
        try {
          const result = await saveVaultNote(data);
          if (result.error) setError(result.error);
          else if (result.name) router.replace(`${vaultHref(result.name)}&saved=1`);
        } catch {
          setError("Could not confirm the save. Your draft is intact.");
        }
      });
    }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="min-w-0 break-all font-display text-xl font-semibold">{note?.name ?? "New note"}</h2>
        {!readOnly ? (
          <div className="flex items-center gap-2">
            <span role="status" className="text-xs text-muted-foreground">
              {saving ? "Saving…" : dirty || !note ? "Draft" : saved ? "Saved" : ""}
            </span>
            <Button type="submit" disabled={saving || !dirty} size="sm">Save note</Button>
          </div>
        ) : null}
      </div>
      <input type="hidden" name="revision" value={note?.revision ?? ""} />
      {note ? <input type="hidden" name="name" value={note.name} /> : (
        <label className="block space-y-1 text-sm">
          <span>Title (optional)</span>
          <Input name="name" maxLength={120} value={name} readOnly={saving} onChange={(event) => setName(event.target.value)} />
        </label>
      )}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      {!readOnly ? (
        <Button type="button" variant="outline" size="sm" onClick={() => setPreview(!preview)}>{preview ? "Edit Markdown" : "Preview"}</Button>
      ) : null}
      {preview ? (
        <MarkdownPreview body={body} />
      ) : null}
      {!readOnly ? (
        <label className={preview ? "hidden" : "block space-y-1 text-sm"}>
          <span>Markdown</span>
          <textarea name="body" autoFocus={!note} value={body} maxLength={MAX_NOTE_LENGTH} readOnly={saving} onChange={(event) => setBody(event.target.value)}
            className="min-h-60 w-full resize-y rounded-xl border bg-background p-3 font-mono text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
            placeholder="Write a note, add a checklist, or link to [[Another note]]." />
        </label>
      ) : null}
      {links.length ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="text-muted-foreground">Linked notes</span>
          {links.map((link) => <Link key={link} href={vaultHref(link)} prefetch={false} className="inline-flex min-h-11 items-center break-all text-primary hover:underline">{link}</Link>)}
        </div>
      ) : null}
    </form>
  );
}
