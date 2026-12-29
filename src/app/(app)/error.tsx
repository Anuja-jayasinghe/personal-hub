"use client";

import { useEffect, useRef, useState } from "react";
import { frames, reducedMotion } from "@/components/brand/frames";
import { createMark } from "@/components/brand/mark-draw";

/** When Reconnect last asked the server. Outlives a remount, so a retry that failed can be said so. */
let triedAt = -Infinity;
/** With no answer in this long, the retry counts as failed. */
const GIVE_UP_MS = 8_000;

/**
 * "Lost the connection" (boards Er2-lost, C338, C339): shown in place of a page that failed to load,
 * inside the shell, so the rest of the hub still works. The mark has one broken line; Reconnect pulls the
 * ends together and asks the server again, and it also tries by itself when the network comes back. The
 * reference is the error's digest, which matches the server log; no error text is shown.
 */
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;
  const canvas = useRef<HTMLCanvasElement>(null);
  /** Seconds since Reconnect was pressed, or null. */
  const trying = useRef<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  /** The retry did not work: say so, let the ends fall apart again. */
  const spark = useRef(false);
  function fail() {
    triedAt = -Infinity;
    trying.current = null;
    spark.current = true;
    setBusy(false);
    setFailed(true);
  }

  // A new error, or this page mounted again, soon after a try: the retry failed.
  useEffect(() => {
    console.error(error);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the outcome of a retry arrives as a new error
    if (performance.now() - triedAt < GIVE_UP_MS) fail();
  }, [error]);

  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(fail, GIVE_UP_MS);
    return () => clearTimeout(timer);
  }, [busy]);

  function reconnect() {
    setBusy(true);
    setFailed(false);
    trying.current = 0;
  }

  useEffect(() => {
    window.addEventListener("online", reconnect);
    return () => window.removeEventListener("online", reconnect);
  }, []);

  const again = useRef(retry);
  useEffect(() => {
    again.current = retry;
  }, [retry]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const mark = createMark(el, 128);
    const still = reducedMotion();
    mark.state.k = 0;
    let asked = false;
    return frames((dt) => {
      if (spark.current) {
        spark.current = false;
        asked = false;
        mark.state.spark = 1;
      }
      const at = trying.current;
      if (at !== null) {
        const now = at + dt;
        const k = Math.min(1, Math.max(0, (now - 0.15) / 0.85));
        mark.state.busy = Math.min(1, now / 0.25);
        mark.state.glow = Math.min(1, now / 0.8);
        // The ends come close but stay apart until the server has answered.
        mark.state.k = 0.72 * k * k * (3 - 2 * k);
        trying.current = now;
        if (now > 1.1 && !asked) {
          asked = true;
          triedAt = performance.now();
          again.current();
        }
      } else {
        asked = false;
        mark.state.k *= Math.pow(0.001, dt);
        mark.state.glow *= Math.pow(0.02, dt);
        mark.state.busy *= Math.pow(0.02, dt);
      }
      mark.draw(dt, still && trying.current === null);
    });
  }, []);

  return (
    <section role="alert" className="m-auto flex w-full max-w-sm flex-col items-center gap-3.5 px-2 py-8 text-center">
      <canvas ref={canvas} width={440} height={440} aria-hidden className="-mt-7 -mb-4 size-55" />
      <h1 className="text-[1.875rem] leading-tight font-semibold tracking-tight md:text-4xl">Lost the connection</h1>
      <p className="max-w-[20.4rem] text-base leading-normal text-muted-foreground">This page could not load just now. Your readings and bills are safe. Nothing was lost.</p>
      <button
        type="button"
        onClick={reconnect}
        disabled={busy}
        className="mt-2 flex min-h-12.5 w-full items-center md:w-auto md:min-w-55 justify-center rounded-[0.875rem] bg-primary px-6 text-base font-semibold text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60"
      >
        {busy ? "Reconnecting" : "Reconnect"}
      </button>
      <p role="status" className="min-h-5.5 text-sm">
        {failed ? "Still can’t reach it. Try again in a moment." : ""}
      </p>
      {digest ? <p className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">Ref {digest.slice(0, 8)}</p> : null}
    </section>
  );
}
