import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { WarrantyList } from "@/components/warranties/warranty-list";
import { AddWarrantySheet } from "@/components/warranties/warranty-sheets";
import { isModuleEnabled } from "@/config/app.config";
import { allows } from "@/features/people/access";
import { listWarranties } from "@/features/warranties/queries";
import { requirePage } from "@/lib/auth";
import { todayInAppTz } from "@/lib/format";

export const metadata: Metadata = { title: "Warranties" };

async function WarrantiesContent() {
  await connection();
  const access = await requirePage({ area: "warranties", level: "see" });
  const items = await listWarranties(access);
  const canEdit = allows(access, "warranties", "edit");

  return (
    <>
      <PageHeader title="Warranties" description="What is covered, until when, and where the proof is." actions={canEdit ? <AddWarrantySheet chooseVisibility={access.owner} /> : null} />
      {items.length > 0 ? (
        <WarrantyList items={items} today={todayInAppTz()} markPrivate={access.owner} />
      ) : (
        <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
          {canEdit ? "Nothing here yet. Add something you bought with a warranty, then photograph its receipt before it fades." : "Nothing has been shared with you yet."}
        </p>
      )}
    </>
  );
}

export default function WarrantiesPage() {
  if (!isModuleEnabled("warranties")) notFound();
  return (
    <Suspense fallback={<div role="status" aria-label="Loading warranties" className="flex flex-col gap-4"><Skeleton className="h-16 w-48" /><Skeleton className="h-40 rounded-2xl" /></div>}>
      <WarrantiesContent />
    </Suspense>
  );
}
