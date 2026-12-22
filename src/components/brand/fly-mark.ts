import { reducedMotion } from "./frames";
import { HUB_MARK_PATH, HUB_MARK_VIEWBOX } from "./hub-mark-path";

/** Width to height of the mark's box (hub-mark-path.ts). */
const RATIO = 472 / 604;

export type MarkBox = { x: number; y: number; height: number };

/**
 * Sends the mark from where it is to its place in the menu (C334, C343). It is a plain element on the
 * body, so it lasts across a client-side page change while the menu appears. `from.x`, `from.y` is the
 * centre. With reduced motion, or if no menu mark shows within a few seconds, nothing flies.
 */
export function flyMark(from: MarkBox) {
  if (reducedMotion()) return;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", HUB_MARK_VIEWBOX);
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", HUB_MARK_PATH);
  path.setAttribute("fill", "var(--hub-blue)");
  path.setAttribute("fill-rule", "evenodd");
  svg.append(path);
  const width = from.height * RATIO;
  svg.style.cssText = `position:fixed;left:${from.x - width / 2}px;top:${from.y - from.height / 2}px;width:${width}px;height:${from.height}px;z-index:100;pointer-events:none;transform-origin:50% 50%`;
  document.body.append(svg);

  const started = performance.now();
  const look = () => {
    // The rail and the phone bar are both mounted: the hidden one has no box.
    const target = [...document.querySelectorAll<HTMLElement>("[data-hub-home] > svg")].find((el) => el.getBoundingClientRect().height > 0);
    if (!target) {
      if (performance.now() - started > 4000) svg.remove();
      else requestAnimationFrame(look);
      return;
    }
    const box = target.getBoundingClientRect();
    const dx = box.left + box.width / 2 - from.x;
    const dy = box.top + box.height / 2 - from.y;
    const flight = svg.animate([{ transform: "none" }, { transform: `translate(${dx}px, ${dy}px) scale(${box.height / from.height})` }], {
      duration: 500,
      easing: "cubic-bezier(.65,0,.35,1)",
      fill: "forwards",
    });
    flight.onfinish = flight.oncancel = () => svg.remove();
  };
  requestAnimationFrame(look);
}
