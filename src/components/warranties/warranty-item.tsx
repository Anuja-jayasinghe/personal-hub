"use client";

import { Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type CSSProperties } from "react";
import { Arrival } from "@/components/shared/arrival";
import { useNoteLeaving } from "@/components/shared/glide-back";
import { HoldButton } from "@/components/shared/hold-button";
import { HOLD_SECONDS } from "@/components/shared/hold";
import { LARGE_SCREEN_ZOOM } from "@/components/shared/large-screen";
import motions from "@/components/shared/rise.module.css";
import { Slot } from "@/components/shared/slot";
import { useDeleteSoon } from "@/components/shared/undo-toast";
import { PaperViewer } from "@/components/vehicles/paper-viewer";
import { AddReceipt } from "@/components/warranties/add-receipt";
import { FilmArt, FilmDefs } from "@/components/warranties/film";
import { GrowFromTile } from "@/components/shared/grow-from-tile";
import { Answer } from "@/components/warranties/warranty-answer";
import { FACT, FACTS, ITEM, NAME, PROOF, SIDE, stageClass } from "@/components/warranties/warranty-shape";
import type { Paper, PaperFile } from "@/features/vehicles/papers";
import { deleteWarranty } from "@/features/warranties/actions";
import { pictureOf } from "@/features/warranties/kinds";
import { lengthWords, warrantyState } from "@/features/warranties/logic";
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
function ReceiptArt({ justAdded }: { justAdded: boolean }) {
  return (
    <svg viewBox="0 0 60 80" aria-hidden className={cn("h-12 w-9 shrink-0 -rotate-[5deg]", justAdded && "motion-safe:animate-[hub-slip_0.6s_cubic-bezier(.2,1.4,.4,1)_both]")}>
      <path d="M6 3h48v72l-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4 3Z" fill="#F4F4F1" />
      <path d="M13 14h34M13 24h24M13 32h30M13 40h20M13 52h34M13 60h14M37 60h10" stroke="#9A9DA4" strokeWidth="2.4" />
    </svg>
  );
}

/** This part's turn when the page opens. */
const turn = (i: number) => ({ "--i": i }) as CSSProperties;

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
  /** A receipt was added here: its paper drops in. */
  const [added, setAdded] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  useNoteLeaving(item.id, stage, "[data-art]");
  const { state, share } = warrantyState(item.purchasedOn, item.endsOn, today);
  const soon = state === "soon";

  const remove = () => {
    setRipped(true);
    const fd = new FormData();
    fd.set("id", item.id);
    const go = () => {
      deleteSoon(item.id, `${item.name} deleted.`, () => deleteWarranty(fd));
      router.push("/warranties");
    };
    // The film comes off first, then the thing drops away (C286); the wall then offers Undo.
    if (!stage.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return go();
    stage.current.animate([{ transform: "none", opacity: 1 }, { transform: "none", opacity: 1, offset: 0.45 }, { transform: "translateY(3.75rem) scale(.6) rotate(-6deg)", opacity: 0 }], { duration: 1000, easing: "cubic-bezier(.5,0,.8,.4)", fill: "forwards" }).onfinish = go;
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
    <Arrival className={cn(ITEM, LARGE_SCREEN_ZOOM)}>
      <FilmDefs />
      <div ref={stage}>
        <GrowFromTile className={stageClass(soon)}>
          <FilmArt kind={pictureOf(item.kind, item.name)} share={ripped ? 0 : share} soon={soon} ended={state === "ended"} film={state === "live" || soon} from={fresh ? 0 : undefined} className="size-full" />
        </GrowFromTile>
      </div>
      <div className={SIDE}>
        <h1 className={cn(NAME, motions.rise, motions.known)}>
          <span className="min-w-0 break-words">{item.name}</span>
          {isPrivate ? <Lock role="img" aria-label="Private" className="size-3.5 shrink-0 text-muted-foreground" /> : null}
        </h1>
        <div style={turn(1)} className={cn(motions.rise, motions.known)}>
          <Answer endsOn={item.endsOn} today={today} />
        </div>
        {facts.length > 0 ? (
          <dl style={turn(2)} className={cn(FACTS, motions.rise, motions.framed)}>
            {facts.map(([term, value], i) => (
              <div key={term} className={FACT}>
                <dt className="text-muted-foreground"><Slot w={5} i={i}>{term}</Slot></dt>
                <dd className="min-w-0 text-right font-mono font-medium break-words"><Slot w={7 + i} i={i} end>{value}</Slot></dd>
              </div>
            ))}
          </dl>
        ) : null}
        <div style={turn(3)} className={cn("empty:hidden", motions.rise)}>
          {receipt ? (
            <PaperViewer
              paper={receipt}
              isCurrent={false}
              today={today}
              sample={sample}
              canEdit={canEdit}
              renew={null}
              ariaLabel={`Open the receipt for ${item.name}`}
              className={cn(PROOF, "hover:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring")}
            >
              <ReceiptArt justAdded={added} />
              <span className="flex flex-col">
                <span className="text-sm font-semibold">Receipt</span>
                <span className="text-xs text-muted-foreground">{files.length > 1 ? `${files.length} files · tap to see them` : "Tap to see it"}</span>
              </span>
            </PaperViewer>
          ) : canEdit ? (
            <AddReceipt itemId={item.id} onAdded={() => setAdded(true)} />
          ) : null}
        </div>
        {who ? (
          <p style={turn(4)} className={cn("text-xs text-muted-foreground", motions.rise)}>
            {who}
          </p>
        ) : null}
        {canEdit ? (
          <div style={turn(5)} className={motions.rise}>
            <HoldButton label="Hold to delete" seconds={HOLD_SECONDS.undoable} onDone={remove} className="border-status-overdue/45" />
          </div>
        ) : null}
      </div>
    </Arrival>
  );
}
