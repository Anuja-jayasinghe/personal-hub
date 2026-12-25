import Link from "next/link";
import { DaysRing } from "@/components/shared/days-ring";
import { UnlessDeleted } from "@/components/shared/undo-toast";
import { itemHref, kmGlanceWords, type GlanceCard } from "@/features/vehicles/overview";

/**
 * The due dates of the Overview (C149, C272), soonest first: the oil change and each current renewal as a
 * days ring with its date, grey and white, red only when late (C323). The oil card also says the km driven
 * since that service (nothing reminds by km, C24). A card opens its detail sheet. Two across on a phone.
 */
export function GlanceCards({ cards, basePath }: { cards: readonly GlanceCard[]; basePath: string }) {
  if (cards.length === 0) return null;
  return (
    <section aria-label="At a glance" className={`grid grid-cols-2 gap-3 md:gap-4 ${cards.length === 4 ? "xl:grid-cols-4" : "md:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))]"}`}>
      {cards.map((c) => {
        // A date inside 30 days gets the brighter edge; a late one the red one.
        const edge = c.days !== null && c.days < 0 ? "border-status-overdue/60" : c.days !== null && c.days <= 30 ? "border-foreground/30" : "border-border";
        const cls = `flex flex-col items-center gap-3 rounded-[1.25rem] border bg-card px-4 py-5 text-center text-card-foreground md:flex-row md:gap-4 md:px-5 md:py-4 md:text-left xl:py-3 ${edge}`;
        const body = (
          <>
            {c.days !== null ? <DaysRing days={c.days} ofDays={c.span} size={72} bare label={c.label} className="md:size-[4.5rem] xl:size-14" /> : null}
            <span className="flex min-w-0 flex-col gap-1">
              <span className="text-base leading-tight font-semibold">{c.title}</span>
              {c.dateLine ? <span className="font-mono text-xs text-muted-foreground">{c.dateLine}</span> : null}
              {c.days === null && c.sub ? <span className="font-mono text-xs text-muted-foreground">{c.sub}</span> : null}
              {c.km ? <span className="font-mono text-xs text-muted-foreground">{kmGlanceWords(c.km)}</span> : null}
            </span>
          </>
        );
        return c.item ? (
          // Gone at once when its record is waiting to be deleted (C350).
          <UnlessDeleted key={c.key} id={c.item.id}>
            <Link href={itemHref(basePath, c.item)} scroll={false} aria-label={c.label} className={`${cls} outline-none hover:border-foreground/45 focus-visible:ring-2 focus-visible:ring-ring`}>
              {body}
            </Link>
          </UnlessDeleted>
        ) : (
          <div key={c.key} className={`${cls} border-dashed`}>
            {body}
          </div>
        );
      })}
    </section>
  );
}
