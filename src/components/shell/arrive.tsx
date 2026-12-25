"use client";

import { useLayoutEffect } from "react";
import { flyMark } from "@/components/brand/fly-mark";

/** Once per load of the app: moving between pages keeps the placeholder shapes (C336). */
let arrived = false;

/**
 * The end of the loader (C334, C336): the page shows at once and the mark flies from the middle to its
 * place in the menu in about half a second. The page comes with the mark standing where the loader had it
 * (`.hub-hold`, C472), so it never blinks away while this script is on its way. No flight without it: the hub
 * opened too fast for a loader to be seen, or this script came so late that the mark is gone. The page waking outwards from the logo is CSS (globals.css), so it is under way before this
 * script is; here it is only switched off, so that moving between pages never plays it again.
 */
export function Arrive() {
  useLayoutEffect(() => {
    const shell = document.querySelector("[data-wake]");
    const mark = shell?.querySelector(".hub-hold");
    const standing = mark ? Number(getComputedStyle(mark).opacity) > 0.5 : false;
    if (shell) {
      // The menu's own mark is no longer kept back by CSS: the flight does that until it lands.
      shell.setAttribute("data-wake", "");
      setTimeout(() => shell.removeAttribute("data-wake"), 800);
    }
    if (arrived) return;
    arrived = true;
    if (!standing) return;
    // The loader's mark is 8rem tall (opening-loader.tsx).
    const height = 8 * parseFloat(getComputedStyle(document.documentElement).fontSize);
    flyMark({ x: window.innerWidth / 2, y: window.innerHeight / 2, height }, { arrival: true });
  }, []);
  return null;
}
