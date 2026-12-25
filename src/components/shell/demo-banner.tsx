"use client";

import { SignOutButton } from "@clerk/nextjs";
import Link from "next/link";
import { useEffect, useState } from "react";

const action = "hit-44 flex h-9 shrink-0 items-center rounded-full bg-primary px-3.5 text-[0.8125rem] font-semibold text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-popover";

/**
 * The pill that floats over every page of the demo (S.9, C118; boards Dm-*, C347): what this is, and the
 * way out (sign in, or another account while waiting for approval). The words fold away after six seconds;
 * the tag and the button never do, and pressing the tag brings the words back.
 */
export function DemoBanner({ waiting }: { waiting: boolean }) {
  const [small, setSmall] = useState(false);
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (touched) return;
    const timer = setTimeout(() => setSmall(true), 6000);
    return () => clearTimeout(timer);
  }, [touched]);

  return (
    <div data-demo-pill className="pointer-events-none fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-30 flex justify-center px-2 md:bottom-6 md:pl-24">
      <div role="status" className="pointer-events-auto flex h-[2.875rem] max-w-full items-center rounded-full border border-white/30 bg-popover/95 pr-1.5 whitespace-nowrap">
        <button
          type="button"
          aria-expanded={!small}
          onClick={() => {
            setTouched(true);
            setSmall(!small);
          }}
          className="flex h-11 min-w-0 items-center rounded-full pr-1 pl-2.5 text-[0.8125rem] font-medium outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden className="mr-[0.4375rem] size-6 shrink-0">
            <circle cx={12} cy={12} r={7} stroke="#6E7276" strokeWidth={1.6} />
            {waiting ? (
              <circle cx={19} cy={12} r={2.6} fill="#fff" className="origin-center motion-safe:animate-spin motion-safe:[animation-duration:4.2s]" />
            ) : (
              <circle cx={12} cy={12} r={2.4} fill="#F0F0F0" />
            )}
          </svg>
          <span className="font-semibold">{waiting ? "Waiting" : "Demo"}</span>
          <span
            className={`overflow-hidden text-muted-foreground motion-safe:transition-[max-width,opacity,margin] motion-safe:duration-300 ${small ? "ml-0 max-w-0 opacity-0" : "ml-1.5 max-w-[15.5rem] opacity-100 max-[380px]:max-w-[10rem] max-[380px]:truncate"}`}
          >
            {waiting ? "for approval. Sample data only." : "Sample data. Nothing here is real."}
          </span>
        </button>
        {waiting ? (
          <SignOutButton redirectUrl="/sign-in">
            <button type="button" aria-label="Use another account" className={`${action} ml-1.5`}>
              Switch
            </button>
          </SignOutButton>
        ) : (
          <Link href="/sign-in" className={`${action} ml-1.5`}>
            Sign in
          </Link>
        )}
      </div>
    </div>
  );
}
