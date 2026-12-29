import Link from "next/link";
import { Slot } from "@/components/shared/slot";
import { DaysRing } from "@/components/shared/days-ring";
import { UnlessDeleted } from "@/components/shared/undo-toast";
import { glanceCard, glanceGrid } from "@/components/vehicles/hero-shape";
import { itemHref, kmGlanceWords, type GlanceCard } from "@/features/vehicles/overview";

/**
 * The due dates of the Overview (C149, C272), soonest first: the oil change and each current renewal as a
 * days ring with its date, grey and white, red only when late (C323). The oil card also says the km driven
 * since that service (nothing reminds by km, C24). A card opens its detail sheet. Two across on a phone.
 */
export function GlanceCards({ cards, basePath }: { cards: readonly GlanceCard[]; basePath: string }) {
  if (cards.length === 0) return null;
  return (
    <section aria-label="At a glance" className={glanceGrid(cards.length)}>
      {cards.map((c, i) => {
        // A date inside 30 days gets the brighter edge; a late one the red one.
        const edge = c.days !== null && c.days < 0 ? "border-status-overdue/60" : c.days !== null && c.days <= 30 ? "border-foreground/30" : "border-border";
        const cls = `${glanceCard} ${edge}`;
        const body = (
          <>
            {c.days !== null ? <DaysRing days={c.days} ofDays={c.span} size={72} i={i} bare label={c.label} className="md:size-[4.5rem] xl:size-14" /> : null}
            <span className="flex min-w-0 flex-col gap-1">
              <span className="text-base leading-tight font-semibold"><Slot mid i={i} w={6.5}>{c.title}</Slot></span>
              {c.dateLine ? <span className="font-mono text-xs text-muted-foreground"><Slot mid i={i} w={5.5}>{c.dateLine}</Slot></span> : null}
              {c.days === null && c.sub ? <span className="font-mono text-xs text-muted-foreground"><Slot mid i={i} w={5.5}>{c.sub}</Slot></span> : null}
              {c.km ? <span className="font-mono text-xs text-muted-foreground"><Slot mid i={i} w={7.5}>{kmGlanceWords(c.km)}</Slot></span> : null}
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
