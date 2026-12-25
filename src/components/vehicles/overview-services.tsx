"use client";

import { UnlessDeleted } from "@/components/shared/undo-toast";
import Link from "next/link";
import { useState } from "react";
import { SERVICES_ANCHOR } from "@/features/vehicles/tabs";

/**
 * The Overview's Services card (V.2, C149; V.3, C150): the latest few services, each opening its detail sheet,
 * and "Show all N" that opens the whole history right here, newest first (it was the Services tab's list before the
 * tab went). A client component only for that button; the rows arrive as plain values with their links worked out on
 * the server. It carries the `#services` anchor that old `?tab=services` links scroll to.
 */

export type ServiceRow = {
  id: string;
  title: string;
  /** Date and odometer, already worded. */
  detail: string;
  /** Shown after `detail` where there is room. */
  garage: string | null;
  /** The cost, already formatted, or null. */
  cost: string | null;
  href: string;
};

const label = "text-base font-semibold";

export function OverviewServices({ rows, firstShown }: { rows: readonly ServiceRow[]; firstShown: number }) {
  const [all, setAll] = useState(false);
  const visible = all ? rows : rows.slice(0, firstShown);
  const more = rows.length > firstShown;

  return (
    <section id={SERVICES_ANCHOR} aria-label="Services" className="flex scroll-mt-4 flex-col rounded-[1.25rem] border bg-card px-5 pt-5 pb-2 md:px-6">
      <div className="flex items-center justify-between pb-2.5">
        <h2 className={label}>Services</h2>
        {more ? (
          <button
            type="button"
            onClick={() => setAll((v) => !v)}
            aria-expanded={all}
            className="-my-3 min-h-11 rounded-md px-1 text-xs text-muted-foreground outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            {all ? "Show fewer" : `All services (${rows.length}) ›`}
          </button>
        ) : null}
      </div>
      <ul className="flex flex-col">
        {visible.map((s) => (
          <UnlessDeleted key={s.id} id={s.id}>
            <li className="border-t">
              <Link
                href={s.href}
                scroll={false}
                className="flex min-h-11 items-start gap-2.5 rounded-md py-3 outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm font-semibold">{s.title}</span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {s.detail}
                    {s.garage ? <span className="max-md:hidden"> · {s.garage}</span> : null}
                  </span>
                </span>
                {s.cost ? <span className="shrink-0 font-mono text-[0.8125rem] text-muted-foreground">{s.cost}</span> : null}
              </Link>
            </li>
          </UnlessDeleted>
        ))}
      </ul>
    </section>
  );
}
