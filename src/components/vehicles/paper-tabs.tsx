"use client";

import { useRef, useState, type ReactNode } from "react";

/**
 * The paper tiles and the chosen kind's papers (C269, C270). Every panel is already on the page, so a
 * press changes it at once; the address keeps `?kind=` for reloading and sharing.
 */
export function PaperTabs({ items, initial, href, add }: { items: readonly { kind: string; tile: ReactNode; panel: ReactNode }[]; initial: string | undefined; href: string; /** Adding a paper, as the last tile on a phone. */ add?: ReactNode }) {
  const [kind, setKind] = useState(initial);
  const panel = useRef<HTMLDivElement>(null);
  const choose = (next: string) => {
    setKind(next);
    window.history.replaceState(null, "", `${href}&kind=${next}`);
    // On a phone the papers sit under the tiles: bring them into view.
    requestAnimationFrame(() => panel.current?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  };
  return (
    <>
      <ul role="list" aria-label="Papers by kind" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:gap-3.5 lg:grid-cols-5">
        {items.map((item, i) => (
          <li key={item.kind} className="flex min-w-0">
            <button
              type="button"
              onClick={() => choose(item.kind)}
              aria-current={item.kind === kind ? "true" : undefined}
              style={{ animationDelay: `${i * 70}ms` }}
              className="paper-tile flex w-full min-w-0 flex-col items-center gap-2 rounded-[1.25rem] border bg-card px-2 py-4 text-center outline-none aria-[current]:border-foreground/40 focus-visible:ring-2 focus-visible:ring-ring"
            >
              {item.tile}
            </button>
          </li>
        ))}
        {add ? <li className="flex min-w-0 sm:hidden">{add}</li> : null}
      </ul>
      {items.map((item) => (
        <div key={item.kind} ref={item.kind === kind ? panel : undefined} hidden={item.kind !== kind} className="scroll-mb-24">
          {item.panel}
        </div>
      ))}
    </>
  );
}
