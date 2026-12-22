import { Suspense } from "react";
import { ChannelRows, ComingUpLine, RecentList } from "@/components/settings/notifications";
import { EmailRow } from "@/components/settings/notifications-email";
import { SettingsSection } from "@/components/settings/settings-ui";
import { Skeleton } from "@/components/ui/skeleton";
import { appConfig } from "@/config/app.config";
import { getEmailStatus } from "@/features/notifications/email-settings";
import { getComingUp, getNotificationRunHealth, getPushSetup, listRecentNotifications } from "@/features/notifications/queries";

async function ComingUp() {
  const { today, days, failedSources } = await getComingUp();
  const nextPush = days.find((day) => day.messages.some((message) => message.channel === "push"));
  return (
    <SettingsSection
      label="Upcoming notification forecast"
      note={failedSources.length > 0 ? `Could not read ${failedSources.join(", ")}; what they would send is missing.` : "If nothing is paid, renewed or added in the meantime."}
    >
      <p className="text-sm text-muted-foreground">
        {nextPush ? `Next eligible push: ${nextPush.date}.` : "No push is forecast in the next 30 days."}
      </p>
      <ComingUpLine days={days} today={today} />
    </SettingsSection>
  );
}

async function DailyCheck() {
  const { last, lastClean, hoursSince } = await getNotificationRunHealth();
  const format = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium", timeStyle: "short", timeZone: appConfig.timeZone,
  });
  const status = last?.report.status;
  const summary = !last ? "Waiting for the first recorded production check."
    : hoursSince !== null && hoursSince > 26 ? "The daily check is overdue."
    : status === "running" ? (hoursSince !== null && hoursSince > 0.25 ? "The latest check did not finish." : "Checking for reminders.")
    : status === "failed" ? "The latest check failed."
    : status === "partial" ? "The latest check finished with errors."
    : "The latest check completed.";

  return (
    <SettingsSection label="Daily reminder check" note={`Runs around 7:30–8:29 am in Colombo. Times below use ${appConfig.timeZone}.`}>
      <div className="space-y-1 rounded-2xl border bg-card p-4 text-sm">
        <p className="font-medium">{summary}</p>
        {last ? <p>Last started: {format.format(last.at)}</p> : null}
        <p>Last successful check: {lastClean ? format.format(lastClean) : "None recorded yet"}</p>
        {last?.report.pushMessages !== undefined ? (
          <p className="text-muted-foreground">
            {last.report.pushLive ? "Push was on." : "Push was in dry run mode."}{" "}
            {last.report.pushMessages === 0 ? "No new push messages were logged." : `${last.report.pushMessages} push message(s) logged across all recipients.`}
          </p>
        ) : null}
        {last?.report.emailMessages !== undefined ? (
          <p className="text-muted-foreground">
            {last.report.emailLive ? "Email was on." : "Email was in dry run mode."}{" "}
            {last.report.emailMessages === 0 ? "No new email messages were logged." : `${last.report.emailMessages} email message(s) logged across all recipients.`}
          </p>
        ) : null}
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
    <>
      <SettingsSection label="The hub: channels">
        <Suspense fallback={<Skeleton className="h-28 rounded-2xl" />}>
          <Channels />
        </Suspense>
      </SettingsSection>
      <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
        <ComingUp />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-32 rounded-2xl" />}>
        <DailyCheck />
      </Suspense>
      <SettingsSection label="Recent delivery attempts" note="A push marked accepted reached the push service. Your iPhone controls whether it appears.">
        <Suspense fallback={<Skeleton className="h-40 rounded-2xl" />}>
          <Recent />
        </Suspense>
      </SettingsSection>
    </>
  );
}
