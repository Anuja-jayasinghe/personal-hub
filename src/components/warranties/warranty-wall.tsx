"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { UnlessDeleted } from "@/components/shared/undo-toast";
import { FilmArt, FilmDefs } from "@/components/warranties/film";
import { rememberTile } from "@/components/shared/grow-from-tile";
import { kindOf, warrantyLine, warrantyState } from "@/features/warranties/logic";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export type Tile = { id: string; name: string; kind: string | null; purchasedOn: string | null; endsOn: string | null; isPrivate: boolean };

/** Every item as a wall (C275): its drawing, its name and until when. An ending one has the orange edge. */
export function WarrantyWall({ items, today }: { items: readonly Tile[]; today: string }) {
  return (
    <>
      <FilmDefs />
      <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3.5">
        {items.map((item, i) => {
          const { state, share } = warrantyState(item.purchasedOn, item.endsOn, today);
          const soon = state === "soon";
          return (
            <UnlessDeleted key={item.id} id={item.id}>
              <li className="flex min-w-0 motion-safe:animate-[hub-deal_0.5s_ease-out_backwards]" style={{ animationDelay: `${i * 60}ms` }}>
                <Link
                  href={`/warranties/${item.id}`}
                  data-tile
                  onClick={(e) => rememberTile(e.currentTarget)}
                  className={cn("flex w-full min-w-0 flex-col gap-2 overflow-hidden rounded-[1.25rem] border bg-card p-2.5 outline-none md:gap-2.5 md:p-3.5 hover:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring", soon && "border-status-soon/55 bg-[#120c06]")}
                >
                  <FilmArt kind={kindOf(item.kind)} share={share} soon={soon} ended={state === "ended"} film={state === "live" || soon} delay={i * 0.09} from={1} className="h-[7.25rem] w-full md:h-[12.25rem]" />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-[0.8125rem] leading-tight font-semibold md:text-[0.9375rem]">
                      <span className="line-clamp-2 break-words">{item.name}</span>
                      {item.isPrivate ? <Lock aria-label="Private" className="size-3.5 shrink-0 text-muted-foreground" /> : null}
                    </span>
                    <span className={cn("mt-[0.1875rem] block truncate font-mono text-[0.625rem] md:text-[0.6875rem]", soon ? "text-status-soon" : "text-muted-foreground")}>{warrantyLine(item.endsOn, today, formatDate)}</span>
                  </span>
                </Link>
              </li>
            </UnlessDeleted>
          );
        })}
      </ul>
    </>
  );
}
