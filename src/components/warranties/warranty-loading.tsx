"use client";

import { Lock } from "lucide-react";
import { usePathname } from "next/navigation";
import { Shapes } from "@/components/shared/arrival";
import { GrowFromTile } from "@/components/shared/grow-from-tile";
import { LARGE_SCREEN_ZOOM } from "@/components/shared/large-screen";
import { useLastShown } from "@/components/shared/last-shown";
import { Slot } from "@/components/shared/slot";
import { Skeleton } from "@/components/ui/skeleton";
import { FilmArt, FilmDefs } from "@/components/warranties/film";
import { tappedItem } from "@/components/warranties/tapped";
import { Answer } from "@/components/warranties/warranty-answer";
import { FACT, FACTS, ITEM, NAME, SIDE, stageClass, TILE_ART, TILE_LINE, TILE_NAME, tileClass, WALL } from "@/components/warranties/warranty-shape";
import { pictureOf } from "@/features/warranties/kinds";
import { warrantyState } from "@/features/warranties/logic";
import { cn } from "@/lib/utils";

/** The wall while it is read: as many tiles as last time, in their own frames and places. */
export function WallLoading() {
  const last = useLastShown("warranties");
  if (last === 0) return null;
  return (
    <Shapes label="Loading warranties" told={false} className={LARGE_SCREEN_ZOOM}>
      <ul className={WALL}>
        {Array.from({ length: last ?? 3 }, (_, i) => (
          <li key={i} className={cn(tileClass(false), last === null && i === 2 && "hidden md:flex")}>
            <Skeleton className={cn(TILE_ART, "rounded-xl")} />
            <span className="min-w-0">
              <span className={TILE_NAME}><Slot w={7} /></span>
              <span className={TILE_LINE}><Slot w={6} /></span>
            </span>
          </li>
        ))}
      </ul>
    </Shapes>
  );
}

/** One item while its page is read. What its tile knew is there at once, and the drawing grows into its place. */
export function ItemLoading() {
  const { item, today } = tappedItem(usePathname().split("/").at(-1) ?? "") ?? { item: null, today: "" };
  const { state, share } = warrantyState(item?.purchasedOn ?? null, item?.endsOn ?? null, today);
  const soon = state === "soon";
  return (
    <Shapes label="Loading warranty" told={item !== null} className={cn(ITEM, LARGE_SCREEN_ZOOM)}>
      <FilmDefs />
      <GrowFromTile className={stageClass(soon)}>
        {item ? <FilmArt kind={pictureOf(item.kind, item.name)} share={share} soon={soon} ended={state === "ended"} film={state === "live" || soon} className="size-full" /> : <Skeleton className="size-full rounded-2xl" />}
      </GrowFromTile>
      <div className={SIDE}>
        <p className={NAME}>
          <span className="min-w-0 break-words">{item ? item.name : <Slot w={12} />}</span>
          {item?.isPrivate ? <Lock aria-hidden className="size-3.5 shrink-0 text-muted-foreground" /> : null}
        </p>
        {item ? (
          <Answer endsOn={item.endsOn} today={today} />
        ) : (
          <div className="pl-6">
            <span className="block text-[1.375rem] leading-tight font-semibold md:text-[1.75rem]"><Slot w={11} /></span>
            <span className="mt-1 block font-mono text-[0.8125rem]"><Slot w={13} /></span>
          </div>
        )}
        <div className={FACTS}>
          {[7, 8, 9].map((w) => (
            <p key={w} className={FACT}>
              <Slot w={5} />
              <span className="font-mono font-medium"><Slot w={w} end /></span>
            </p>
          ))}
        </div>
      </div>
    </Shapes>
  );
}
