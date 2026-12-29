import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AddCheque } from "@/components/cheques/cheque-form-sheet";
import { ChequeWall } from "@/components/cheques/cheque-wall";
import { FirstAddButton, FirstAddProvider } from "@/components/shared/first-add";
import { KeepShown } from "@/components/shared/last-shown";
import { EmptyPage } from "@/components/shell/empty-page";
import { PageHeader } from "@/components/shell/page-header";
import { isModuleEnabled } from "@/config/app.config";
import { listCheques } from "@/features/cheques/queries";
import { requirePage } from "@/lib/auth";
import { todayInAppTz } from "@/lib/format";
import ChequesLoading from "./loading";

export const metadata: Metadata = { title: "Cheques" };

async function Wall() {
  await connection();
  await requirePage("owner");
  const rows = await listCheques();
  return (
    <FirstAddProvider empty={rows.length === 0}>
      <PageHeader title="Cheques" actions={<AddCheque />} />
      {rows.length > 0 ? (
        <div className="mt-4">
          <ChequeWall
            today={todayInAppTz()}
            cheques={rows.map(({ id, kind, fromParty, bank, amount, chequeDate, note, status, depositedOn, completedOn, statusHistory }) => ({ id, kind, fromParty, bank, amount, chequeDate, note, status, depositedOn, completedOn, statusHistory }))}
          />
        </div>
      ) : (
        <>
          <KeepShown list="cheques" count={0} />
          <EmptyPage kind="cheques" title="No cheques yet" hint="Add a cheque you were given, and the hub reminds you when to deposit it." action={<FirstAddButton>Add a cheque</FirstAddButton>} />
        </>
      )}
    </FirstAddProvider>
  );
}

export default function ChequesPage() {
  if (!isModuleEnabled("cheques")) notFound();
  return (
    <Suspense fallback={<ChequesLoading />}>
      <Wall />
    </Suspense>
  );
}
