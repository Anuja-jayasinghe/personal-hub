"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { reducedMotion } from "@/components/brand/frames";
import { getIcon } from "@/components/shell/icons";
import type { ReminderLevel } from "@/features/reminders/engine";
import { leftSince, rowKey } from "@/features/reminders/left";
import type { StripDay } from "@/features/reminders/strip";
import { formatDate } from "@/lib/format";
import styles from "./reminders-view.module.css";

export type ReminderRow = {
  id: string;
  title: string;
  href: string;
  /** Where it comes from and its date: "Vehicles · 31 Dec". */
  meta: string;
  /** "LKR 1,150.00", shown after `meta` where there is room. */
  amount: string | null;
  /** How soon, in words: "2 days late", "Today", "In 3 days". */
  when: string;
  icon: string;
  level: ReminderLevel;
  daysUntil: number;
};

export type ReminderGroup = { level: ReminderLevel; title: string; rows: ReminderRow[] };

/** What links a dot to its reminders: the day it is due, or "late". */
const keyOf = (daysUntil: number) => (daysUntil < 0 ? "late" : String(daysUntil));

const lamp: Record<ReminderLevel, string> = { overdue: "bg-status-overdue", today: "bg-foreground", soon: "bg-foreground", upcoming: "bg-label" };

type Shown = { days: StripDay[]; late: number; groups: ReminderGroup[] };

/** What was last shown, in this tab only and never saved: whose page it was, and the page. */
let last: (Shown & { who: string }) | null = null;

/**
 * The slide-away of a reminder that is done (C311, board Rm-n). It was done on its own page, so on coming
 * back the list is first drawn as it was, the rows that have gone slide out, and then the numbers follow.
 * `complete` is false when a source failed to load: its rows are missing, not done.
 */
function useLeaving(current: Shown, who: string, complete: boolean) {
  const [leaving, setLeaving] = useState<{ to: ReminderGroup[]; from: Shown; gone: Set<string> } | null>(null);
  const { days, late, groups } = current;
  useLayoutEffect(() => {
    if (!complete) return;
    const before = last;
    last = { who, days, late, groups };
    // Another person, or signing in from the demo: nothing of theirs has been done.
    if (!before || before.who !== who || reducedMotion()) return;
    const gone = leftSince(before, { groups });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- what was shown before is only known in the browser
    if (gone.size) setLeaving({ to: groups, from: before, gone });
  }, [who, days, late, groups, complete]);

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
    const shut = (el: HTMLElement, ms: number, extra: Keyframe = {}) => {
      el.style.overflow = "hidden";
      return run(el, [{ height: `${el.offsetHeight}px` }, { height: "0px", minHeight: "0px", ...extra }], { duration: ms, easing: "cubic-bezier(.3,.7,.2,1)" });
    };
    const rows = [...root.querySelectorAll<HTMLElement>("[data-leaving]")];
    Promise.all(
      rows.map(async (row) => {
        row.style.pointerEvents = "none";
        await run(row, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(28px)" }], { duration: 280, delay: 350, easing: "ease-in" });
        const group = row.closest<HTMLElement>("section");
        // A group with nothing left closes whole; otherwise only the row does.
        if (group && !group.querySelector("li:not([data-leaving])")) return;
        await shut(row, 260);
      }),
    )
      .then(() =>
        Promise.all(
          [...root.querySelectorAll<HTMLElement>("section[data-group]")]
            .filter((group) => !group.querySelector("li:not([data-leaving])"))
            .map((group) => shut(group, 320, { opacity: 0, marginBottom: "-20px" })),
        ),
      )
      .then(() => setLeaving(null))
      .catch(() => {}); // Cancelled: the page was left part way through.
    return () => running.forEach((animation) => animation.cancel());
  }, [live]);

  return { ref, shown: live?.from ?? current, gone: live?.gone };
}

/**
 * Reminders (board Rm-n, C308 to C312): a three-week strip of days above grouped lists, grey and white
 * with red only for what is late. Pointing at or focusing a day lights its reminders, and the other way
 * round; a tap on a day holds its reminders lit until it is tapped again.
 */
