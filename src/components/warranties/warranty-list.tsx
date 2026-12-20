import Link from "next/link";
import { CoverChip } from "@/components/warranties/cover-chip";
import { Badge } from "@/components/ui/badge";
import { leadCover } from "@/features/warranties/logic";
import type { WarrantyRow } from "@/features/warranties/queries";

/** Items still in use first, then the ones replaced, sold or thrown away (kept as history). */
export function WarrantyList({ items, today, markPrivate }: { items: readonly WarrantyRow[]; today: string; markPrivate: boolean }) {
  const current = items.filter((i) => i.status === "active");
  const past = items.filter((i) => i.status !== "active");
  return (
    <div className="flex flex-col gap-6">
      {current.length > 0 ? <Cards items={current} today={today} markPrivate={markPrivate} /> : null}
      {past.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">No longer in use</h2>
          <Cards items={past} today={today} markPrivate={markPrivate} />
        </section>
      ) : null}
    </div>
  );
}

function Cards({ items, today, markPrivate }: { items: readonly WarrantyRow[]; today: string; markPrivate: boolean }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
      {items.map((item) => (
        <li key={item.id}>
          <Link href={`/warranties/${item.id}`} className="flex h-full flex-col gap-2 rounded-xl border bg-card p-4 outline-none hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring">
            <span className="flex items-start justify-between gap-2">
              <span className="min-w-0 text-[15px] leading-snug font-semibold break-words">{item.name}</span>
              {markPrivate && item.visibility === "private" ? <Badge variant="outline">Private</Badge> : null}
            </span>
            <span className="text-xs text-muted-foreground">{[item.brand, item.model, item.room].filter(Boolean).join(" · ") || "No details yet"}</span>
            <CoverChip endsOn={leadCover(item.covers, today)?.endsOn ?? null} today={today} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
