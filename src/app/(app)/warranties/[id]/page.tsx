import { Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AttachmentsPanel } from "@/components/shared/attachments-panel";
import { SubmitButton } from "@/components/shared/submit-button";
import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { OUTCOME_LABEL } from "@/components/warranties/claim-form";
import { CoverChip } from "@/components/warranties/cover-chip";
import { ClaimSheet, CoverSheet, EditWarrantySheet } from "@/components/warranties/warranty-sheets";
import { isModuleEnabled } from "@/config/app.config";
import { allows } from "@/features/people/access";
import { attachmentsByOwner } from "@/features/shared/queries";
import { deleteClaim, deleteCover, deleteWarranty } from "@/features/warranties/actions";
import { getWarranty } from "@/features/warranties/queries";
import { requirePage } from "@/lib/auth";
import { formatDate, formatMoney, todayInAppTz } from "@/lib/format";

// The title never carries the item's name: it would be read before the access check.
export const metadata: Metadata = { title: "Warranty" };

async function WarrantyContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const access = await requirePage({ area: "warranties", level: "see" });
  const { id } = await params;
  const item = await getWarranty(id, access);
  if (!item) notFound();
  const files = (await attachmentsByOwner("warranty", [item.id])).get(item.id) ?? [];
  const canEdit = allows(access, "warranties", "edit");
  const today = todayInAppTz();

  const facts: [string, string | null][] = [
    ["Brand", item.brand],
    ["Model", item.model],
    ["Serial number", item.serialNumber],
    ["Bought on", item.purchasedOn ? formatDate(item.purchasedOn) : null],
    ["Price", item.price ? formatMoney(Number(item.price)) : null],
    ["Seller", item.seller],
    ["Seller phone", item.sellerPhone],
    ["Room", item.room],
    ["Category", item.category],
    ["Paper kept", item.paperLocation],
  ];
  const known = facts.filter((f): f is [string, string] => Boolean(f[1]));

  return (
    <>
      <PageHeader title={item.name} parent={{ href: "/warranties", label: "Warranties" }} actions={canEdit ? <EditWarrantySheet item={item} chooseVisibility={access.owner} /> : null} />
      {access.owner ? <Badge variant="outline">{item.visibility === "private" ? "Private: only owners see this" : "Shared with people who have Warranties access"}</Badge> : null}

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Cover</h2>
            {canEdit ? <CoverSheet itemId={item.id} /> : null}
          </div>
          {item.covers.length === 0 ? <p className="text-sm text-muted-foreground">No cover recorded.</p> : null}
          <ul className="flex flex-col divide-y divide-raised">
            {item.covers.map((c) => (
              <li key={c.id} className="flex flex-col gap-1.5 py-3">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[15px] font-semibold">{c.label}</span>
                  <CoverChip endsOn={c.endsOn} today={today} />
                </span>
                <span className="text-xs text-muted-foreground">
                  {[c.provider, c.startsOn ? `from ${formatDate(c.startsOn)}` : null, c.months ? `${c.months} months` : null].filter(Boolean).join(" · ")}
                </span>
                {c.conditions ? <span className="text-sm whitespace-pre-line">{c.conditions}</span> : null}
                {canEdit ? (
                  <span className="flex items-center gap-1">
                    <CoverSheet itemId={item.id} cover={c} />
                    <form action={deleteCover}>
                      <input type="hidden" name="id" value={c.id} />
                      <SubmitButton variant="ghost" size="icon-sm" aria-label={`Delete the ${c.label} cover`} confirm={`Delete the "${c.label}" cover?`}>
                        <Trash2 aria-hidden />
                      </SubmitButton>
                    </form>
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
          <h2 className="text-lg font-semibold">Receipt and warranty card</h2>
          <AttachmentsPanel owner={{ ownerType: "warranty", ownerId: item.id }} items={files} canAdd={canEdit} canEdit={canEdit} />
        </section>

        <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
          <h2 className="text-lg font-semibold">Details</h2>
          {known.length === 0 && !item.notes ? <p className="text-sm text-muted-foreground">No details yet.</p> : null}
          <dl className="grid grid-cols-2 gap-3">
            {known.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="text-sm break-words">{value}</dd>
              </div>
            ))}
          </dl>
          {item.notes ? <p className="text-sm whitespace-pre-line">{item.notes}</p> : null}
        </section>

        <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Claims</h2>
            {canEdit ? <ClaimSheet itemId={item.id} today={today} /> : null}
          </div>
          {item.claims.length === 0 ? <p className="text-sm text-muted-foreground">No claims made.</p> : null}
          <ul className="flex flex-col divide-y divide-raised">
            {item.claims.map((c) => (
              <li key={c.id} className="flex flex-col gap-1 py-3">
                <span className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>{formatDate(c.claimedOn)}</span>
                  <Badge variant="secondary">{OUTCOME_LABEL[c.outcome]}</Badge>
                </span>
                <span className="text-sm whitespace-pre-line">{c.problem}</span>
                <span className="text-xs text-muted-foreground">
                  {[c.contact, c.reference ? `Ref ${c.reference}` : null, c.cost ? formatMoney(Number(c.cost)) : null].filter(Boolean).join(" · ")}
                </span>
                {canEdit ? (
                  <span className="flex items-center gap-1">
                    <ClaimSheet itemId={item.id} claim={c} today={today} />
                    <form action={deleteClaim}>
                      <input type="hidden" name="id" value={c.id} />
                      <SubmitButton variant="ghost" size="icon-sm" aria-label="Delete this claim" confirm="Delete this claim?">
                        <Trash2 aria-hidden />
                      </SubmitButton>
                    </form>
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {canEdit ? (
        <form action={deleteWarranty} className="self-start">
          <input type="hidden" name="id" value={item.id} />
          <SubmitButton variant="ghost" confirm={`Delete "${item.name}" with its cover, claims and files? This cannot be undone.`}>
            <Trash2 aria-hidden /> Delete this item
          </SubmitButton>
        </form>
      ) : null}
    </>
  );
}

export default function WarrantyPage(props: PageProps<"/warranties/[id]">) {
  if (!isModuleEnabled("warranties")) notFound();
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" aria-label="Loading warranty" />}>
      <WarrantyContent params={props.params as Promise<{ id: string }>} />
    </Suspense>
  );
}
