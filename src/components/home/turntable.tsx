"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { Disc } from "@/components/home/disc";
import { DISC, placeFrom, placesFor, poseAt, stepFor, type Pose } from "@/features/home/disc";

/** One thing on the disc: its words, where it opens, and its drawing (made on the server). */
export type TurnThing = {
  key: string;
  name: string;
  href: string;
  /** The date on the rim in front of it, and its colour. */
  day: string;
  colour: string;
  /** Everything it says, for a screen reader. */
  label: string;
  line: ReactNode;
  sum: string | null;
  art: ReactNode;
  /** The drawing's own size, where its foot is, how wide it stands in hundredths of the disc, and how much light it needs. */
  w: number;
  h: number;
  foot: number;
  wide: number;
  lift: number;
};

/** It comes to rest from this many places away when the page opens. */
const SWING = 1.6;
/** Each thing stands in front for this long before the disc turns to the next, in seconds. */
const STAY = 4.6;
/** The edge mark's speed, in degrees a second. */
const SPIN = 26;
/** Less movement than this, in pixels, is a click and not a drag. */
const STILL = 6;

const round = (n: number, to = 1000) => Math.round(n * to) / to;
const RAD = Math.PI / 180;

/** The styles of a thing, its name and its date. All in hundredths of the disc's width, so nothing is ever measured. */
const thingStyle = (t: TurnThing, p: Pose) => ({
  transform: `translate(${round(50 + p.x - (t.wide / 2) * p.scale)}cqw, ${round(DISC.depth + p.y - ((t.wide * t.foot) / t.w) * p.scale)}cqw) scale(${round(p.scale, 10000)})`,
  zIndex: String(p.order),
  opacity: String(round(p.seen)),
  visibility: p.seen === 0 ? "hidden" : "visible",
});
/** A name stands under the middle of its thing, and moves inwards as far as it must to stay clear of the date on the rim. */
const nameStyle = (t: TurnThing, p: Pose) => {
  const room = `${round(Math.abs(p.rimX - p.x))}cqw - 2.3em`;
  return {
    transform: `translate(${round(50 + p.x)}cqw, ${round(DISC.depth + p.y + ((t.wide * (t.h - t.foot)) / t.w) * p.scale)}cqw) translate(${p.x < 0 ? `max(-50%, -1 * (${room}))` : `min(-50%, ${room} - 100%)`}, 0.25rem)`,
    zIndex: String(p.order),
    opacity: String(round(p.caption * p.seen)),
  };
};
const dayStyle = (p: Pose) => ({ transform: `translate(${round(50 + p.rimX)}cqw, ${round(DISC.depth + p.rimY)}cqw) translate(-50%, -50%) scale(${round(p.rimScale)})`, opacity: String(round(p.rim * p.seen)) });

/** The small strokes round the rim: eight to a place, none where a date stands. */
function ticksAt(front: number, step: number): string {
  let d = "";
  const places = Math.round(360 / step);
  for (let n = 0; n < places * 8; n++) {
    if (n % 8 === 0 || n % 8 === 1 || n % 8 === 7) continue;
    const a = (n / 8 - front) * step * RAD;
    const [sin, cos] = [Math.sin(a), Math.cos(a)];
    d += `M${round(500 + 437.5 * sin, 10)} ${round(100 + 87.5 * cos, 10)}L${round(500 + 452.5 * sin, 10)} ${round(100 + 90.5 * cos, 10)}`;
  }
  return d;
}

function markAt(degrees: number): string {
  const at = (a: number) => `${round(500 + 500 * Math.sin(a), 10)} ${round(DISC.depth * 10 + DISC.edge * 5 + 100 * Math.cos(a), 10)}`;
  const m = degrees * RAD;
  return Math.cos(m) > 0 ? `M${at(m - 0.035)}L${at(m + 0.035)}` : "";
}

