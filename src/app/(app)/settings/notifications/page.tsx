import type { Metadata } from "next";
import { Suspense } from "react";
import { OwnerOnly } from "@/components/settings/owner-only";
import { ChannelRows, ComingUpLine, RecentList } from "@/components/settings/notifications";
import { EmailRow } from "@/components/settings/notifications-email";
import { ThisDevice } from "@/components/settings/push";
import { SettingsColumn, SettingsColumns, SettingsSection } from "@/components/settings/settings-ui";
import { PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getEmailStatus } from "@/features/notifications/email-settings";
import { getComingUp, getNotificationRunHealth, getPushSetup, listRecentNotifications } from "@/features/notifications/queries";

import { appConfig } from "@/config/app.config";

export const metadata: Metadata = { title: "Notifications" };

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

/** Left out while push is not set up on the server: the iPhone row above already says so. Its heading names the device. */
async function Device() {
  const setup = await getPushSetup();
  return setup.configured ? <ThisDevice setup={setup} /> : null;
}

async function Recent() {
  return <RecentList rows={await listRecentNotifications(20)} />;
}

/**
 * Settings › Notifications (N.1, DECISIONS C139; N.2, C141; N.3, C140; board HSettingsMore). The hub
 * writes only when something is new: a plan-ahead email, an act-now iPhone push, one push on the first
 * day overdue. Each channel's row has its switch; until it is set up and switched on, the daily run logs
 * what it would send ("not sent"). iPhone push is also turned on per device under "This iPhone".
 * Owner only: the page checks it itself (OwnerOnly) and so do its queries, as well as the Settings layout.
 */
export default function NotificationsPage() {
  // Owner only on its own, not just through the Settings layout (a partial request can skip it).
  return (
    <OwnerOnly>
      <>
        <PageHeader title="Notifications" parent={{ href: "/settings", label: "Settings" }} />

        <SettingsColumns>
          <SettingsColumn>
            <Suspense fallback={<Skeleton className="h-32 rounded-2xl" />}>
              <DailyCheck />
            </Suspense>
            <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
              <ComingUp />
            </Suspense>
          </SettingsColumn>

          <SettingsColumn>
            <SettingsSection label="Where to tell you">
              <Suspense fallback={<Skeleton className="h-28 rounded-2xl" />}>
                <Channels />
              </Suspense>
            </SettingsSection>

            <Suspense fallback={<Skeleton className="h-36 rounded-2xl" />}>
              <Device />
            </Suspense>

            <SettingsSection label="Recent delivery attempts" note="A push marked accepted reached the push service. Your iPhone controls whether it appears.">
              <Suspense fallback={<Skeleton className="h-40 rounded-2xl" />}>
                <Recent />
              </Suspense>
            </SettingsSection>
          </SettingsColumn>
        </SettingsColumns>
      </>
    </OwnerOnly>
  );
}
