import { AddBothReadingsButton } from "@/components/electricity/popover-button";
import { AreaGlances } from "@/components/home/area-glances";
import { ElectricitySummary } from "@/components/home/electricity-summary";
import { HomeHero } from "@/components/home/home-hero";
import { NeedsPanel } from "@/components/home/needs-panel";
import { NextDaysLine } from "@/components/home/next-days-line";
import { SetupCard } from "@/components/home/setup-card";
import { HeaderAccount, PhoneMark } from "@/components/shell/page-header";
import { dayStamp, greetingLine } from "@/features/home/home";
import { WINDOW_DAYS, type HomeData } from "@/features/home/load";

/**
 * Home (issue #218, C157): a short daily summary, then electricity and its paired-reading action first.
 * Needs attention and section rollups follow. The 30-day line appears only when there is no urgent list,
 * so the same due records are not repeated in two visualizations.
 * Every part is optional: a person who may not see Electricity gets no electricity card, an area they may not
 * see gets no glance, and an empty section is left out. Pure markup: `loadHome()` did the reading.
 */
export function HomeView({ data: h }: { data: HomeData }) {
  const hasNeeds = h.needs.length > 0;
  const hasDays = h.days.length > 0;
  const electricity = h.settingUp ? (
    <SetupCard steps={h.steps} />
  ) : h.meters.length > 0 ? (
    <ElectricitySummary snapshot={h.snap} action={h.canRead ? <AddBothReadingsButton meters={h.entries} defaultDate={h.today} compact /> : undefined} />
  ) : null;
  const hasAreas = h.areas.length > 0;

  const line = !hasNeeds && hasDays ? <NextDaysLine days={h.days} windowDays={WINDOW_DAYS} /> : null;

  return (
    <div className="mx-auto flex w-full max-w-[1560px] flex-col gap-5 md:gap-6">
      <header className="flex items-center gap-3">
        <PhoneMark />
        <p className="min-w-0 flex-1 font-mono text-xs font-medium tracking-[0.08em] text-muted-foreground uppercase">
          {dayStamp(h.today)}
        </p>
        <HeaderAccount />
      </header>

      <HomeHero greeting={greetingLine(h.hour, h.firstName)} brief={h.brief} />

      {electricity}
      {hasNeeds ? <NeedsPanel needs={h.needs} /> : null}
      {hasAreas ? <AreaGlances areas={h.areas} windowDays={WINDOW_DAYS} className="grid content-start gap-0 lg:grid-cols-3 lg:gap-x-5" /> : null}
      {line}

      {h.failedSources.length > 0 ? (
        <p role="alert" className="text-sm text-destructive">
          Couldn&apos;t load reminders from: {h.failedSources.join(", ")}.
        </p>
      ) : null}
    </div>
  );
}
