"use client";

import { useLayoutEffect } from "react";
import { flyMark } from "@/components/brand/fly-mark";

/** Once per load of the app: moving between pages keeps the placeholder shapes (C336). */
let arrived = false;

/**
 * The end of the loader (C334, C336): the page shows at once and the mark flies from the middle to its
 * place in the menu in about half a second. The flight is skipped when the hub opened too fast for a loader
 * to be seen. The page waking outwards from the logo is CSS (globals.css), so it is under way before this
 * script is; here it is only switched off, so that moving between pages never plays it again.
 */
export function Arrive() {
  useLayoutEffect(() => {
    const shell = document.querySelector("[data-wake]");
    if (shell) setTimeout(() => shell.removeAttribute("data-wake"), 800);
    if (arrived) return;
    arrived = true;
    const computer = window.matchMedia("(min-width: 768px) and (pointer: fine)").matches;
    // How long the first byte to now took: under this, a computer never showed the loader.
    const [navigation] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    const waited = performance.now() - (navigation?.responseStart ?? 0);
    if (waited < (computer ? 600 : 300)) return;
    // The loader's mark is 8rem tall (opening-loader.tsx).
    const height = 8 * parseFloat(getComputedStyle(document.documentElement).fontSize);
    flyMark({ x: window.innerWidth / 2, y: window.innerHeight / 2, height }, { arrival: true });
  }, []);
  return null;
}
