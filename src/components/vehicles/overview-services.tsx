"use client";

import { AddServiceSheet } from "@/components/vehicles/vehicle-sheets";
import { UnlessDeleted } from "@/components/shared/undo-toast";
import { Slot } from "@/components/shared/slot";
import { SERVICE_ROW, SERVICES_HEAD, SERVICES_TILE } from "@/components/vehicles/hero-shape";
import Link from "next/link";
import { useState, type ComponentProps } from "react";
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

export function OverviewServices({
  rows,
  firstShown,
  add,
}: {
  rows: readonly ServiceRow[];
  firstShown: number;
  /** What the form needs, for a person who may add a service; the button shows only while there is none (C442). */
  add: ComponentProps<typeof AddServiceSheet> | null;
}) {
  const [all, setAll] = useState(false);
  const visible = all ? rows : rows.slice(0, firstShown);
  const more = rows.length > firstShown;

  if (rows.length === 0) {
    return (
      <section id={SERVICES_ANCHOR} aria-label="Services" className={`${SERVICES_TILE} pb-5`}>
        <h2 className={`${label} xl:flex xl:min-h-9 xl:items-center`}>Services</h2>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 py-6 xl:py-2">
          <p className="text-sm text-muted-foreground">No services yet</p>
          {add ? <AddServiceSheet {...add} /> : null}
        </div>
      </section>
    );
  }

  return (
    <section id={SERVICES_ANCHOR} aria-label="Services" className={`${SERVICES_TILE} pb-2`}>
      <div className={SERVICES_HEAD}>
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
      {/* In its tile on a computer the whole list scrolls instead of making the row taller (C442). */}
      <div className="xl:relative xl:flex-1">
      <ul className={`flex flex-col ${all ? "hub-scroll-fade max-xl:[mask-image:none] xl:absolute xl:inset-0 xl:overflow-y-auto xl:[scrollbar-width:none]" : ""}`}>
        {visible.map((s, i) => (
          <UnlessDeleted key={s.id} id={s.id}>
            <li className="border-t">
              <Link
                href={s.href}
                scroll={false}
                className={SERVICE_ROW}
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm font-semibold"><Slot i={2 * i} w={6}>{s.title}</Slot></span>
                  <span className="font-mono text-xs text-muted-foreground xl:truncate">
                    <Slot i={2 * i + 1} w={11}>
                      {s.detail}
                      {s.garage ? <span className="max-md:hidden"> · {s.garage}</span> : null}
                    </Slot>
                  </span>
                </span>
                {s.cost ? <span className="shrink-0 font-mono text-[0.8125rem] text-muted-foreground"><Slot end i={2 * i} w={3}>{s.cost}</Slot></span> : null}
              </Link>
            </li>
          </UnlessDeleted>
        ))}
      </ul>
      </div>
    </section>
  );
}
