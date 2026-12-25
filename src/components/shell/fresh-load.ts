/**
 * A fresh load of the hub (C407): it was just opened, or refreshed in full (Cmd+Shift+R). An ordinary refresh,
 * going back and moving between pages are not. A browser does not tell its two refreshes apart afterwards, but a
 * full one asks the server for new copies of everything, so the server marks its answer (`src/proxy.ts`).
 */
export const FULL_REFRESH = "full-refresh";

export function isFullRefresh(headers: Headers): boolean {
  return /no-cache/i.test(headers.get("cache-control") ?? "") || /no-cache/i.test(headers.get("pragma") ?? "");
}

/** Runs before the first picture, so a figure that will count up is never seen finished first. Not with reduced motion. */
export const freshLoadScript = `try{var n=performance.getEntriesByType("navigation")[0];if(n&&(n.type==="navigate"||(n.type==="reload"&&(n.serverTiming||[]).some(function(s){return s.name==="${FULL_REFRESH}"})))&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.setAttribute("data-fresh","")}catch(e){}`;

export const isFreshLoad = () => document.documentElement.hasAttribute("data-fresh");
/** The figures have started counting: once per load. */
export const freshLoadPlayed = () => document.documentElement.removeAttribute("data-fresh");
