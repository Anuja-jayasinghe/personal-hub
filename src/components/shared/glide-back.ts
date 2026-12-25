"use client";

import { useEffect, useLayoutEffect, type RefObject } from "react";

/** Where the opened thing's picture stood when its page was left, so it can glide back into its tile (C286, C300). */
let left: { id: string; box: DOMRect; at: number } | null = null;
/** A page left longer ago than this is a new visit. */
const RECENT = 1500;

/** On a thing's own page: leaving starts with a tap or with going back, so its picture's place is noted then. */
export function useNoteLeaving(id: string, page: RefObject<HTMLElement | null>, picture: string) {
  useEffect(() => {
    const note = (e: Event) => {
      const el = page.current?.querySelector(picture);
      const box = el?.getBoundingClientRect();
      // The phone's own swipe back has already moved the page; a page already hidden has no place.
      if (box?.width && !(e as PopStateEvent).hasUAVisualTransition) left = { id, box, at: performance.now() };
    };
    // Chrome reports "popstate" only after the page has changed; "navigate" comes before it, where it exists.
    const { navigation } = window as unknown as { navigation?: EventTarget };
    window.addEventListener("click", note, true);
    window.addEventListener("popstate", note, true);
    navigation?.addEventListener("navigate", note);
    return () => {
      window.removeEventListener("click", note, true);
      window.removeEventListener("popstate", note, true);
      navigation?.removeEventListener("navigate", note);
    };
  }, [id, page, picture]);
}

const always = () => true;
/** The size a picture is drawn at inside its box; the drawings are 4 by 3, or fill their box. */
const drawn = (box: DOMRect) => Math.min(box.width / 4, box.height / 3);

/** On its tile: the picture glides from where it stood on the page that was just left. `may` can hold it back. */
export function useGlideBack(id: string, tile: RefObject<HTMLElement | null>, picture: string, may: () => boolean = always) {
  // Every time the list is shown: Next keeps it, hidden, while one of its things is open.
  useLayoutEffect(() => {
    if (left?.id !== id) return;
    const from = left;
    left = null;
    const el = tile.current?.querySelector<HTMLElement>(picture);
    if (!el || !may() || performance.now() - from.at > RECENT || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // The list first scrolls to where it was; a tile that is not on the screen then stays still.
    let ran = false;
    const frame = requestAnimationFrame(() => {
      ran = true;
      const to = el.getBoundingClientRect();
      if (to.bottom < 0 || to.top > window.innerHeight) return;
      const zoom = to.width / el.clientWidth || 1;
      const by = (a: number, b: number) => `${(a - b) / zoom}px`;
      const start = `translate(${by(from.box.left + from.box.width / 2, to.left + to.width / 2)}, ${by(from.box.top + from.box.height / 2, to.top + to.height / 2)}) scale(${drawn(from.box) / drawn(to)})`;
      // Over its neighbours while it moves.
      const place = tile.current;
      place?.style.setProperty("z-index", "1");
      el.animate([{ transform: start }, { transform: "none" }], { duration: 460, easing: "cubic-bezier(.2,.85,.2,1)" }).onfinish = () => place?.style.removeProperty("z-index");
    });
    return () => {
      cancelAnimationFrame(frame);
      if (!ran) left = from;
    };
  });
}
