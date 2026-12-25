import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { EditCheque } from "@/components/cheques/cheque-form-sheet";
import { ChequeItem } from "@/components/cheques/cheque-item";
import { Fresh } from "@/components/shared/fresh";
import { PageTopBar } from "@/components/shell/page-header";
import { isModuleEnabled } from "@/config/app.config";
import { getCheque } from "@/features/cheques/queries";
import { attachmentsByOwner } from "@/features/shared/queries";
import { requirePage } from "@/lib/auth";
import { todayInAppTz } from "@/lib/format";
import ChequeLoading from "./loading";

// The title never carries a name or amount: it would be read before the access check.
export const metadata: Metadata = { title: "Cheque" };

type Search = { new?: string };

async function ChequeContent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  await connection();
  await requirePage("owner");
  const { id } = await params;
  const query = await searchParams;
  const cheque = await getCheque(id);
  if (!cheque) notFound();
  const { kind, fromParty, bank, amount, chequeDate, note, status, depositedOn, completedOn, statusHistory } = cheque;

  const [photos, documents] = await Promise.all([attachmentsByOwner("cheque", [id]), attachmentsByOwner("cheque_return", [id])]);
  const file = (a: { id: string; fileName: string; mimeType: string; createdAt: Date }) => ({ id: a.id, fileName: a.fileName, mimeType: a.mimeType, createdAt: a.createdAt });

  return (
    <div className="flex flex-col gap-4">
      <PageTopBar
        parent={{ href: "/cheques", label: "Cheques" }}
        actions={<EditCheque cheque={{ id, kind, status, fromParty, bank, amount, chequeDate, note }} />}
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
    </div>
  );
}

export default function ChequePage(props: PageProps<"/cheques/[id]">) {
  if (!isModuleEnabled("cheques")) notFound();
  return (
    <Suspense fallback={<ChequeLoading />}>
      <ChequeContent params={props.params as Promise<{ id: string }>} searchParams={props.searchParams as Promise<Search>} />
    </Suspense>
  );
}
