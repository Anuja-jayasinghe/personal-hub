"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { reducedMotion } from "@/components/brand/frames";
import { getIcon } from "@/components/shell/icons";
import type { ReminderLevel } from "@/features/reminders/engine";
import { leftSince, rowKey } from "@/features/reminders/left";
import type { ReminderGroup } from "@/features/reminders/rows";

/** What was last shown, in this tab only and never saved: whose it was, and the list. */
let last: { who: string; groups: ReminderGroup[] } | null = null;

/**
 * The slide-away of what is done (C311). It was done on its own page, so the next time the card opens the list is first
 * drawn as it was and the rows that have gone slide out. `complete` is false when a source failed to load: its rows
 * are missing, not done.
 */
function useLeaving(groups: ReminderGroup[], who: string, complete: boolean) {
  const [leaving, setLeaving] = useState<{ to: ReminderGroup[]; from: ReminderGroup[]; gone: Set<string> } | null>(null);
  useLayoutEffect(() => {
    if (!complete) return;
    const before = last;
    last = { who, groups };
    // Another person, or signing in from the demo: nothing of theirs has been done.
    if (!before || before.who !== who || reducedMotion()) return;
    const gone = leftSince(before, { groups });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- what was shown before is only known in the browser
    if (gone.size) setLeaving({ to: groups, from: before.groups, gone });
  }, [who, groups, complete]);

  const live = leaving?.to === groups ? leaving : null;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!live || !root) return;
    const running: Animation[] = [];
    const run = (el: HTMLElement, frames: Keyframe[], timing: KeyframeAnimationOptions) => {
      const animation = el.animate(frames, { fill: "forwards", ...timing });
      running.push(animation);
      return animation.finished;
    };
    const shut = (el: HTMLElement) => {
      el.style.overflow = "hidden";
      return run(el, [{ height: `${el.offsetHeight}px` }, { height: "0px", minHeight: "0px" }], { duration: 260, easing: "cubic-bezier(.3,.7,.2,1)" });
    };
    const rows = [...root.querySelectorAll<HTMLElement>("[data-leaving]")];
    Promise.all(
      rows.map(async (row) => {
        row.style.pointerEvents = "none";
        await run(row, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(28px)" }], { duration: 280, delay: 350, easing: "ease-in" });
        const group = row.closest<HTMLElement>("section");
        // A group with nothing left closes whole; otherwise only the row does.
        if (group && !group.querySelector("li:not([data-leaving])")) return;
        await shut(row);
      }),
    )
      .then(() => Promise.all([...root.querySelectorAll<HTMLElement>("section")].filter((group) => !group.querySelector("li:not([data-leaving])")).map(shut)))
      .then(() => setLeaving(null))
      .catch(() => {}); // Cancelled: the card was closed part way through.
    return () => running.forEach((animation) => animation.cancel());
  }, [live]);

  return { ref, shown: live?.from ?? groups, gone: live?.gone };
}

/** The colours of Home's Next up: red for late, orange within a week, quiet after that. */
const TEXT: Record<ReminderLevel, string> = { overdue: "text-status-overdue", today: "text-status-soon", soon: "text-status-soon", upcoming: "text-muted-foreground" };

/** What is due, as the bell's card lists it (C461): a row opens the thing itself. */
export function DueList({ groups: current, who, complete, days, close }: { groups: ReminderGroup[]; who: string; complete: boolean; days: number; close: () => void }) {
  const { ref, shown, gone } = useLeaving(current, who, complete);
  return (
    <div ref={ref}>
      {shown.map((g) => (
        <section key={g.level} aria-labelledby={`due-${g.level}`}>
          <h2 id={`due-${g.level}`} className={`px-2 pt-2.5 pb-0.5 text-xs ${g.level === "overdue" ? TEXT.overdue : "text-muted-foreground"}`}>
            {g.title}
          </h2>
          <ul className="divide-y divide-foreground/10">
            {g.rows.map((r) => {
              const Icon = getIcon(r.icon);
              return (
                <li key={rowKey(r)} data-leaving={gone?.has(rowKey(r)) ? "" : undefined}>
                  <Link href={r.href} onClick={close} className="flex min-h-[3.1rem] items-center gap-3 rounded-xl px-2 py-1.5 outline-none hover:bg-foreground/[0.07] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-foreground/10">
                    <Icon aria-hidden className={`size-[1.15rem] shrink-0 ${TEXT[r.level]}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm leading-snug font-semibold break-words">{r.title}</span>
                      <span className="block font-mono text-[0.6875rem] text-muted-foreground">{r.meta}</span>
                    </span>
                    <span className={`shrink-0 font-mono text-xs ${TEXT[r.level]}`}>{r.when}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {shown.length === 0 && complete ? <p className="px-2 py-5 text-sm text-muted-foreground">Nothing is late or due in the next {days} days.</p> : null}
    </div>
  );
}
