"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { appConfig } from "@/config/app.config";

const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: appConfig.timeZone });

/** When the connection dropped, as "21:04"; set by the "offline" event. */
let offlineSince: string | null = null;

function subscribe(onChange: () => void) {
  const offline = () => {
    offlineSince = timeFormat.format(new Date());
    onChange();
  };
  window.addEventListener("offline", offline);
  window.addEventListener("online", onChange);
  return () => {
    window.removeEventListener("offline", offline);
    window.removeEventListener("online", onChange);
  };
}

/** True when a link leads to another page of the hub, which cannot open without a connection. */
export function needsConnection(href: string, here: string): boolean {
  const to = new URL(href, here);
  const from = new URL(here);
  return to.origin === from.origin && to.pathname + to.search !== from.pathname + from.search;
}

/** A line with a break in it; whole again, and blue, once back online. */
function Wire({ online }: { online: boolean }) {
  const gap = online ? 0 : 5;
  const colour = online ? "var(--hub-blue)" : "#6E7276";
  return (
    <svg viewBox="0 0 28 24" aria-hidden className="h-6 w-7 shrink-0" fill={colour} stroke={colour} strokeWidth={2} strokeLinecap="round">
      <path d={`M3 12H${14 - gap}`} />
      <path d={`M${14 + gap} 12H25`} />
      <circle cx={3} cy={12} r={2.6} stroke="none" />
      <circle cx={25} cy={12} r={2.6} stroke="none" />
      {online ? null : <circle cx={3} cy={12} r={1.9} fill="#fff" stroke="none" className="motion-safe:animate-[hub-wire_1.8s_ease-in-out_infinite]" />}
    </svg>
  );
}

/**
 * Offline (boards Er2-off, C338, C339): a small pill with a broken line. The page goes grey and stays
 * readable, the words fold away after six seconds, and there is no Retry: coming back is noticed by
 * itself. A link tapped meanwhile stays on this page and shows the words again: following it would swap a
 * readable page for one that never loads (C474). Hidden on the server (online by definition), so the first render always matches.
 */
export function OfflineBanner({ raised = false }: { raised?: boolean }) {
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  // Only an actual drop gets the "Back online" note.
  const [dropped, setDropped] = useState(false);
  const [small, setSmall] = useState(false);
  const [taps, setTaps] = useState(0);
  if (!online && !dropped) setDropped(true);
  if (online && small) setSmall(false);

  useEffect(() => {
    if (!dropped) return;
    const timer = online ? setTimeout(() => setDropped(false), 2200) : setTimeout(() => setSmall(true), 6000);
    return () => clearTimeout(timer);
  }, [online, dropped, taps]);

  useEffect(() => {
    if (online) return;
    // On the window and in the capture phase, so it comes before the router and before the menu's own highlight.
    const stay = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || !needsConnection(link.href, window.location.href)) return;
      event.preventDefault();
      event.stopPropagation();
      setSmall(false);
      setTaps((n) => n + 1);
    };
    window.addEventListener("click", stay, true);
    return () => window.removeEventListener("click", stay, true);
  }, [online]);

  if (online && !dropped) return null;
  return (
    <>
      {/* A layer over the page rather than a filter on it, which would move everything fixed inside. */}
      {online ? null : <div aria-hidden className="pointer-events-none fixed inset-0 z-20 backdrop-brightness-80 backdrop-saturate-[0.25]" />}
      <div className={`pointer-events-none fixed inset-x-0 z-40 flex justify-center px-2 md:pl-24 ${raised ? "bottom-[calc(8.75rem+env(safe-area-inset-bottom))] md:bottom-20" : "bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-6"}`}>
        <span role="status" className="sr-only">
          {online ? "Back online" : "Offline. Can’t save yet"}
        </span>
        <button
          type="button"
          aria-expanded={!small}
          onClick={() => setSmall(!small)}
          className={`pointer-events-auto flex h-11 max-w-full items-center overflow-hidden rounded-full border border-white/30 bg-popover/95 text-[0.8125rem] font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-brand ${small ? "px-[0.4375rem]" : "gap-2.5 pr-4 pl-2.5"}`}
        >
          <Wire online={online} />
          <span className={`overflow-hidden text-ellipsis motion-safe:transition-[max-width,opacity] motion-safe:duration-300 ${small ? "max-w-0 opacity-0" : "max-w-[18.75rem] opacity-100"}`}>
            {online ? "Back online" : offlineSince ? `Offline. As of ${offlineSince}. Can’t save yet` : "Offline. Can’t save yet"}
          </span>
        </button>
      </div>
    </>
  );
}
