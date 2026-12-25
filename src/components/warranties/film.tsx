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

// One engine, and so one WebGL context, serves every film on the page. It lasts while a film is wanted or drawn.
let users = 0;
let engine: ReturnType<typeof filmEngine> | null = null;
const canvases = new Set<HTMLCanvasElement>();

function attach(el: HTMLCanvasElement) {
  engine ??= filmEngine();
  engine.add(el);
  canvases.add(el);
  return () => {
    engine?.drop(el);
    canvases.delete(el);
  };
}

function useFilm(wanted: boolean) {
  useEffect(() => {
    if (!wanted) return;
    users++;
    return () => {
      if (--users === 0 && canvases.size === 0) {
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
    <span data-art className={cn("relative block", className)}>
      <svg viewBox="0 0 200 150" width="100%" height="100%" aria-hidden className={cn("block overflow-visible", ended && "opacity-45 grayscale")} dangerouslySetInnerHTML={{ __html: art.ground + art.draw }} />
      {film ? <canvas key={kind} ref={attach} data-k={kind} data-goal={share} data-soon={soon ? 1 : 0} data-from={from} data-delay={delay} aria-hidden className="pointer-events-none absolute inset-0 size-full" /> : null}
    </span>
  );
}
