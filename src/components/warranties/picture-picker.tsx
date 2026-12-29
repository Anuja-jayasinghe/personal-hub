"use client";

import { ChevronUp, LayoutGrid } from "lucide-react";
import { useRef, useState } from "react";
import { ART } from "@/components/warranties/item-art";
import { KIND_GROUPS, KIND_LABEL, kindsLike, type Kind } from "@/features/warranties/kinds";
import { cn } from "@/lib/utils";

const TILE = "flex min-w-0 cursor-pointer flex-col items-center justify-end gap-0.5 rounded-[0.875rem] border bg-background px-1 py-1.5 text-center text-[0.6875rem] leading-tight outline-none focus-visible:ring-2 focus-visible:ring-ring";

function Tile({ kind, on, onPick, className }: { kind: Kind; on: boolean; onPick: (kind: Kind) => void; className?: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={() => onPick(kind)} className={cn(TILE, on && "border-foreground", className)}>
      <svg viewBox="0 0 200 150" aria-hidden className="h-10 w-full" dangerouslySetInnerHTML={{ __html: ART[kind].draw }} />
      {KIND_LABEL[kind]}
    </button>
  );
}

/**
 * The item's drawing, which follows its name (C460). A row offers the few most like it, for when the name says nothing or
 * the wrong thing, and "All" lists every one in the place of the fields below. The row stays as it is while it is picked from.
 */
export function PicturePicker({ shown, onPick, listing, onListing }: { shown: Kind; onPick: (kind: Kind) => void; listing: boolean; onListing: (open: boolean) => void }) {
  /** The row picked from, which stays while that pick is the one shown. Otherwise the row starts with what is shown. */
  const [from, setFrom] = useState<{ first: Kind; picked: Kind } | null>(null);
  const root = useRef<HTMLFieldSetElement>(null);
  const row = kindsLike(from?.picked === shown ? from.first : shown, 6);

  const pickFromRow = (k: Kind) => {
    setFrom({ first: row[0], picked: k });
    onPick(k);
  };
  const pickFromList = (k: Kind) => {
    onPick(k);
    onListing(false);
    requestAnimationFrame(() => root.current?.scrollIntoView({ block: "nearest" }));
  };

  return (
    <fieldset ref={root} data-no-gesture className="min-w-0 scroll-mt-60 @3xl:scroll-mt-0">
      <legend className="sr-only">Picture</legend>
      <div className="grid grid-cols-4 gap-1.5 @3xl:grid-cols-7">
        {row.map((k, i) => (
          <Tile key={k} kind={k} on={k === shown} onPick={pickFromRow} className={i > 2 ? "hidden @3xl:flex" : undefined} />
        ))}
        <button type="button" aria-expanded={listing} onClick={() => onListing(!listing)} className={TILE}>
          <span className="grid h-10 place-items-center">{listing ? <ChevronUp aria-hidden className="size-5" /> : <LayoutGrid aria-hidden className="size-5" />}</span>
          {listing ? "Close" : "All"}
          <span className="sr-only"> pictures</span>
        </button>
      </div>
      {listing ? (
        <div className="mt-3 flex flex-col gap-3 @3xl:h-[21.5rem] @3xl:overflow-y-auto @3xl:pr-1">
          {KIND_GROUPS.map((group) => (
            <div key={group.label} role="group" aria-label={group.label}>
              <p className="mb-1.5 text-xs text-muted-foreground">{group.label}</p>
              <div className="grid grid-cols-4 gap-1.5 @3xl:grid-cols-6">
                {group.kinds.map((k) => (
                  <Tile key={k} kind={k} on={k === shown} onPick={pickFromList} />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </fieldset>
  );
}
