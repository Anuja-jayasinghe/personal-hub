import { Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ChequeForm } from "@/components/cheques/cheque-form";
import { ChequeItem } from "@/components/cheques/cheque-item";
import { Fresh } from "@/components/shared/fresh";
import { PageTopBar } from "@/components/shell/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { isModuleEnabled } from "@/config/app.config";
import { getCheque } from "@/features/cheques/queries";
import { attachmentsByOwner } from "@/features/shared/queries";
import { requirePage } from "@/lib/auth";
import { todayInAppTz } from "@/lib/format";

// The title never carries a name or amount: it would be read before the access check.
export const metadata: Metadata = { title: "Cheque" };

type Search = { edit?: string; new?: string };

async function ChequeContent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  await connection();
  await requirePage("owner");
  const { id } = await params;
  const query = await searchParams;
  const cheque = await getCheque(id);
  if (!cheque) notFound();
  const { kind, fromParty, bank, amount, chequeDate, note, status, depositedOn, completedOn, statusHistory } = cheque;

  if (query.edit) {
    return (
      <Fresh key={`edit-${id}`}>
        <ChequeForm initial={{ id, kind, status, fromParty: fromParty ?? "", bank: bank ?? "", amount: amount?.replace(/\.00$/, "") ?? "", chequeDate: chequeDate ?? "", note: note ?? "" }} />
      </Fresh>
    );
  }

  const [photos, documents] = await Promise.all([attachmentsByOwner("cheque", [id]), attachmentsByOwner("cheque_return", [id])]);
  const file = (a: { id: string; fileName: string; mimeType: string; createdAt: Date }) => ({ id: a.id, fileName: a.fileName, mimeType: a.mimeType, createdAt: a.createdAt });

  return (
    <>
      <PageTopBar
        parent={{ href: "/cheques", label: "Cheques" }}
        actions={
          <Link href={`/cheques/${id}?edit=1`} className={buttonVariants({ variant: "outline", className: "min-h-11 rounded-[0.875rem]" })}>
            <Pencil aria-hidden className="size-4" /> Edit
          </Link>
        }
      />
      <Fresh key={id}>
        <ChequeItem
          cheque={{ id, kind, fromParty, bank, amount, chequeDate, note, status, depositedOn, completedOn, statusHistory }}
          photos={(photos.get(id) ?? []).map(file)}
          document={(documents.get(id) ?? []).map(file)[0] ?? null}
          today={todayInAppTz()}
          fresh={query.new === "1"}
        />
      </Fresh>
    </>
  );
}

export default function ChequePage(props: PageProps<"/cheques/[id]">) {
  if (!isModuleEnabled("cheques")) notFound();
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full rounded-3xl" aria-label="Loading cheque" />}>
      <ChequeContent params={props.params as Promise<{ id: string }>} searchParams={props.searchParams as Promise<Search>} />
    </Suspense>
  );
}
