"use client";

import Link from "next/link";
import { useState } from "react";
import { GlidePill, useGlide } from "@/components/shared/glide";
import { Slot } from "@/components/shared/slot";

/**
 * Overview / Documents, on the page and its loading screen (C444). Not drawn for a person who may not see Documents.
 * The highlight glides at once, without waiting for the tab's content (C473); `aria-current` stays with the tab
 * that is really open.
 */
export function VehicleTabs({ tabs }: { tabs: readonly { key: string; label: string; href: string; on: boolean }[] }) {
  const open = tabs.find((t) => t.on)?.key ?? "";
  const [going, setGoing] = useState<{ from: string; key: string } | null>(null);
  if (going && going.from !== open) setGoing(null);
  const lit = going?.from === open ? going.key : open;
  const row = useGlide<HTMLElement>(lit);
  if (tabs.length < 2) return null;
  return (
    <Slot known i={2} w={16} inset="0px" round="0.9375rem" className="block w-full md:w-fit">
      <nav ref={row} aria-label="Vehicle sections" className="isolate grid w-full grid-cols-2 gap-1 rounded-[0.9375rem] border bg-[#0e0e10] p-1 md:min-w-64">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            aria-current={t.on ? "page" : undefined}
            onClick={(e) => { if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) setGoing({ from: open, key: t.key }); }}
            className={`relative flex min-h-11 items-center justify-center rounded-[0.6875rem] px-5 text-sm font-semibold transition-colors ${t.key === lit ? "text-background" : "text-muted-foreground hover:text-foreground"}`}
          >
            <GlidePill id={t.key} on={t.key === lit} />
            {t.label}
          </Link>
        ))}
      </nav>
    </Slot>
  );
}
