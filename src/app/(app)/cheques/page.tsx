import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AddChequeSheet } from "@/components/cheques/cheque-sheets";
import { ChequesView } from "@/components/cheques/cheques-view";
import { PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { isModuleEnabled } from "@/config/app.config";
import { listCheques } from "@/features/cheques/queries";
import { attachmentsByOwner } from "@/features/shared/queries";
import { requirePage } from "@/lib/auth";
import { todayInAppTz } from "@/lib/format";

export const metadata: Metadata = { title: "Cheques" };

async function ChequesContent({ today }: { today: string }) {
  const rows = await listCheques();
  const photos = await attachmentsByOwner("cheque", rows.map((r) => r.id));
  const returns = await attachmentsByOwner("cheque_return", rows.map((r) => r.id));
  return <ChequesView rows={rows} photos={photos} returns={returns} today={today} />;
}

async function ChequesOwnerPage() {
  await connection();
  // Keep the heading and action hidden until the owner check, then keep them visible while records load.
  await requirePage("owner");
  const today = todayInAppTz();

  return (
    <>
      <PageHeader title="Cheques" description="Cheques you have received, and when each can be deposited." actions={<AddChequeSheet today={today} />} />
      <Suspense fallback={<div role="status" aria-label="Loading cheques" className="flex flex-col gap-4"><Skeleton className="h-32 rounded-3xl" /><div className="grid gap-3 xl:grid-cols-2"><Skeleton className="h-48 rounded-2xl" /><Skeleton className="h-48 rounded-2xl" /></div></div>}>
        <ChequesContent today={today} />
      </Suspense>
    </>
  );
}

export default function ChequesPage() {
  if (!isModuleEnabled("cheques")) notFound();
  return (
    <Suspense fallback={<div role="status" aria-label="Loading page"><Skeleton className="h-16 w-48" /></div>}>
      <ChequesOwnerPage />
    </Suspense>
  );
}
