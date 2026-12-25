"use client";

import { Popover } from "@base-ui/react/popover";
import { useRouter } from "next/navigation";
import { createContext, Suspense, use, useCallback, useEffect, useRef, useState } from "react";
import { reducedMotion } from "@/components/brand/frames";
import { DueList } from "@/components/notifications/due-list";
import { ThisDevice } from "@/components/notifications/this-device";
import { getIcon } from "@/components/shell/icons";
import { Skeleton } from "@/components/ui/skeleton";
import type { BellData } from "@/features/notifications/bell";

const BellIcon = getIcon("bell");
const Data = createContext<Promise<BellData | null> | null>(null);

/** Read once by the app's frame and handed down unawaited, so no page waits for the bell. */
export function BellProvider({ data, children }: { data: Promise<BellData | null>; children: React.ReactNode }) {
  return <Data value={data}>{children}</Data>;
}

/** Old addresses, pushes and emails open the card over Home (next.config.ts). */
const COMING_UP = "#coming-up";
const DEVICES = "#notifications";
const OPEN = "hub:open-bell";
/** A list read longer ago than this is read again when the card opens. */
const STALE_MS = 5 * 60_000;

/** Red only when something is late. */
function Late({ data }: { data: Promise<BellData | null> }) {
  const late = use(data)?.due?.late ?? 0;
  if (late === 0) return null;
  return (
    <>
      <span className="sr-only">, {late} late</span>
      <span aria-hidden className="absolute top-[0.4rem] right-[0.45rem] size-2 rounded-full bg-status-overdue ring-2 ring-card" />
    </>
  );
}

function Card({ data, more, onMore, close }: { data: Promise<BellData | null>; more: boolean; onMore: (open: boolean) => void; close: () => void }) {
  const bell = use(data);
  const router = useRouter();
  const asked = useRef(false);
  useEffect(() => {
    // Once per opening, whatever the two clocks say.
    if (asked.current || (bell && Date.now() - bell.at < STALE_MS)) return;
    asked.current = true;
    router.refresh();
  }, [bell, router]);

  if (!bell) return <p className="p-5 text-sm text-muted-foreground">This could not be loaded. Please try again in a moment.</p>;
  const { due, own } = bell;
  return (
    <>
      {due ? (
        <div className="min-h-0 overflow-y-auto overscroll-contain px-3 pt-1 pb-2">
          {due.failedSources.length > 0 ? (
            <p role="alert" className="px-2 pt-3 text-xs text-destructive">
              Could not load {due.failedSources.join(", ")}.
            </p>
          ) : null}
          <DueList groups={due.groups} who={bell.who} complete={due.failedSources.length === 0} days={due.days} close={close} />
        </div>
      ) : null}
      {own ? <ThisDevice own={own} owner={bell.owner} more={more} onMore={onMore} close={close} /> : null}
    </>
  );
}

function Loading() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-3 p-5">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-9 rounded-lg" />
      <Skeleton className="h-9 rounded-lg" />
      <Skeleton className="h-9 rounded-lg" />
    </div>
  );
}

/**
 * The bell beside your profile bubble (C461): a glass card grows out of it with what is due and this device's switch.
 * The page behind stays bright and in place. It hangs from the end of the header, under both round buttons.
 */
export function Bell() {
  const data = use(Data);
  const button = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  /** What the card lines up with, and where in it the bell is, so that it grows from there. */
  const [from, setFrom] = useState<{ anchor: Element; origin: string } | null>(null);

  const show = useCallback((devices = false) => {
    const el = button.current;
    const anchor = el?.parentElement;
    // A page can hold two headers, one for each size of screen: only the one that shows answers.
    if (!el || !anchor || el.getClientRects().length === 0) return;
    const b = el.getBoundingClientRect();
    if (b.top < 0) window.scrollTo({ top: 0, behavior: reducedMotion() ? "instant" : "smooth" });
    setFrom({ anchor, origin: `calc(100% - ${anchor.getBoundingClientRect().right - (b.left + b.width / 2)}px) -0.5rem` });
    setMore(devices);
    setOpen(true);
  }, []);

  useEffect(() => {
    const look = () => {
      const { hash, pathname, search } = window.location;
      if ((hash !== COMING_UP && hash !== DEVICES) || !button.current?.getClientRects().length) return;
      // Spent: going back or reloading does not open it again.
      window.history.replaceState(window.history.state, "", pathname + search);
      show(hash === DEVICES);
    };
    const asked = () => show();
    const first = window.setTimeout(look, 60);
    window.addEventListener("hashchange", look);
    window.addEventListener(OPEN, asked);
    return () => {
      window.clearTimeout(first);
      window.removeEventListener("hashchange", look);
      window.removeEventListener(OPEN, asked);
      // The page was left: it must not be open when the page comes back.
      setOpen(false);
    };
  }, [show]);

  if (!data) return null;
  const close = () => setOpen(false);
  return (
    <Popover.Root open={open} onOpenChange={(next) => (next ? show() : close())}>
      <Popover.Trigger
        ref={button}
        className="relative flex size-10 shrink-0 items-center justify-center rounded-full border bg-card outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring data-popup-open:border-foreground/40 data-popup-open:bg-secondary pointer-coarse:size-11"
      >
        <BellIcon aria-hidden className="size-5" />
        <span className="sr-only">Notifications</span>
        <Suspense fallback={null}>
          <Late data={data} />
        </Suspense>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner anchor={from?.anchor} align="end" side="bottom" sideOffset={8} collisionPadding={12} collisionAvoidance={{ side: "none", align: "shift", fallbackAxisSide: "none" }} className="isolate z-50">
          <Popover.Popup
            ref={card}
            initialFocus={card}
            aria-label="Notifications"
            style={{ transformOrigin: from?.origin }}
            className="flex max-h-[min(var(--available-height),44rem)] w-[min(calc(100vw-2rem),25rem)] flex-col overflow-hidden rounded-3xl border border-foreground/17 bg-popover/82 text-popover-foreground shadow-[0_24px_70px_rgb(0_0_0/0.65),inset_0_1px_0_rgb(255_255_255/0.16)] backdrop-blur-[26px] backdrop-saturate-150 outline-none transition-[scale,opacity] duration-[380ms] ease-[cubic-bezier(0.2,0.9,0.2,1)] data-starting-style:scale-[0.2] data-starting-style:opacity-0 data-ending-style:scale-[0.2] data-ending-style:opacity-0 data-ending-style:duration-200 data-ending-style:ease-[cubic-bezier(0.4,0,0.8,0.4)] motion-reduce:transition-opacity motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100"
          >
            <Suspense fallback={<Loading />}>
              <Card data={data} more={more} onMore={setMore} close={close} />
            </Suspense>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** A button elsewhere on the page that opens the bell's card (Home's "All reminders"). */
export function OpenBell({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN))} className={className}>
      {children}
    </button>
  );
}
