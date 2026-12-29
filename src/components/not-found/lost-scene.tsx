"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { reducedMotion } from "@/components/brand/frames";
import { Logo } from "@/components/brand/logo";
import { getIcon } from "@/components/shell/icons";
import { publicModules } from "@/config/app.config";
import { startEventHorizon } from "./event-horizon";

/** The jump icons in the board's order (E7-flow): Electricity, Bills, Vehicles, then whatever else is public. */
const JUMP_ORDER = ["electricity", "bills", "vehicles"];
const rank = (key: string) => (JUMP_ORDER.indexOf(key) + 1 || JUMP_ORDER.length + 1);
const jumpModules = [...publicModules].sort((a, b) => rank(a.key) - rank(b.key));

const CLUE = "HOLD ON. DON’T LET GO.";
const button =
  "pointer-events-auto flex min-h-13 flex-1 items-center justify-center rounded-[0.875rem] border border-white/30 bg-black/45 px-3 text-base font-semibold outline-none hover:bg-black/70 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-black motion-safe:active:scale-[0.97] md:flex-none md:px-6.5";
const primary = `${button} !border-transparent !bg-primary text-primary-foreground hover:!bg-primary/90`;
const column =
  "pointer-events-none absolute inset-x-5 bottom-[max(2.125rem,env(safe-area-inset-bottom))] flex flex-col items-start gap-3.5 md:inset-y-0 md:right-auto md:bottom-0 md:left-28 md:w-[31.25rem] md:justify-center md:gap-5";
const eyebrow = "font-mono text-[0.6875rem] font-medium tracking-[0.16em] text-muted-foreground md:text-xs";
const heading = "text-[2.5rem] leading-[1.03] font-semibold tracking-tight md:text-6xl";
const words = "max-w-[24.3rem] text-base leading-normal text-muted-foreground md:text-lg";

/** 404, "This page fell in" (boards E7-flow): press and hold on the black hole to find what is inside. */
export function LostScene() {
  const router = useRouter();
  const canvas = useRef<HTMLCanvasElement>(null);
  const lost = useRef<HTMLDivElement>(null);
  const found = useRef<HTMLDivElement>(null);
  const logo = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const clue = useRef<HTMLDivElement>(null);
  const flow = useRef<ReturnType<typeof startEventHorizon>>(null);

  useEffect(() => {
    const started = startEventHorizon(
      {
        canvas: canvas.current!,
        lost: lost.current!,
        found: found.current!,
        logo: logo.current!,
        shade: shade.current!,
        clue: clue.current!,
        letters: [...clue.current!.querySelectorAll("i")],
      },
      reducedMotion(),
      () => router.push("/"),
    );
    flow.current = started;
    return () => {
      flow.current = null;
      started.stop();
    };
  }, [router]);

  const hold = (on: boolean) => flow.current?.hold(on);
  const goHome = () => flow.current?.goHome();

  return (
    <main
      className="fixed inset-0 z-40 overflow-hidden bg-black select-none [-webkit-touch-callout:none]"
      onPointerMove={(e) => flow.current?.point(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5)}
    >
      <canvas
        ref={canvas}
        tabIndex={0}
        role="button"
        aria-label="Press and hold"
        className="absolute inset-0 size-full cursor-pointer touch-none outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          hold(true);
        }}
        onPointerUp={() => hold(false)}
        onPointerCancel={() => hold(false)}
        onBlur={() => hold(false)}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key !== " " && e.key !== "Enter") return;
          e.preventDefault();
          hold(true);
        }}
        onKeyUp={() => hold(false)}
      />
      <div
        ref={shade}
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgba(0,0,0,.9)_0%,rgba(0,0,0,.6)_34%,transparent_52%)] md:bg-[linear-gradient(90deg,rgba(0,0,0,.8)_0%,rgba(0,0,0,.5)_34%,transparent_56%)]"
      />
      <div ref={logo} aria-hidden className="pointer-events-none absolute top-5.5 left-5 md:top-9.5 md:left-10">
        <Logo size={34} decorative />
      </div>
      <div ref={lost} className={column}>
        <span className={eyebrow}>404 · EVENT HORIZON</span>
        <h1 className={heading}>This page fell in.</h1>
        <p className={words}>It crossed the edge and light has not come back. Everything else in the hub is at a safe distance.</p>
        <div className="flex self-stretch gap-2.5 md:self-start">
          <button type="button" className={primary} onClick={goHome}>
            Go home
          </button>
          <button type="button" className={`${button} pointer-events-auto`} onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}>
            Go back
          </button>
        </div>
        <nav aria-label="Jump to" className="pointer-events-auto flex justify-between self-stretch md:-ml-2.5 md:justify-start md:gap-1 md:self-start">
          {jumpModules.map((m) => {
            const Icon = getIcon(m.icon);
            return (
              <Link
                key={m.key}
                href={m.href}
                aria-label={m.navLabel}
                title={m.navLabel}
                className="flex size-12 items-center justify-center rounded-xl text-muted-foreground outline-none hover:bg-white/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-brand"
              >
                <Icon aria-hidden className="size-5.5" />
              </Link>
            );
          })}
        </nav>
      </div>
      <div ref={found} className={`${column} invisible opacity-0`}>
        <span className={eyebrow}>YOU WENT THROUGH</span>
        <h1 className={heading}>The other side is Home.</h1>
        <p className={words}>You held on. This is what was in there all along.</p>
        <div className="flex self-stretch md:self-start">
          <button type="button" className={primary} onClick={goHome}>
            Go home
          </button>
        </div>
      </div>
      <div
        ref={clue}
        aria-hidden
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 font-mono text-[0.6875rem] font-medium tracking-[0.16em] whitespace-pre text-[#6E7276] max-md:top-[55%] md:top-[88%] md:left-[69%]"
      >
        {[...CLUE].map((letter, i) => (
          <i key={i} className="not-italic">
            {letter}
          </i>
        ))}
      </div>
    </main>
  );
}
