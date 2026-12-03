"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { searchVaultNotes } from "@/features/vault/actions";
import { VaultNoteCards } from "./note-cards";
import type { VaultNote } from "@/features/vault/notes";

export function VaultInbox({ notes, incomplete, children }: { notes: VaultNote[]; incomplete: boolean; children?: React.ReactNode }) {
  const [value, setValue] = useState("");
  const [result, setResult] = useState<{ term: string; notes: VaultNote[]; incomplete: boolean } | null>(null);
  const [error, setError] = useState(false);
  const [loading, startSearch] = useTransition();
  const visible = result?.notes ?? notes;

  return (
    <section aria-label="Vault inbox" className="space-y-4">
      <form className="flex gap-2" onSubmit={(event) => {
        event.preventDefault();
        const term = value.trim();
        setError(false);
        if (!term) {
          setResult(null);
          return;
        }
        startSearch(async () => {
          try {
            const response = await searchVaultNotes(term);
            setResult({ term, ...response });
          } catch {
            setError(true);
          }
        });
      }}>
        <Input type="search" value={value} onChange={(event) => setValue(event.target.value)} maxLength={120}
          readOnly={loading} aria-label="Search notes" placeholder="Search notes" />
        <Button type="submit" variant="outline" disabled={loading}>{loading ? "Searching…" : "Search"}</Button>
        {result ? <Button type="button" variant="ghost" disabled={loading} onClick={() => {
          setValue("");
          setResult(null);
          setError(false);
        }}>Clear</Button> : null}
      </form>
      {error ? <p role="alert" className="text-sm text-destructive">Search couldn’t finish. Try again.</p> : null}
      {(result?.incomplete ?? incomplete) ? <p role="status" className="text-sm text-muted-foreground">Some notes weren’t included in these results.</p> : null}
      {visible.length ? <VaultNoteCards notes={visible} query={result?.term ?? ""} /> : (
        <p className="rounded-xl border p-4 text-sm text-muted-foreground">{result ? "No matching notes." : "No notes to show."}</p>
      )}
      {!result ? children : null}
    </section>
  );
}
