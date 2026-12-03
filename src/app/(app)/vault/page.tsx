import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NotebookPen } from "lucide-react";
import { OwnerOnly } from "@/components/settings/owner-only";
import { PageHeader } from "@/components/shell/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { VaultEditor } from "@/components/vault/editor";
import { VaultNoteList } from "@/components/vault/note-list";
import { listVaultNotes, readVaultNote, vaultConfig } from "@/features/vault/github";
import { noteName, sampleNotes } from "@/features/vault/notes";
import { requirePage } from "@/lib/auth";

export const metadata: Metadata = { title: "Vault" };

async function VaultContent({ searchParams }: Pick<PageProps<"/vault">, "searchParams">) {
  await requirePage("owner");
  const query = await searchParams;
  const selected = typeof query.note === "string" ? noteName(query.note) ?? undefined : undefined;
  const config = vaultConfig();
  const creating = query.new === "1" && !!config;

  const data = await Promise.all([
    config ? listVaultNotes(config) : sampleNotes.map((item) => item.name),
    selected && !creating
      ? config ? readVaultNote(config, selected) : sampleNotes.find((item) => item.name === selected)
      : null,
  ]).catch(() => null);

  if (!data) return <p role="alert" className="rounded-2xl border bg-card p-4 text-sm">Could not open the Vault. Check the connection to the private repository and try again.</p>;
  const [names, note] = data;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {config ? `${names.length} ${names.length === 1 ? "note" : "notes"} in your private vault`
            : "Sample notes · connect a private sample vault to try saving."}
        </p>
        {config ? <Link href="/vault?new=1" className={buttonVariants()}>
          <NotebookPen aria-hidden className="size-4" /> New note
        </Link> : null}
      </div>
      <div className="grid items-start gap-4 md:grid-cols-[minmax(12rem,1fr)_minmax(0,2.5fr)]">
        <div className={creating || note ? "hidden md:block" : ""}>
          <VaultNoteList names={names.sort((a, b) => a.localeCompare(b))} selected={selected} />
        </div>
        {creating || note ? (
          <div className="min-w-0 space-y-2">
            <Link href="/vault" className="inline-flex min-h-11 items-center text-sm font-medium text-primary md:hidden">← All notes</Link>
            <VaultEditor key={note ? `${note.name}:${note.revision}` : "new"} note={note ?? undefined}
              readOnly={!config} saved={query.saved === "1"} />
          </div>
        ) : (
          <p className="hidden rounded-2xl border border-dashed p-6 text-sm text-muted-foreground md:block">
            {selected ? "This note could not be found." : "Open a note to read or edit it."}
          </p>
        )}
        {selected && !note && !creating ? <p className="text-sm text-muted-foreground md:hidden">This note could not be found.</p> : null}
      </div>
    </>
  );

}

export default function VaultPage({ searchParams }: PageProps<"/vault">) {
  return (
    <OwnerOnly>
      <PageHeader title="Vault" description="Find and connect your personal notes." parent={{ href: "/more", label: "More" }} />
      <Suspense fallback={<Skeleton className="h-52 rounded-2xl" />}>
        <VaultContent searchParams={searchParams} />
      </Suspense>
    </OwnerOnly>
  );
}
