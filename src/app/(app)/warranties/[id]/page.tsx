import { Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageTopBar } from "@/components/shell/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Fresh } from "@/components/warranties/fresh";
import { WarrantyForm } from "@/components/warranties/warranty-form";
import { WarrantyItemView } from "@/components/warranties/warranty-item";
import { isModuleEnabled } from "@/config/app.config";
import { allows } from "@/features/people/access";
import { attachmentsByOwner } from "@/features/shared/queries";
import { kindOf, leadCover } from "@/features/warranties/logic";
import { getWarranty } from "@/features/warranties/queries";
import { isDemo, requirePage } from "@/lib/auth";
import { todayInAppTz } from "@/lib/format";

// The title never carries the item's name: it would be read before the access check.
export const metadata: Metadata = { title: "Warranty" };

type Search = { edit?: string; new?: string };

async function WarrantyContent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  await connection();
  const access = await requirePage({ area: "warranties", level: "see" });
  const { id } = await params;
  const query = await searchParams;
  const item = await getWarranty(id, access);
  if (!item) notFound();
  const files = (await attachmentsByOwner("warranty", [item.id])).get(item.id) ?? [];
  const canEdit = allows(access, "warranties", "edit");
  const today = todayInAppTz();
  const cover = leadCover(item.covers, today) ?? item.covers[0] ?? null;
  const endsOn = cover?.endsOn ?? null;
  // Shown as a length only when it was counted from the day it was bought.
  const months = cover?.months && cover.startsOn === item.purchasedOn ? cover.months : null;

  if (canEdit && query.edit) {
    return (
      <Fresh key={`edit-${item.id}`}>
        <WarrantyForm
          today={today}
          files={files.map((f) => ({ id: f.id, fileName: f.fileName }))}
          chooseVisibility={access.owner}
          initial={{
            id: item.id,
            name: item.name,
            kind: kindOf(item.kind),
            mode: endsOn && !months ? "end" : "length",
            purchasedOn: item.purchasedOn ?? "",
            months: months ? String(months) : "",
            endsOn: endsOn ?? "",
            seller: item.seller ?? "",
            serialNumber: item.serialNumber ?? "",
            visibility: item.visibility,
          }}
        />
      </Fresh>
    );
  }

  return (
    <>
      <PageTopBar
        parent={{ href: "/warranties", label: "Warranties" }}
        actions={
          canEdit ? (
            <Link href={`/warranties/${item.id}?edit=1`} className={buttonVariants({ variant: "outline", className: "min-h-11 rounded-[14px]" })}>
              <Pencil aria-hidden className="size-4" /> Edit
            </Link>
          ) : undefined
        }
      />
      <Fresh key={item.id}>
        <WarrantyItemView
          item={{ id: item.id, name: item.name, kind: item.kind, seller: item.seller, serialNumber: item.serialNumber, purchasedOn: item.purchasedOn, endsOn, months }}
          today={today}
          files={files}
          who={access.owner ? (item.visibility === "private" ? "Only owners see this." : "Shared with people who have Warranties access.") : null}
          canEdit={canEdit}
          sample={await isDemo()}
          fresh={query.new === "1"}
        />
      </Fresh>
    </>
  );
}

export default function WarrantyPage(props: PageProps<"/warranties/[id]">) {
  if (!isModuleEnabled("warranties")) notFound();
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full rounded-3xl" aria-label="Loading warranty" />}>
      <WarrantyContent params={props.params as Promise<{ id: string }>} searchParams={props.searchParams as Promise<Search>} />
    </Suspense>
  );
}
