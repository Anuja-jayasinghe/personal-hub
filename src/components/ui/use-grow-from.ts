import { useCallback, useRef, type RefObject } from "react";

const IN = { duration: 460, easing: "cubic-bezier(0.2, 0.85, 0.2, 1)" };
const OUT = { duration: 320, easing: "cubic-bezier(0.4, 0, 0.2, 1)" };

/** The way in of each sheet that has grown: React may hand over the same element again, and it must grow only once. */
const grown = new WeakMap<HTMLElement, { animations: Animation[]; hides: boolean }>();

/** Grows `el` out of what was pressed, and back into it when the dialog starts to close. Returns the tidying up. */
function grow(el: HTMLElement, from: RefObject<HTMLElement | null>): (() => void) | null {
  const source = from.current;
  if (!source) return null;
  let running: Animation[] = [];
  const run = (closing: boolean) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timing: KeyframeAnimationOptions = { ...(closing ? OUT : IN), fill: closing ? "forwards" : "backwards", direction: closing ? "reverse" : "normal" };
    // Played backwards to close, so the curve is turned round as well.
    if (closing) timing.easing = "cubic-bezier(0.8, 0, 0.6, 1)";
    const row = source.isConnected ? source.getBoundingClientRect() : null;
    if (reduced || !row?.width) {
      running = [el.animate({ opacity: [0, 1] }, { ...timing, duration: 180 })];
      return;
    }
    const box = el.getBoundingClientRect();
    const scale = row.width / box.width;
    const style = getComputedStyle(el);
    const full = { transform: "translate(0px, 0px) scale(1)", clipPath: `inset(0px 0px 0px 0px round ${style.borderRadius})`, backgroundColor: style.backgroundColor };
    const small = {
      transform: `translate(${row.left - box.left}px, ${row.top - box.top}px) scale(${scale})`,
      clipPath: `inset(0px 0px ${Math.max(0, box.height - row.height / scale)}px 0px round ${10 / scale}px)`,
      backgroundColor: "var(--secondary)",
    };
    el.style.transformOrigin = "0 0";
    running = [
      el.animate([small, full], timing),
      ...[...el.children].map((child) => child.animate([{ opacity: 0 }, { opacity: 0, offset: 0.12 }, { opacity: 1, offset: 0.6 }, { opacity: 1 }], timing)),
    ];
    source.style.opacity = "0";
    if (!closing) source.animate({ opacity: [1, 0] }, 120);
  };

  const before = grown.get(el);
  if (before) {
    running = before.animations;
    if (before.hides) source.style.opacity = "0";
  } else {
    run(false);
    grown.set(el, { animations: running, hides: source.style.opacity === "0" });
  }
  const watch = new MutationObserver(() => {
    if (!el.hasAttribute("data-ending-style")) return;
    watch.disconnect();
    if (el.style.transform) return; // swiped down: it is already on its way out
    if (running.some((a) => a.playState === "running")) running.forEach((a) => a.reverse());
    else run(true);
  });
  watch.observe(el, { attributes: true, attributeFilter: ["data-ending-style"] });

  return () => {
    watch.disconnect();
    source.style.opacity = "";
  };
}

/**
 * A sheet that grows out of what was pressed, and goes back into it when it closes (C419). It starts as wide as
 * the pressed element and cropped to its height, at one scale for both directions, so nothing looks squashed.
 * Swiped away, it follows the finger down instead; with reduced motion, or when the pressed element is gone, it
 * fades. The animations sit on the popup itself, because the dialog waits for those before it unmounts.
 */
export function useGrowFrom(from: RefObject<HTMLElement | null> | undefined): (el: HTMLElement | null) => void {
  const cleanup = useRef<(() => void) | null>(null);

  return useCallback(
    (el: HTMLElement | null) => {
      cleanup.current?.();
      cleanup.current = null;
      if (el && from) cleanup.current = grow(el, from);
    },
    [from],
  );
}
