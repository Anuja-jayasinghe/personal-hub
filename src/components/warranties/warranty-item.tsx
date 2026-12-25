"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { HoldButton } from "@/components/shared/hold-button";
import { HOLD_SECONDS } from "@/components/shared/hold";
import { useDeleteSoon } from "@/components/shared/undo-toast";
import { PaperViewer } from "@/components/vehicles/paper-viewer";
import { FilmArt, FilmDefs } from "@/components/warranties/film";
import { GrowFromTile } from "@/components/shared/grow-from-tile";
import { Answer } from "@/components/warranties/warranty-answer";
import type { Paper, PaperFile } from "@/features/vehicles/papers";
import { deleteWarranty } from "@/features/warranties/actions";
import { kindOf, lengthWords, warrantyState } from "@/features/warranties/logic";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export type ItemView = {
  id: string;
  name: string;
  kind: string | null;
  seller: string | null;
  serialNumber: string | null;
  purchasedOn: string | null;
  endsOn: string | null;
  months: number | null;
};

/** The little till slip beside "Receipt" (board Wr-app). */
function ReceiptArt() {
  return (
    <svg viewBox="0 0 60 80" aria-hidden className="h-12 w-9 shrink-0 -rotate-[5deg]">
      <path d="M6 3h48v72l-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4 3Z" fill="#F4F4F1" />
      <path d="M13 14h34M13 24h24M13 32h30M13 40h20M13 52h34M13 60h14M37 60h10" stroke="#9A9DA4" strokeWidth="2.4" />
    </svg>
  );
}

/**
 * One item's page (C281, C282): is it under warranty, the shop, serial number, when it was bought, the receipt,
 * and hold to delete, where the film is ripped off (C286, C287).
 */
export function WarrantyItemView({
  item,
  today,
  files,
  who,
  isPrivate,
  canEdit,
  sample,
  fresh,
}: {
  item: ItemView;
  today: string;
  files: PaperFile[];
  who: string | null;
  /** Only owners see it, and this is an owner. */
  isPrivate: boolean;
  canEdit: boolean;
  sample: boolean;
  /** Just added: its film is laid on. */
  fresh: boolean;
}) {
  const router = useRouter();
  const deleteSoon = useDeleteSoon();
  const [ripped, setRipped] = useState(false);
  const { state, share } = warrantyState(item.purchasedOn, item.endsOn, today);
  const soon = state === "soon";

  const remove = () => {
    setRipped(true);
    const fd = new FormData();
    fd.set("id", item.id);
    // The film comes off first; then back to the wall, where the message offers Undo.
    setTimeout(() => {
      deleteSoon(item.id, `${item.name} deleted.`, () => deleteWarranty(fd));
      router.push("/warranties");
    }, 700);
  };

  const bought = item.purchasedOn ? [formatDate(item.purchasedOn), item.months ? lengthWords(item.months) : null].filter(Boolean).join(" · ") : null;
  const facts = [
    ["Shop", item.seller],
    ["Serial number", item.serialNumber],
    ["Bought", bought],
  ].filter((f): f is [string, string] => Boolean(f[1]));
  const receipt: Paper | null = files.length
    ? { key: `w:${item.id}`, kind: "other", renewalId: null, serviceId: null, renewed: false, name: "Receipt", start: null, until: null, dated: item.purchasedOn, amount: null, files, addedAt: files[0].createdAt }
    : null;

  return (
    <div className="grid items-start gap-3.5 lg:gap-5 lg:grid-cols-[minmax(0,min(58%,41.25rem))_minmax(0,1fr)]">
      <FilmDefs />
      <GrowFromTile className={cn("h-[14.5rem] rounded-3xl border bg-card p-2.5 md:h-[26.25rem] md:p-5 lg:h-[31.25rem]", soon && "border-status-soon/55 bg-[#120c06]")}>
        <FilmArt kind={kindOf(item.kind)} share={ripped ? 0 : share} soon={soon} ended={state === "ended"} film={state === "live" || soon} from={fresh ? 0 : undefined} className="size-full" />
      </GrowFromTile>
      <div className="flex min-w-0 flex-col gap-3.5 lg:gap-4">
        <h1 className="flex items-center gap-2.5 text-2xl leading-[1.15] font-semibold lg:text-[2.125rem]">
          <span className="min-w-0 break-words">{item.name}</span>
          {isPrivate ? <Lock role="img" aria-label="Private" className="size-3.5 shrink-0 text-muted-foreground" /> : null}
        </h1>
        <Answer endsOn={item.endsOn} today={today} />
        {facts.length > 0 ? (
          <dl className="divide-y rounded-[1.125rem] border bg-card px-4 py-1">
            {facts.map(([term, value]) => (
              <div key={term} className="flex justify-between gap-3.5 py-[0.6875rem] text-[0.8125rem]">
                <dt className="text-muted-foreground">{term}</dt>
                <dd className="min-w-0 text-right font-mono font-medium break-words">{value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {receipt ? (
          <PaperViewer
            paper={receipt}
            isCurrent={false}
            today={today}
            sample={sample}
            canEdit={canEdit}
            renew={null}
            ariaLabel={`Open the receipt for ${item.name}`}
            className="flex min-h-16 w-full items-center gap-3.5 rounded-[1.125rem] border bg-card px-4 py-2.5 text-left outline-none hover:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ReceiptArt />
            <span className="flex flex-col">
              <span className="text-sm font-semibold">Receipt</span>
              <span className="text-xs text-muted-foreground">{files.length > 1 ? `${files.length} files · tap to see them` : "Tap to see it"}</span>
            </span>
          </PaperViewer>
        ) : canEdit ? (
          <Link href={`/warranties/${item.id}?edit=1`} className="flex min-h-16 w-full items-center justify-center rounded-[1.125rem] border border-dashed border-input px-4 text-sm font-semibold outline-none hover:border-foreground/45 focus-visible:ring-2 focus-visible:ring-ring">
            + Receipt or card photo
          </Link>
        ) : null}
        {who ? <p className="text-xs text-muted-foreground">{who}</p> : null}
        {canEdit ? <HoldButton label="Hold to delete" seconds={HOLD_SECONDS.undoable} onDone={remove} className="border-status-overdue/45" /> : null}
      </div>
    </div>
  );
}