export function RemindersView({ who, complete, empty, ...current }: Shown & { who: string; complete: boolean; empty: React.ReactNode }) {
  const { ref, shown, gone } = useLeaving(current, who, complete);
  const { days, late, groups } = shown;
  // What a tap holds lit, and what the pointer or keyboard is on just now (which wins while it lasts).
  const [pinned, setPinned] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const hot = hover ?? pinned;
  const toggle = (key: string) => setPinned((current) => (current === key ? null : key));
  const total = days.reduce((s, d) => s + d.due, 0) + late;
  const linked = (key: string) => ({
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType !== "touch") setHover(key);
    },
    onPointerLeave: (e: React.PointerEvent) => {
      if (e.pointerType !== "touch") setHover(null);
    },
    // Keyboard focus only: a tap also focuses in some browsers, and must stay a toggle.
    onFocus: (e: React.FocusEvent) => {
      if (e.currentTarget.matches(":focus-visible")) setHover(key);
    },
    onBlur: () => setHover(null),
  });

  return (
    <div ref={ref} className="flex flex-col gap-5">
      <section aria-label="The next three weeks" className="flex flex-col gap-3.5 rounded-3xl border bg-card p-4">
        <p className="flex flex-wrap items-baseline gap-x-2.5">
          <span className="font-mono text-[2.125rem] leading-none font-medium">{total}</span>
          <span className="text-[0.8125rem] text-muted-foreground">
            {total === 1 ? "thing" : "things"} in the next 3 weeks
            {late > 0 ? <span className="text-status-overdue"> · {late} late</span> : null}
          </span>
        </p>
        {late > 0 ? (
          <button
            type="button"
            {...linked("late")}
            aria-pressed={pinned === "late"}
            onClick={() => toggle("late")}
            className={`flex min-h-7 items-center gap-2 self-start rounded-full border px-3 font-mono text-[0.65625rem] font-medium tracking-[0.09em] text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11 ${hot === "late" ? "bg-raised" : ""}`}
          >
            <span aria-hidden className={`size-1.5 rounded-full bg-status-overdue ${styles.late}`} />
            {late} LATE
          </button>
        ) : null}
        <ol className="grid grid-cols-7 gap-y-2.5 md:grid-cols-21">
          {days.map((d, i) => {
            const key = String(i);
            const on = hot === key;
            const colour = d.due === 0 ? (i === 0 ? "bg-label" : "bg-raised") : i === 0 ? "bg-label" : i <= 7 ? "bg-foreground" : "bg-label";
            const size = d.due === 0 ? (i === 0 ? "size-3" : "size-1.5") : d.due === 1 ? "size-3" : "size-[0.9375rem]";
            const ink = on ? "text-foreground" : "text-label";
            const body = (
              <>
                <span aria-hidden className={`font-mono text-[0.6875rem] ${ink}`}>{d.weekday}</span>
                <span aria-hidden className={`font-mono text-[0.6875rem] ${ink}`}>{d.n}</span>
                <span aria-hidden className="relative flex h-[1.375rem] w-full items-center justify-center">
                  <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-raised" />
                  <span className={`relative flex transition-transform motion-reduce:transition-none ${on ? "scale-125" : ""}`}>
                    <span style={{ "--i": i } as React.CSSProperties} className={`rounded-full ${colour} ${size} ${i === 0 ? styles.today : styles.dot}`} />
                  </span>
                </span>
                <span aria-hidden className="h-3 font-mono text-[0.625rem] leading-none text-muted-foreground">{d.due > 0 ? d.due : ""}</span>
              </>
            );
            const label = `${formatDate(d.date)}: ${d.due === 0 ? "nothing due" : `${d.due} due`}`;
            return (
              <li key={d.date} aria-label={d.due === 0 ? label : undefined}>
                {d.due > 0 ? (
                  <button type="button" aria-label={label} {...linked(key)} aria-pressed={pinned === key} onClick={() => toggle(key)} className="flex min-h-11 w-full flex-col items-center gap-1 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    {body}
                  </button>
                ) : (
                  <span className="flex flex-col items-center gap-1">{body}</span>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {groups.length > 0 ? (
        // The groups sit side by side when there is room, so the page uses its width (issue #159).
        <div className="@container">
          <div className="grid items-start gap-x-6 gap-y-5 @4xl:grid-cols-2">
            {groups.map((g) => (
              <section key={g.level} data-group aria-labelledby={`g-${g.level}`} className="flex min-w-0 flex-col gap-2">
                <h2 id={`g-${g.level}`} className={`flex items-center justify-between border-b pb-2 text-[0.9375rem] font-semibold ${g.level === "overdue" ? "text-status-overdue" : ""}`}>
                  <span>{g.title}</span>
                  <span className="font-mono text-xs font-normal text-muted-foreground tabular-nums">{g.rows.length}</span>
                </h2>
                <ul className="flex flex-col divide-y rounded-[1.125rem] border bg-card px-4">
                  {g.rows.map((r) => {
                    const Icon = getIcon(r.icon);
                    const key = keyOf(r.daysUntil);
                    return (
                      <li key={rowKey(r)} data-leaving={gone?.has(rowKey(r)) ? "" : undefined}>
                        <Link href={r.href} {...linked(key)} className={`-mx-2 flex min-h-14 items-center gap-3 rounded-[0.625rem] px-2 py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring ${hot === key ? "bg-raised/60" : ""}`}>
                          <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${lamp[r.level]} ${r.level === "overdue" ? styles.late : ""}`} />
                          <Icon aria-hidden className="size-[1.125rem] shrink-0 text-muted-foreground" />
                          <span className="min-w-0 flex-1">
                            <span className="block text-[0.90625rem] leading-snug font-semibold break-words">{r.title}</span>
                            <span className="line-clamp-2 font-mono text-[0.6875rem] text-muted-foreground uppercase">
                              {r.meta}
                              {r.amount ? <span className="max-md:hidden"> · {r.amount}</span> : null}
                            </span>
                          </span>
                          <span className={`shrink-0 font-mono text-[0.65625rem] font-medium tracking-[0.09em] uppercase ${r.level === "overdue" ? "text-status-overdue" : r.level === "upcoming" ? "text-muted-foreground" : ""}`}>{r.when}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        </div>
      ) : null}
      {groups.length === 0 ? empty : null}
    </div>
  );
}
