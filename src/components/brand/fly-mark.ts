import { reducedMotion } from "./frames";
import { HUB_MARK_PATH, HUB_MARK_VIEWBOX } from "./hub-mark-path";

/** Width to height of the mark's box (hub-mark-path.ts). */
const RATIO = 472 / 604;

export type MarkBox = { x: number; y: number; height: number };

/** The two rings that run out from the menu mark as the opening mark lands on it (board Ld3-light). */
function landingRings(box: DOMRect) {
  const radius = box.height * 1.8;
  for (const delay of [0, 120]) {
    const ring = document.createElement("div");
    ring.setAttribute("aria-hidden", "true");
    ring.style.cssText = `position:fixed;left:${box.left + box.width / 2 - radius}px;top:${box.top + box.height / 2 - radius}px;width:${2 * radius}px;height:${2 * radius}px;border-radius:50%;border:1.5px solid rgb(120,170,255);opacity:0;z-index:100;pointer-events:none`;
    document.body.append(ring);
    const run = ring.animate(
      [
        { opacity: 0.5, transform: "scale(.39)" },
        { opacity: 0, transform: "scale(1)" },
      ],
      { duration: 500, delay, easing: "cubic-bezier(.16,1,.3,1)" },
    );
    run.onfinish = run.oncancel = () => ring.remove();
  }
}

/**
 * Sends the mark from where it is to its place in the menu (C334, C343). It is a plain element on the
 * body, so it lasts across a client-side page change while the menu appears. `from.x`, `from.y` is the
 * centre. With reduced motion, or if no menu mark shows within a few seconds, nothing flies.
 * `arrival` is the end of the opening loader: the mark fills from the light's white, the menu mark waits
 * for it to land and two rings run out from there.
 */
export function flyMark(from: MarkBox, { arrival = false } = {}) {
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
    // The mark in the menu and the light drawn over it (C344) both wait.
    const waiting = arrival ? ([...(target.parentElement?.children ?? [])] as HTMLElement[]) : [];
    // An animation, not a style: React may still be waking this part of the page and would see a changed element.
    const holds = waiting.map((part) => part.animate({ visibility: ["hidden", "hidden"] }, { duration: 5000 }));
    if (arrival) {
      path.animate([{ fill: "#e8f1ff" }, { fill: "#e8f1ff", offset: 0.3 }, { fill: getComputedStyle(path).fill }], { duration: 420 });
    }
    const land = () => {
      svg.remove();
      for (const hold of holds) hold.cancel();
    };
    flight.onfinish = () => {
      land();
      if (arrival) landingRings(target.getBoundingClientRect());
    };
    flight.oncancel = land;
  };
  requestAnimationFrame(look);
}
