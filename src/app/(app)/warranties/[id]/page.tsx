import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageTopBar } from "@/components/shell/page-header";
import { Fresh } from "@/components/shared/fresh";
import { EditWarranty } from "@/components/warranties/warranty-form-sheet";
import { ItemLoading } from "@/components/warranties/warranty-loading";
import { WarrantyItemView } from "@/components/warranties/warranty-item";
import { isModuleEnabled } from "@/config/app.config";
import { allows } from "@/features/people/access";
import { attachmentsByOwner } from "@/features/shared/queries";
import { isSavedKind } from "@/features/warranties/kinds";
import { leadCover, shownLength } from "@/features/warranties/logic";
import { getWarranty } from "@/features/warranties/queries";
import { isDemo, requirePage } from "@/lib/auth";
import { todayInAppTz } from "@/lib/format";

// The title never carries the item's name: it would be read before the access check.
export const metadata: Metadata = { title: "Warranty" };

type Search = { new?: string };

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
  const months = shownLength(item.purchasedOn, cover);

  return (
    <>
      <PageTopBar
        parent={{ href: "/warranties", label: "Warranties" }}
        actions={
          canEdit ? (
            <EditWarranty
              today={today}
              files={files.map((f) => ({ id: f.id, fileName: f.fileName }))}
              chooseVisibility={access.owner}
              initial={{
                id: item.id,
                name: item.name,
                kind: isSavedKind(item.kind) ? item.kind : "other",
                mode: endsOn && !months ? "end" : "length",
                purchasedOn: item.purchasedOn ?? "",
                months: months ? String(months) : "",
                endsOn: endsOn ?? "",
                seller: item.seller ?? "",
                serialNumber: item.serialNumber ?? "",
                visibility: item.visibility,
              }}
            />
          ) : (
            // Read only: the button's place stays, as on the loading screen, so nothing moves.
            <span className="min-h-11" />
          )
        }
      />
      <Fresh key={item.id}>
        <WarrantyItemView
          item={{ id: item.id, name: item.name, kind: item.kind, seller: item.seller, serialNumber: item.serialNumber, purchasedOn: item.purchasedOn, endsOn, months }}
          today={today}
          files={files}
          who={access.owner ? (item.visibility === "private" ? "Only owners see this." : "Shared with people who have Warranties access.") : null}
          isPrivate={access.owner && item.visibility === "private"}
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
    <Suspense
      fallback={
        <>
          <PageTopBar parent={{ href: "/warranties", label: "Warranties" }} actions={<span className="min-h-11" />} />
          <ItemLoading />
        </>
      }
    >
      <WarrantyContent params={props.params as Promise<{ id: string }>} searchParams={props.searchParams as Promise<Search>} />
    </Suspense>
  );
}
