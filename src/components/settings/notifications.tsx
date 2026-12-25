import { PushLiveSwitch } from "@/components/settings/push";
import { RowCard, Row, RowMeta } from "@/components/settings/settings-ui";
import type { PreviewDay } from "@/features/notifications/planner";
import type { RecentNotification } from "@/features/notifications/queries";
import type { Channel } from "@/features/notifications/steps";
import { appConfig } from "@/config/app.config";
import { addDays, dayMonth, daysBetween, todayIn } from "@/lib/dates";

/**
 * Settings › Notifications (N.1, DECISIONS C139). Display only: the page reads the data and passes it in.
 * The Email row is in notifications-email.tsx (N.2, C141); the iPhone row has its switch since N.3 (C140).
 */

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function dayLabel(date: string, today: string): string {
  const diff = daysBetween(today, date);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return `${WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]} ${dayMonth(date)}`;
}

const CHANNEL_TAG: Record<Channel, string> = { email: "Email", push: "iPhone" };

/**
 * The two ways the hub reaches you. `email` is the Email row (N.2, C141, notifications-email.tsx). The
 * iPhone row carries the switch that makes the morning run's pushes real (N.3, C140): off, it only logs.
 */
export function ChannelRows({ email, push }: { email: React.ReactNode; push: { configured: boolean; switchedOn: boolean } }) {
  return (
    <RowCard>
      <Row
        label="iPhone pushes"
        hint={
          <>
            The day before or on the day, and once on the first day late.
            {!push.configured ? <span className="block">Nothing is pushed: pushes are not set up on the server yet.</span> : push.switchedOn ? null : <span className="block">Off: the hub notes what it would push, and sends nothing.</span>}
          </>
        }
        // Not set up: no switch, unless it was left on (then it can only be turned off).
        end={push.configured || push.switchedOn ? <PushLiveSwitch on={push.switchedOn} configured={push.configured} /> : <RowMeta tone="quiet">Not set up</RowMeta>}
      />
      {email}
    </RowCard>
  );
}

/**
 * The next 30 days as a line of day nodes (DESIGN.md: node-and-line), each with what would go out
 * that morning. Days with nothing are left out: nothing new, nothing sent.
 */
export function ComingUpLine({ days, today }: { days: PreviewDay[]; today: string }) {
  return (
    <ol className="relative flex flex-col gap-4 pt-1 pb-4">
      <span aria-hidden className="absolute top-3 bottom-6 left-[0.4rem] w-0.5 bg-border" />
      {days.map((day) => (
        <li key={day.date} className="relative flex gap-3.5">
          <span aria-hidden className={`relative mt-1 size-3 shrink-0 rounded-full border-2 border-card ${day.date === today ? "bg-primary" : "bg-quiet"}`} />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="font-mono text-[0.65625rem] tracking-[0.14em] text-label uppercase">{dayLabel(day.date, today)}</span>
            {day.messages.map((m) => (
              <div key={m.channel} className="flex min-w-0 flex-col gap-0.5">
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="shrink-0 font-mono text-[0.625rem] tracking-[0.12em] text-primary uppercase">{CHANNEL_TAG[m.channel]}</span>
                  <span className="line-clamp-2 min-w-0 text-[0.9375rem] font-semibold">{m.notices.length === 1 ? m.notices[0].title : `${m.notices.length} things`}</span>
                </span>
                {m.notices.length > 1 ? (
                  <ul className="flex flex-col pl-[3.4rem] text-[0.78125rem] text-muted-foreground">
                    {m.notices.map((n) => (
                      <li key={n.dedupeKey} className="line-clamp-2">
                        {n.title}
                      </li>
                    ))}
                  </ul>
                ) : m.channel === "push" ? (
                  <span className="line-clamp-2 pl-[3.4rem] text-[0.78125rem] text-muted-foreground">{m.notices[0].body}</span>
                ) : null}
              </div>
            ))}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** The next 30 days as a row of marks (board Sm), lit where something would go out; the list says it in words. */
export function MonthStrip({ days, today }: { days: PreviewDay[]; today: string }) {
  const lit = new Set(days.map((d) => d.date));
  return (
    <div aria-hidden className="flex gap-1 pt-1.5 pb-3.5">
      {Array.from({ length: 30 }, (_, i) => (
        <i key={i} className={`h-1.5 flex-1 rounded-full ${lit.has(addDays(today, i)) ? "bg-foreground" : "bg-[#23252A]"}`} />
      ))}
    </div>
  );
}

function StatusTag({ row }: { row: RecentNotification }) {
  switch (row.shown) {
    case "dry_run":
      // Written down while the channel was off.
      return <RowMeta tone="quiet">Not sent · was off</RowMeta>;
    case "pending":
      return <RowMeta tone="blue">Sending</RowMeta>;
    case "unknown":
      // Started more than 10 minutes ago and never finished: it may or may not have arrived.
      return <span className="shrink-0 font-mono text-[0.65625rem] tracking-[0.12em] text-status-soon uppercase">Unknown</span>;
    case "sent":
      return <RowMeta tone="ok">{row.channel === "push" ? "Accepted by push service" : "Sent"}</RowMeta>;
    case "failed":
      return <span className="shrink-0 font-mono text-[0.65625rem] tracking-[0.12em] text-status-overdue uppercase">Failed</span>;
  }
}

function RecentRow({ row }: { row: RecentNotification }) {
  const day = todayIn(appConfig.timeZone, row.sentAt ?? row.createdAt);
  return (
    <Row
      label={<span className="line-clamp-2">{row.title}</span>}
      hint={
        <>
          {CHANNEL_TAG[row.channel]} · {dayMonth(day)}
          {row.error ? <span className="block text-status-overdue">{row.error}</span> : null}
        </>
      }
      end={<StatusTag row={row} />}
    />
  );
}

/** How many rows show before the rest are tucked away (rarely looked at). */
const SHOWN = 5;

/** The last rows of the send log; beyond the first few they are tucked behind "Show all". */
export function RecentList({ rows }: { rows: RecentNotification[] }) {
  if (rows.length === 0) {
    return <p className="rounded-2xl border bg-card px-4 py-3.5 text-sm text-muted-foreground">Nothing yet. The daily check looks every morning around 7:30.</p>;
  }
  const rest = rows.slice(SHOWN);
  return (
    <RowCard>
      {rows.slice(0, SHOWN).map((r) => (
        <RecentRow key={r.id} row={r} />
      ))}
      {rest.length > 0 ? (
        <details className="group/r">
          <summary className="flex min-h-12 cursor-pointer list-none items-center text-sm font-medium text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring group-open/r:hidden [&::-webkit-details-marker]:hidden">
            Show {rest.length} more
          </summary>
          <div className="flex flex-col divide-y divide-raised">
            {rest.map((r) => (
              <RecentRow key={r.id} row={r} />
            ))}
          </div>
        </details>
      ) : null}
    </RowCard>
  );
}
