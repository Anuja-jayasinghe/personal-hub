"use client";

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

/**
 * One item's page (C281, C282): is it under warranty, the shop, serial number, when it was bought, the receipt,
 * and hold to delete, where the film is ripped off (C286, C287).
 */
export function WarrantyItemView({
  item,
  today,
  files,
  who,
  canEdit,
  sample,
  fresh,
}: {
  item: ItemView;
  today: string;
  files: PaperFile[];
  who: string | null;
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
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,660px)_minmax(0,1fr)]">
      <FilmDefs />
      <GrowFromTile className={cn("rounded-3xl border bg-card p-5", soon && "border-status-soon/55 bg-status-soon-soft")}>
        <FilmArt kind={kindOf(item.kind)} share={ripped ? 0 : share} soon={soon} ended={state === "ended"} film={state === "live" || soon} from={fresh ? 0 : undefined} className="mx-auto aspect-[4/3] w-full max-w-[560px]" />
      </GrowFromTile>
      <div className="flex min-w-0 flex-col gap-4">
        <h1 className="text-[1.75rem] leading-tight font-semibold break-words md:text-4xl">{item.name}</h1>
        <Answer endsOn={item.endsOn} today={today} />
        {facts.length > 0 ? (
          <dl className="divide-y rounded-[18px] border bg-card px-4">
            {facts.map(([term, value]) => (
              <div key={term} className="flex justify-between gap-3.5 py-3 text-[13px]">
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
            className="flex min-h-16 w-full items-center gap-3.5 rounded-[18px] border bg-card px-4 py-2.5 text-left outline-none hover:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex flex-col">
              <span className="text-sm font-semibold">Receipt</span>
              <span className="text-xs text-muted-foreground">{files.length > 1 ? `${files.length} files · tap to see them` : "Tap to see it"}</span>
            </span>
          </PaperViewer>
        ) : null}
        {who ? <p className="text-xs text-muted-foreground">{who}</p> : null}
        {canEdit ? <HoldButton label="Hold to delete" seconds={HOLD_SECONDS.undoable} onDone={remove} className="border-status-overdue/45" /> : null}
      </div>
    </div>
  );
}
