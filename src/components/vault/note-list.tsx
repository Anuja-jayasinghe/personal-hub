"use client";

import Link from "next/link";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { vaultHref } from "@/features/vault/notes";

export function VaultNoteList({ names, selected }: { names: string[]; selected?: string }) {
  const [query, setQuery] = useState("");
  const matches = names.filter((name) => name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <section aria-label="Vault notes" className="space-y-3 rounded-2xl border bg-card p-4">
      <Input aria-label="Search note titles" type="search" placeholder="Search note titles" value={query} onChange={(event) => setQuery(event.target.value)} />
      {matches.length ? (
        <ul className="space-y-1">
          {matches.map((name) => (
            <li key={name}>
              <Link prefetch={false} href={vaultHref(name)} aria-current={selected === name ? "page" : undefined}
                className="flex min-h-11 items-center break-all rounded-lg px-3 text-sm hover:bg-muted aria-[current=page]:bg-muted aria-[current=page]:font-semibold">
                {name}
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="px-3 text-sm text-muted-foreground">{query ? "No matching notes." : "Your vault is empty."}</p>}
    </section>
  );
}