/**
 * Everything that is coming, standing on a disc that turns to each in the order of their dates (C470). It can be
 * turned by dragging, by clicking a thing, or with Tab; the one in front opens its page. It waits while the pointer
 * or the keyboard is on it, and with reduced motion it only moves when asked.
 */
export function Turntable({ things, className = "" }: { things: TurnThing[]; className?: string }) {
  const table = useRef<HTMLDivElement>(null);
  const ticks = useRef<SVGPathElement>(null);
  const mark = useRef<SVGPathElement>(null);
  const turnTo = useRef<(i: number) => void>(() => {});
  /** What was in front when the pointer went down, and whether it then dragged the disc. */
  const press = useRef({ front: 0, dragged: false });
  const [chosen, setChosen] = useState(0);
  // A thing may go while the page is open (a bill is paid).
  const front = Math.min(chosen, things.length - 1);
  const places = placesFor(things.length);

  useEffect(() => {
    const el = table.current;
    if (!el) return;
    const step = stepFor(places);
    const objects = [...el.querySelectorAll<HTMLElement>("[data-thing]")];
    const names = [...el.querySelectorAll<HTMLElement>("[data-name]")];
    const days = [...el.querySelectorAll<HTMLElement>("[data-day]")];
    const wide = window.matchMedia("(min-width: 48rem)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

    let now = Math.min(Number(el.dataset.front ?? 0), Math.max(0, things.length - 1));
    let at = el.dataset.front === undefined && !calm.matches ? now - SWING : now;
    let goal = now;
    let speed = 0;
    let spin = 0;
    let stayed = 0;
    let last = 0;
    let frame = 0;
    /** Where everything was last drawn: at rest only the mark on the edge moves. */
    let placed = NaN;
    let drag: { id: number; x: number; at: number; px: number; pt: number; v: number; width: number } | null = null;

    const place = () => {
      things.forEach((t, i) => {
        const p = poseAt(placeFrom(i, at, places), places);
        if (!objects[i]) return;
        Object.assign(objects[i].style, thingStyle(t, p));
        (objects[i].firstElementChild as HTMLElement).style.filter = `brightness(${round(t.lift * p.light, 100)})`;
        Object.assign(names[i].style, nameStyle(t, p));
        Object.assign(days[i].style, dayStyle(p));
      });
      ticks.current?.setAttribute("d", ticksAt(at, step));
      mark.current?.setAttribute("d", markAt(spin));
      placed = at;
    };
    const go = (i: number) => {
      now = i;
      stayed = 0;
      el.dataset.front = String(i);
      goal = at + placeFrom(i, at, places);
      setChosen(i);
      if (calm.matches) {
        at = goal;
        place();
      }
    };
    turnTo.current = go;

    const waiting = () => drag !== null || things.length < 2 || el.matches(":hover") || el.querySelector(":focus-visible") !== null;
    const move = (time: number) => {
      const dt = Math.min(0.05, (time - (last || time)) / 1000);
      last = time;
      if (!drag) {
        speed += ((goal - at) * 22 - speed * 9.4) * dt;
        at += speed * dt;
        if (Math.abs(goal - at) < 0.0005 && Math.abs(speed) < 0.001) {
          at = goal;
          speed = 0;
        }
      }
      spin -= SPIN * dt;
      stayed = waiting() ? 0 : stayed + dt;
      if (stayed > STAY) go((now + 1) % things.length);
      if (at !== placed) place();
      else mark.current?.setAttribute("d", markAt(spin));
      frame = requestAnimationFrame(move);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      last = 0;
      // A phone has its own Home, and this one is only hidden there.
      if (!wide.matches) return;
      if (calm.matches) at = goal;
      place();
      if (!calm.matches) frame = requestAnimationFrame(move);
    };

    const down = (e: PointerEvent) => {
      press.current = { front: now, dragged: false };
      if (e.button !== 0 || things.length === 0) return;
      const width = el.querySelector(".home-disc")!.getBoundingClientRect().width;
      drag = { id: e.pointerId, x: e.clientX, at, px: e.clientX, pt: e.timeStamp, v: 0, width };
      speed = 0;
    };
    // The front of the disc keeps up with the finger.
    const perPixel = () => 1 / (drag!.width * 0.36) / RAD / step;
    const drags = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > STILL) press.current.dragged = true;
      if (!press.current.dragged) return;
      at = drag.at - dx * perPixel();
      drag.v = (e.clientX - drag.px) / Math.max(1, e.timeStamp - drag.pt);
      drag.px = e.clientX;
      drag.pt = e.timeStamp;
      if (calm.matches) place();
    };
    const up = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const thrown = -drag.v * perPixel();
      drag = null;
      if (!press.current.dragged) return;
      // Only the click that ends this drag is held back, never a later press of a key.
      setTimeout(() => {
        press.current.dragged = false;
      });
      // It comes to rest at the thing nearest to where the throw would have ended.
      const aim = at + thrown * 160;
      const nearest = things.reduce((best, _, i) => (Math.abs(placeFrom(i, aim, places)) < Math.abs(placeFrom(best, aim, places)) ? i : best), 0);
      speed = calm.matches ? 0 : thrown * 1000;
      go(nearest);
      goal = aim + placeFrom(nearest, aim, places);
      if (calm.matches) {
        at = goal;
        place();
      }
    };

    start();
    wide.addEventListener("change", start);
    calm.addEventListener("change", start);
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", drags);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(frame);
      wide.removeEventListener("change", start);
      calm.removeEventListener("change", start);
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", drags);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [things, places]);

  /** Only the one in front opens; any other comes to the front first, and a drag opens nothing. */
  const click = (e: MouseEvent, i: number) => {
    if (press.current.dragged) e.preventDefault();
    // A click with the keyboard has no pointer, and that thing is in front already.
    else if (e.detail > 0 && press.current.front !== i) {
      e.preventDefault();
      turnTo.current(i);
    }
  };

  const shown = things[front];
  return (
    <section ref={table} aria-label="Coming up" data-no-gesture className={`home-table ${className}`}>
      <Disc ticks={ticks} mark={mark}>
        <ul className="home-things">
          {things.map((t, i) => {
            const p = poseAt(placeFrom(i, -SWING, places), places);
            return (
              <li key={t.key}>
                <Link
                  data-thing
                  href={t.href}
                  draggable={false}
                  aria-label={t.label}
                  onClick={(e) => click(e, i)}
                  onFocus={(e) => e.currentTarget.matches(":focus-visible") && turnTo.current(i)}
                  className="home-thing rounded-lg"
                  style={{ width: `${t.wide}cqw`, aspectRatio: `${t.w} / ${t.h}`, ...(thingStyle(t, p) as CSSProperties) }}
                >
                  <span className="relative block size-full" style={{ filter: `brightness(${round(t.lift * p.light, 100)})` }}>
                    {t.art}
                  </span>
                </Link>
                <span data-name aria-hidden className="home-name text-muted-foreground" style={nameStyle(t, p)}>
                  {t.name}
                </span>
                <span data-day aria-hidden className="home-day font-mono" style={{ color: t.colour, ...dayStyle(p) }}>
                  {t.day}
                </span>
              </li>
            );
          })}
        </ul>
      </Disc>
      <div className="home-now">
        {shown ? (
          <Link key={shown.key} href={shown.href} tabIndex={-1} aria-hidden draggable={false} onClick={(e) => press.current.dragged && e.preventDefault()} className="home-rise block rounded-lg px-3">
            <span className="block truncate text-[1.625rem] leading-tight font-semibold">{shown.name}</span>
            <span className="block truncate font-mono text-[0.8125rem] leading-normal" style={{ color: shown.colour }}>{shown.line}</span>
            <span className="block truncate text-[0.8125rem] leading-normal text-muted-foreground">{shown.sum ?? "\u00a0"}</span>
          </Link>
        ) : (
          <p className="text-sm text-muted-foreground">Nothing is due.</p>
        )}
      </div>
    </section>
  );
}
