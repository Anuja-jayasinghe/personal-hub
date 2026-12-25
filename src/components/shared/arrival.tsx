"use client";

import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import styles from "./arrival.module.css";

/** The loading screen last seen: since when, until when, and whether it already showed the page's known words. */
let shapes = { since: 0, until: -Infinity, told: false };
/** One loading screen may take over from another; the shapes then stay as they are. */
const SAME = 100;
/** The shapes show after this long (arrival.module.css). */
const SHOWN = 200;
/** Everything that moves as the page opens is done by then. */
const OPENED = 1600;

/** A page's loading screen: frames, headings and what is known, with one light over all the shapes. `told`: it shows the words the list knew. */
export function Shapes({ label, told, className, children }: { label: string; told: boolean; className?: string; children: ReactNode }) {
  return (
    <div
      role="status"
      aria-label={label}
      className={className}
      ref={(el) => {
        const now = performance.now();
        const since = now - shapes.until < SAME ? shapes.since : now;
        if (el && now - since > SHOWN) el.dataset.still = "";
        el?.style.setProperty("--light", `${Math.round(since - now) % 1800}ms`);
        el?.querySelectorAll<HTMLElement>(`.${styles.shape}, .${styles.block}`).forEach((bar) => bar.style.setProperty("--x", `${Math.round(bar.getBoundingClientRect().left)}px`));
        return () => {
          shapes = { since, until: performance.now(), told };
        };
      }}
    >
      {children}
    </div>
  );
}

const never = () => () => {};

/**
 * Around a page that has a loading screen: it plays once each time the page opens, never when a tab changes, a sheet
 * closes or something is saved. "all": every shape becomes its words; "values": the loading screen already had the
 * known words; "plain": the page came before any shape showed, so only the rings and lines are drawn.
 */
export function Arrival({ className, children }: { className?: string; children: ReactNode }) {
  const inBrowser = useSyncExternalStore(never, () => true, () => false);
  // A page that came as HTML starts by itself, before any script.
  const [fromServer] = useState(!inBrowser);
  const played = useRef(false);
  return (
    <div
      data-arriving={fromServer ? "all" : undefined}
      className={className}
      ref={(el) => {
        if (!el || played.current) return;
        played.current = true;
        if (!fromServer) {
          const seen = performance.now() - shapes.until < SAME && shapes.until - shapes.since > SHOWN;
          el.dataset.arriving = !seen ? "plain" : shapes.told ? "values" : "all";
        }
        setTimeout(() => delete el.dataset.arriving, OPENED);
      }}
    >
      {children}
    </div>
  );
}

/** Holds the digits and the line inside until they are on screen, as the Electricity charts do (C414). On a page already open they just stand there. */
export function Sight({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={className}
      ref={(el) => {
        if (!el || el.dataset.seen !== undefined) return;
        const watch = new IntersectionObserver(
          (entries) => {
            if (!entries.some((e) => e.isIntersecting)) return;
            el.dataset.seen = "play";
            // A page that was left and is shown again would otherwise start over.
            setTimeout(() => (el.dataset.seen = "still"), OPENED);
            watch.disconnect();
          },
          { threshold: 0.35 },
        );
        // The page around it is marked in the same step, after this.
        queueMicrotask(() => {
          if (el.closest("[data-arriving]")) watch.observe(el);
          else el.dataset.seen = "still";
        });
        return () => watch.disconnect();
      }}
    >
      {children}
    </div>
  );
}
