"use client";

import Link from "next/link";
import { useState } from "react";
import { getIcon } from "@/components/shell/icons";
import type { ReminderLevel } from "@/features/reminders/engine";
import type { StripDay } from "@/features/reminders/strip";
import { formatDate } from "@/lib/format";
import styles from "./reminders-view.module.css";

export type ReminderRow = {
  id: string;
  title: string;
  href: string;
  /** What it is and its date: "insurance · 31 Dec 2026". */
  meta: string;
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

/**
 * Reminders (board Rm-n, C308 to C312): a three-week strip of days above grouped lists, grey and white
 * with red only for what is late. Pointing at or focusing a day lights its reminders, and the other way
 * round; a tap on a day holds its reminders lit until it is tapped again.
 */
export function RemindersView({ days, late, groups }: { days: StripDay[]; late: number; groups: ReminderGroup[] }) {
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
    <div className="flex flex-col gap-5">
      <section aria-label="The next three weeks" className="flex flex-col gap-3.5 rounded-3xl border bg-card p-4">
        <p className="flex flex-wrap items-baseline gap-x-2.5">
          <span className="font-mono text-[34px] leading-none font-medium">{total}</span>
          <span className="text-[13px] text-muted-foreground">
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
            className={`flex min-h-7 items-center gap-2 self-start rounded-full border px-3 font-mono text-[10.5px] font-medium tracking-[0.09em] text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11 ${hot === "late" ? "bg-raised" : ""}`}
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
            const size = d.due === 0 ? (i === 0 ? "size-3" : "size-1.5") : d.due === 1 ? "size-3" : "size-[15px]";
            const ink = on ? "text-foreground" : "text-label";
            const body = (
              <>
                <span aria-hidden className={`font-mono text-[11px] ${ink}`}>{d.weekday}</span>
                <span aria-hidden className={`font-mono text-[11px] ${ink}`}>{d.n}</span>
                <span aria-hidden className="relative flex h-[22px] w-full items-center justify-center">
                  <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-raised" />
                  <span className={`relative flex transition-transform motion-reduce:transition-none ${on ? "scale-125" : ""}`}>
                    <span style={{ "--i": i } as React.CSSProperties} className={`rounded-full ${colour} ${size} ${i === 0 ? styles.today : styles.dot}`} />
                  </span>
                </span>
                <span aria-hidden className="h-3 font-mono text-[10px] leading-none text-muted-foreground">{d.due > 0 ? d.due : ""}</span>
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
              <section key={g.level} aria-labelledby={`g-${g.level}`} className="flex min-w-0 flex-col gap-2">
                <h2 id={`g-${g.level}`} className={`flex items-center justify-between border-b pb-2 text-[15px] font-semibold ${g.level === "overdue" ? "text-status-overdue" : ""}`}>
                  <span>{g.title}</span>
                  <span className="font-mono text-xs font-normal text-muted-foreground tabular-nums">{g.rows.length}</span>
                </h2>
                <ul className="flex flex-col divide-y rounded-[18px] border bg-card px-4">
                  {g.rows.map((r) => {
                    const Icon = getIcon(r.icon);
                    const key = keyOf(r.daysUntil);
                    return (
                      <li key={r.id}>
                        <Link href={r.href} {...linked(key)} className={`-mx-2 flex min-h-14 items-center gap-3 rounded-[10px] px-2 py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring ${hot === key ? "bg-raised/60" : ""}`}>
                          <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${lamp[r.level]} ${r.level === "overdue" ? styles.late : ""}`} />
                          <Icon aria-hidden className="size-[18px] shrink-0 text-muted-foreground" />
                          <span className="min-w-0 flex-1">
                            <span className="line-clamp-2 text-[14.5px] leading-snug font-semibold">{r.title}</span>
                            <span className="line-clamp-2 font-mono text-[11px] text-muted-foreground uppercase">{r.meta}</span>
                          </span>
                          <span className={`shrink-0 font-mono text-[10.5px] font-medium tracking-[0.09em] uppercase ${r.level === "overdue" ? "text-status-overdue" : ""}`}>{r.when}</span>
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
    </div>
  );
}
