import { ChevronDown } from "lucide-react";
import { Suspense } from "react";
import { ChannelRows, ComingUpLine, MonthStrip, RecentList } from "@/components/settings/notifications";
import { EmailRow } from "@/components/settings/notifications-email";
import { SettingsColumn, SettingsColumns, SettingsSection, Settle } from "@/components/settings/settings-ui";
import { Skeleton } from "@/components/ui/skeleton";
import { appConfig } from "@/config/app.config";
import { getEmailStatus } from "@/features/notifications/email-settings";
import { getComingUp, getNotificationRunHealth, getPushSetup, listRecentNotifications } from "@/features/notifications/queries";
import { dayMonth, dayMonthIn, todayIn } from "@/lib/dates";
import { todayInAppTz } from "@/lib/format";

async function ComingUp() {
  const [{ today, days, failedSources }, push] = await Promise.all([getComingUp(), getPushSetup()]);
  const nextPush = days.find((day) => day.messages.some((message) => message.channel === "push"))?.date;
  const when = nextPush === today ? "today" : nextPush && dayMonth(nextPush);
  const silent = !push.configured ? "it will not be sent, because pushes are not set up yet" : "it will not be sent while iPhone pushes are off";
  return (
    <SettingsSection
      label="Coming up"
      note={failedSources.length > 0 ? `Could not read ${failedSources.join(", ")}; what they would send is missing.` : "If nothing is paid, renewed or added in the meantime."}
    >
      <div className="rounded-2xl border bg-card px-4">
        <p className="flex min-h-14 items-center text-[0.8125rem] text-muted-foreground">
          {!when ? "No push in the next 30 days." : push.configured && push.switchedOn ? `Next push: ${when}.` : `Next push: ${when}, but ${silent}.`}
        </p>
        <MonthStrip days={days} today={today} />
        {days.length > 0 ? (
          <details className="group border-t border-raised">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
              Day by day
              <ChevronDown aria-hidden className="size-4 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" />
            </summary>
            <ComingUpLine days={days} today={today} />
          </details>
        ) : null}
      </div>
    </SettingsSection>
  );
}

/** What the last check wrote on a channel, for everyone together. Written down is not the same as delivered. */
function channelNote(live: boolean | undefined, messages: number): string {
  const what = messages === 0 ? "nothing new" : `${messages} ${messages === 1 ? "message" : "messages"} for everyone`;
  return `${live ? "on" : "off"} · ${what}${!live && messages > 0 ? ", not sent" : ""}`;
}

function Line({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 py-1.5 text-[0.84375rem]">
      <span>{label}</span>
      {value ? <span className="text-right font-mono text-xs">{value}</span> : null}
    </div>
  );
}

async function DailyCheck() {
  const { last, lastClean, hoursSince } = await getNotificationRunHealth();
  const today = todayInAppTz();
  const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: appConfig.timeZone });
  const at = (d: Date) => `${dayMonthIn(todayIn(appConfig.timeZone, d), today)} ${clock.format(d)}`;
  const status = last?.report.status;
  const summary = !last ? "The first check has not run yet."
    : hoursSince !== null && hoursSince > 26 ? "The daily check is overdue."
    : status === "running" ? (hoursSince !== null && hoursSince > 0.25 ? "The latest check did not finish." : "Checking for reminders.")
    : status === "failed" ? "The latest check failed."
    : status === "partial" ? "The latest check finished with errors."
    : "The latest check completed.";

  return (
    <SettingsSection label="Daily check" note="Runs around 7:30 to 8:29 am in Colombo.">
      <div className="flex flex-col divide-y divide-raised rounded-2xl border bg-card px-4">
        <Line label={summary} />
        {last ? <Line label="Last started" value={at(last.at)} /> : null}
        <Line label="Last one without errors" value={lastClean ? at(lastClean) : "none yet"} />
        {last?.report.pushMessages !== undefined ? <Line label="Push" value={channelNote(last.report.pushLive, last.report.pushMessages)} /> : null}
        {last?.report.emailMessages !== undefined ? <Line label="Email" value={channelNote(last.report.emailLive, last.report.emailMessages)} /> : null}
      </div>
    </SettingsSection>
  );
}

async function Channels() {
  const [{ configured, switchedOn }, email] = await Promise.all([getPushSetup(), getEmailStatus()]);
  return <ChannelRows email={<EmailRow status={email} />} push={{ configured, switchedOn }} />;
}

async function Recent() {
  return <RecentList rows={await listRecentNotifications(20)} />;
}

/**
 * The owner's extras on Notifications (C317): the hub's channel switches, what is coming, the daily
 * check and what was sent. The page renders this for owners only, and each query checks that itself.
 */
export function HubNotifications() {
  return (
    <SettingsColumns>
      <SettingsColumn>
        <SettingsSection label="What the hub sends">
          <Suspense fallback={<Skeleton className="h-28 rounded-2xl" />}>
            <Settle>
              <Channels />
            </Settle>
          </Suspense>
        </SettingsSection>
        <Suspense fallback={<Skeleton className="h-32 rounded-2xl" />}>
          <Settle>
            <DailyCheck />
          </Settle>
        </Suspense>
      </SettingsColumn>
      <SettingsColumn second>
        <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
          <Settle>
            <ComingUp />
          </Settle>
        </Suspense>
        <SettingsSection label="Recently sent" note="Accepted means the push service took it. Your iPhone decides whether it shows.">
          <Suspense fallback={<Skeleton className="h-40 rounded-2xl" />}>
            <Settle>
              <Recent />
            </Settle>
          </Suspense>
        </SettingsSection>
      </SettingsColumn>
    </SettingsColumns>
  );
}
