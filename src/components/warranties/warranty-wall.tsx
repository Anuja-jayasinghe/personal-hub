"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { useRef, type CSSProperties } from "react";
import { Arrival } from "@/components/shared/arrival";
import { useGlideBack } from "@/components/shared/glide-back";
import { rememberTile } from "@/components/shared/grow-from-tile";
import { Slot } from "@/components/shared/slot";
import { LARGE_SCREEN_ZOOM } from "@/components/shared/large-screen";
import motions from "@/components/shared/rise.module.css";
import { UnlessDeleted } from "@/components/shared/undo-toast";
import { FilmArt, FilmDefs } from "@/components/warranties/film";
import { noteTapped } from "@/components/warranties/tapped";
import { TILE_ART, TILE_LINE, TILE_NAME, tileClass, WALL } from "@/components/warranties/warranty-shape";
import { pictureOf } from "@/features/warranties/kinds";
import { warrantyLine, warrantyState } from "@/features/warranties/logic";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export type Tile = { id: string; name: string; kind: string | null; purchasedOn: string | null; endsOn: string | null; isPrivate: boolean };

function Card({ item, today, i }: { item: Tile; today: string; i: number }) {
  const ref = useRef<HTMLLIElement>(null);
  useGlideBack(item.id, ref, "[data-art]");
  const { state, share } = warrantyState(item.purchasedOn, item.endsOn, today);
  const soon = state === "soon";
  return (
    <UnlessDeleted id={item.id}>
      <li ref={ref} className={cn("flex min-w-0", motions.rise, motions.framed)} style={{ "--i": Math.min(i, 12) } as CSSProperties}>
        <Link
          href={`/warranties/${item.id}`}
          data-tile
          onClick={(e) => {
            rememberTile(e.currentTarget);
            noteTapped({ item, today });
          }}
          className={cn(tileClass(soon), "outline-none transition-[border-color,translate] duration-200 hover:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring motion-safe:hover:-translate-y-0.5")}
        >
          <FilmArt kind={pictureOf(item.kind, item.name)} share={share} soon={soon} ended={state === "ended"} film={state === "live" || soon} delay={0.3 + i * 0.09} from={1} className={cn(TILE_ART, motions.within)} />
          <span className="min-w-0">
            <span className={TILE_NAME}>
              <Slot w={7} i={Math.min(i, 12)} className="line-clamp-2 min-w-0 break-words">{item.name}</Slot>
              {item.isPrivate ? <Lock aria-label="Private" className="size-3.5 shrink-0 text-muted-foreground" /> : null}
            </span>
            <span className={cn(TILE_LINE, soon ? "text-status-soon" : "text-muted-foreground")}>
              <Slot w={6} i={Math.min(i, 12)} className="block w-fit max-w-full truncate">{warrantyLine(item.endsOn, today, formatDate)}</Slot>
            </span>
          </span>
        </Link>
      </li>
    </UnlessDeleted>
  );
}

/** Every item as a wall (C275): its drawing, its name and until when. An ending one has the orange edge. */
export function WarrantyWall({ items, today }: { items: readonly Tile[]; today: string }) {
  return (
    <Arrival className={LARGE_SCREEN_ZOOM}>
      <FilmDefs />
      <ul className={WALL}>
        {items.map((item, i) => (
          <Card key={item.id} item={item} today={today} i={i} />
        ))}
      </ul>
    </Arrival>
  );
}
