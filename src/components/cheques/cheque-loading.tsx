"use client";

import { usePathname } from "next/navigation";
import { BIG, GRID, ITEM, NAME, PART, PART_TITLE, SIDE, STAGE, SUMMARY, SUMMARY_LABEL, SWITCH, TILE, WALL } from "@/components/cheques/cheque-shape";
import { ChequeCaption } from "@/components/cheques/caption";
import { tappedCheque } from "@/components/cheques/landed";
import { ChequeLeaf } from "@/components/cheques/leaf";
import { Shapes } from "@/components/shared/arrival";
import { LARGE_SCREEN_ZOOM } from "@/components/shared/large-screen";
import { useLastShown } from "@/components/shared/last-shown";
import { GrowFromTile } from "@/components/shared/grow-from-tile";
import { Slot } from "@/components/shared/slot";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const paper = "aspect-[440/190] w-full rounded-[0.5rem]";

/** The Cheques list while it is read: the same frames, headings and places as the page, with as many cheques waiting as last time. */
export function WallLoading() {
  const last = useLastShown("cheques");
  return (
    <Shapes label="Loading cheques" told={false} className={cn(WALL, LARGE_SCREEN_ZOOM)}>
      <div className={SUMMARY}>
        <span className={SUMMARY_LABEL}>
          Awaiting deposit
          <Slot w={4.5} end />
        </span>
        <span className={BIG}><Slot w={14} /></span>
        <span className="text-[0.8125rem]"><Slot w={16} /></span>
      </div>
      <div className={SWITCH}>
        <span className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-foreground text-[0.8125rem] font-semibold text-background">Deposit cheques</span>
        <span className="flex min-h-11 flex-1 items-center justify-center text-[0.8125rem] font-semibold text-muted-foreground">Blank security</span>
      </div>
      {last === 0 ? null : (
        <div className={PART}>
          <p className={PART_TITLE}>Waiting</p>
          <ul className={GRID}>
            {Array.from({ length: last ?? 3 }, (_, i) => (
              <li key={i} className={cn(last === null && i === 2 && "max-[107.99rem]:hidden")}>
                <div className={TILE}>
                  <Skeleton className={paper} />
                  <span className="mx-1 block font-mono text-[0.65625rem]"><Slot w={9} /></span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Shapes>
  );
}

/** One cheque while its page is read. The leaf that was tapped is drawn at once and grows into its place. */
export function ItemLoading() {
  const cheque = tappedCheque(usePathname().split("/").at(-1) ?? "");
  return (
    <Shapes label="Loading cheque" told={cheque !== null} className={cn(ITEM, LARGE_SCREEN_ZOOM)}>
      <GrowFromTile className={STAGE}>{cheque ? <ChequeLeaf cheque={cheque.cheque} look={cheque.look} seed={cheque.cheque.id.charCodeAt(0)} /> : <Skeleton className={paper} />}</GrowFromTile>
      <div className={SIDE}>
        <div>
          <p className={NAME}>{cheque ? cheque.cheque.fromParty || "Cheque" : <Slot w={12} />}</p>
          {cheque ? <ChequeCaption text={cheque.look.text} tone={cheque.look.tone} className="mt-2 text-[0.71875rem]" /> : <p className="mt-2 font-mono text-[0.71875rem]"><Slot w={14} /></p>}
        </div>
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-11 w-full rounded-[0.875rem]" />
        <div className="h-36 rounded-[1.125rem] border bg-card" />
      </div>
    </Shapes>
  );
}
