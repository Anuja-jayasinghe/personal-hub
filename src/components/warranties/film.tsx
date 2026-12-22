"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { ART, DEFS } from "@/components/warranties/film-art";
import { filmEngine } from "@/components/warranties/film-engine";
import type { Kind } from "@/features/warranties/logic";
import { cn } from "@/lib/utils";

/** The drawings' gradients, once per page. It must stay rendered: a hidden one loses them. */
export function FilmDefs() {
  // A page left behind is only hidden, and a hidden gradient with the same id would win: take ours away with it.
  const ref = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    if (!el.firstChild) el.innerHTML = `<defs>${DEFS}</defs>`;
    return () => {
      el.innerHTML = "";
    };
  }, []);
  return <svg ref={ref} width="0" height="0" aria-hidden className="absolute" dangerouslySetInnerHTML={{ __html: `<defs>${DEFS}</defs>` }} />;
}

// One engine, and so one WebGL context, serves every film on the page.
let users = 0;
let engine: { stop: () => void } | null = null;

function useFilm(wanted: boolean) {
  useEffect(() => {
    if (!wanted) return;
    if (users++ === 0) engine = filmEngine(() => document.body);
    return () => {
      if (--users === 0) {
        engine?.stop();
        engine = null;
      }
    };
  }, [wanted]);
}

/**
 * An item's drawing under its protective film (C279, C286): the film is how much of the warranty is left. It is
 * laid on from `from`, and comes off when `share` goes to 0. An ended one is grey with no film. Without WebGL
 * the drawing shows alone.
 */
export function FilmArt({
  kind,
  share,
  soon = false,
  ended = false,
  from,
  delay = 0,
  film,
  className,
}: {
  kind: Kind;
  share: number;
  soon?: boolean;
  ended?: boolean;
  from?: number;
  delay?: number;
  /** Whether there is film to draw at all. */
  film: boolean;
  className?: string;
}) {
  useFilm(film);
  const art = ART[kind];
  return (
    <span className={cn("relative block", className)}>
      <svg viewBox="0 0 200 150" width="100%" height="100%" aria-hidden className={cn("block", ended && "opacity-45 grayscale")} dangerouslySetInnerHTML={{ __html: art.ground + art.draw }} />
      {film ? <canvas key={kind} data-k={kind} data-goal={share} data-soon={soon ? 1 : 0} data-from={from} data-delay={delay} aria-hidden className="pointer-events-none absolute inset-0 size-full" /> : null}
    </span>
  );
}

// A tile grows into its page (C286): the tile says where it was, the page's stage starts from there.
let tapped: DOMRect | null = null;
export const rememberTile = (el: Element) => {
  tapped = el.getBoundingClientRect();
};

export function GrowFromTile({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const from = tapped;
    tapped = null;
    const el = ref.current;
    if (!from || !el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = el.getBoundingClientRect();
    const start = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
    el.animate([{ transformOrigin: "0 0", transform: start }, { transformOrigin: "0 0", transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
