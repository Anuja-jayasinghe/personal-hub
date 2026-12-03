import Link from "next/link";
import { noteExcerpt, vaultHref, type VaultNote } from "@/features/vault/notes";

export function VaultNoteCards({ notes, query }: { notes: VaultNote[]; query: string }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {notes.map((note) => (
        <li key={note.name} className="min-w-0">
          <Link href={vaultHref(note.name)} prefetch={false}
            className="block h-full min-h-28 rounded-2xl border bg-card p-4 outline-none hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring">
            <h2 className="break-words font-display text-lg font-semibold">{note.name}</h2>
            <p className="mt-1 line-clamp-3 break-words text-sm text-muted-foreground">{noteExcerpt(note.body, query) || "Empty note"}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
