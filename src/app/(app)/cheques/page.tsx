import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ChequeWall } from "@/components/cheques/cheque-wall";
import { PageHeader } from "@/components/shell/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { isModuleEnabled } from "@/config/app.config";
import { listCheques } from "@/features/cheques/queries";
import { requirePage } from "@/lib/auth";
import { todayInAppTz } from "@/lib/format";

export const metadata: Metadata = { title: "Cheques" };

async function Wall() {
  await connection();
  await requirePage("owner");
  const rows = await listCheques();
  return (
    <ChequeWall
      today={todayInAppTz()}
      cheques={rows.map(({ id, kind, fromParty, bank, amount, chequeDate, note, status, depositedOn, completedOn, statusHistory }) => ({ id, kind, fromParty, bank, amount, chequeDate, note, status, depositedOn, completedOn, statusHistory }))}
    />
  );
}

export default function ChequesPage() {
  if (!isModuleEnabled("cheques")) notFound();
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Cheques"
        actions={
          <Link href="/cheques/new" className={buttonVariants({ className: "min-h-11 rounded-[0.875rem]" })}>
            <Plus aria-hidden className="size-4" /> Add
          </Link>
        }
      />
      <Suspense fallback={<Skeleton className="h-64 w-full rounded-[1.375rem]" aria-label="Loading cheques" />}>
        <Wall />
      </Suspense>
    </div>
  );
}
