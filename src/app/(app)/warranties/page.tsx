import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { FirstAddButton, FirstAddProvider } from "@/components/shared/first-add";
import { EmptyPage } from "@/components/shell/empty-page";
import { PageHeader } from "@/components/shell/page-header";
import { AddWarranty } from "@/components/warranties/warranty-form-sheet";
import { WallLoading } from "@/components/warranties/warranty-loading";
import { WarrantyWall } from "@/components/warranties/warranty-wall";
import { isModuleEnabled } from "@/config/app.config";
import { allows } from "@/features/people/access";
import { leadCover } from "@/features/warranties/logic";
import { listWarranties } from "@/features/warranties/queries";
import { requirePage } from "@/lib/auth";
import { todayInAppTz } from "@/lib/format";

export const metadata: Metadata = { title: "Warranties" };

async function WarrantiesContent() {
  await connection();
  const access = await requirePage({ area: "warranties", level: "see" });
  const items = await listWarranties(access);
  const canEdit = allows(access, "warranties", "edit");
  const today = todayInAppTz();
  const add = canEdit ? <AddWarranty today={today} chooseVisibility={access.owner} /> : <span className="min-h-11" />;

  return (
    <FirstAddProvider empty={items.length === 0}>
      <PageHeader title="Warranties" actions={add} />
      {items.length > 0 ? (
        <WarrantyWall
          today={today}
          items={items.map((i) => ({ id: i.id, name: i.name, kind: i.kind, purchasedOn: i.purchasedOn, endsOn: leadCover(i.covers, today)?.endsOn ?? null, isPrivate: access.owner && i.visibility === "private" }))}
        />
      ) : (
        <EmptyPage
          kind="warranties"
          title="No warranties yet"
          hint="Add something you bought with a warranty, then photograph its receipt before it fades."
          action={canEdit ? <FirstAddButton>Add an item</FirstAddButton> : undefined}
        />
      )}
    </FirstAddProvider>
  );
}

export default function WarrantiesPage() {
  if (!isModuleEnabled("warranties")) notFound();
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Warranties" actions={<span className="min-h-11" />} />
          <WallLoading />
        </>
      }
    >
      <WarrantiesContent />
    </Suspense>
  );
}
