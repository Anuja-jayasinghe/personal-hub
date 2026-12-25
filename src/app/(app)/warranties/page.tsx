import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { BOARD_BUTTON } from "@/components/vehicles/board-button";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
  const add = canEdit ? (
    <Link href="/warranties/new" className={buttonVariants({ className: BOARD_BUTTON })}>
      + Add
    </Link>
  ) : null;

  return (
    <>
      <PageHeader title="Warranties" actions={add} />
      {items.length > 0 ? (
        <WarrantyWall
          today={today}
          items={items.map((i) => ({ id: i.id, name: i.name, kind: i.kind, purchasedOn: i.purchasedOn, endsOn: leadCover(i.covers, today)?.endsOn ?? null, isPrivate: access.owner && i.visibility === "private" }))}
        />
      ) : (
        <p className="rounded-[1.25rem] border border-dashed p-7 text-sm text-muted-foreground">
          {canEdit ? "Nothing here yet. Add something you bought with a warranty, then photograph its receipt before it fades." : "Nothing has been shared with you yet."}
        </p>
      )}
    </>
  );
}

export default function WarrantiesPage() {
  if (!isModuleEnabled("warranties")) notFound();
  return (
    <Suspense
      fallback={
        <div role="status" aria-label="Loading warranties" className="flex flex-col gap-4">
          <Skeleton className="h-11 w-48" />
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3.5">
            <Skeleton className="h-[11.25rem] rounded-[1.25rem] md:h-[17rem]" />
            <Skeleton className="h-[11.25rem] rounded-[1.25rem] md:h-[17rem]" />
          </div>
        </div>
      }
    >
      <WarrantiesContent />
    </Suspense>
  );
}
