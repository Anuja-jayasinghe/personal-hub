import Link from "next/link";
import { ElectricityOverview } from "@/components/electricity/electricity-overview";
import { SwitchLiveButton } from "@/components/electricity/live-switch";
import { AddBothReadingsButton } from "@/components/electricity/popover-button";
import { EmptyState } from "@/components/shell/page-header";
import type { ElectricityBill, ElectricityMeter, ElectricityReading } from "@/db/schema";
import { lastChecked } from "@/features/electricity/last-checked";
import { computeLimits } from "@/features/electricity/limits";
import { limitInputFromUsage, limitRulesFromConfig } from "@/features/electricity/limits-input";
import type { LiveMeter } from "@/features/electricity/live";
import { unitsOf, type HubRules } from "@/features/settings/rules";
import { describeMeter } from "@/features/electricity/meter-data";
import { billPeriods } from "@/features/electricity/periods";
import { sortReadings, toReading, wholeUnits } from "@/features/electricity/usage";
import { toCents } from "@/lib/decimal";

/** "Read the meters": one button reads every active meter (C209). Nothing when there is none to read or the person may not. */
export function ReadMeters({ meters, readings, bills, rules, live, can, today, place }: { meters: ElectricityMeter[]; readings: ElectricityReading[]; bills: ElectricityBill[]; rules: HubRules; live: LiveMeter | null; can: { addReadings: boolean; switchLive?: boolean }; today: string; place: "header" | "page" }) {
  if (!can.addReadings || meters.length === 0) return null;
  return (
    <AddBothReadingsButton
      place={place}
      rules={limitRulesFromConfig(rules)}
      defaultDate={today}
      liveId={live?.meterId ?? null}
      askLive={can.switchLive}
      meters={meters.map((m) => {
        const { usage } = describeMeter({ bills: bills.filter((b) => b.meterId === m.id), readings: readings.filter((r) => r.meterId === m.id), today, cycleDays: rules.billingCycleDays });
        const newest = sortReadings(readings.filter((r) => r.meterId === m.id).map(toReading)).at(-1);
        return { id: m.id, name: m.name, lastValue: newest?.value ?? null, lastDate: newest?.date ?? null, used: limitInputFromUsage(m.id, usage).used };
      })}
    />
  );
}

/**
 * Everything on the Electricity page below the title, given the rows already loaded (C220): the drawn
 * meters, "Read the meters" and the history by bill month. `meters` are the active ones, or the archived
 * ones when `showArchived` is set.
 */
export function ElectricityBody({
  meters,
  archivedCount,
  readings,
  bills,
  live = null,
  rules,
  can = { addReadings: true, editReadings: true },
  today,
  showArchived,
  basePath = "/electricity",
}: {
  meters: ElectricityMeter[];
  archivedCount: number;
  readings: ElectricityReading[];
  bills: ElectricityBill[];
  /** The meter carrying the house (issue #69), among the active meters; null when not set. */
  live?: LiveMeter | null;
  /** What this person may do here (S.8, C114); owners can do all of it. `switchLive`: anyone who takes readings (C219). */
  can?: { addReadings: boolean; editReadings: boolean; switchLive?: boolean };
  /** The rules in force (Settings, C107). */
  rules: HubRules;
  today: string;
  showArchived: boolean;
  basePath?: string;
}) {
  const data = new Map(
    meters.map((m) => [
      m.id,
      describeMeter({
        bills: bills.filter((b) => b.meterId === m.id),
        readings: readings.filter((r) => r.meterId === m.id),
        today,
        cycleDays: rules.billingCycleDays,
      }),
    ]),
  );

  // The 120 / 180 rule (C82): worked out across the active meters; an archived meter is looked at on its own.
  const limitRules = limitRulesFromConfig(rules);
  const units = unitsOf(rules);
  const inputs = meters.map((m) => limitInputFromUsage(m.id, data.get(m.id)!.usage));
  const limits = computeLimits(inputs, limitRules);
  const limitFor = (id: string) =>
    showArchived ? computeLimits(inputs.filter((i) => i.id === id), limitRules).meters[0] : limits.meters.find((l) => l.id === id)!;
  const nameOf = (id: string) => meters.find((m) => m.id === id)?.name ?? "Meter";

  // The owner's quiet switch on each idle meter's instrument (C131): the same dialog as Settings › Meters.
  const liveMeter = live ? meters.find((m) => m.id === live.meterId) : undefined;
  const liveControlFor = (id: string) => {
    const target = meters.find((m) => m.id === id);
    if (!can.switchLive || showArchived || meters.length < 2 || !target || live?.meterId === id) return undefined;
    return (
      <SwitchLiveButton
        wire
        target={{ id: target.id, name: target.name }}
        current={liveMeter ? { id: liveMeter.id, name: liveMeter.name } : null}
        since={live?.since ?? null}
        today={today}
      />
    );
  };

  // When each meter was last read by a person (2b.4).
  const checks = new Map(meters.map((m) => [m.id, lastChecked(data.get(m.id)!.readingRows[0]?.date ?? null, today, rules.checkEveryDays)]));

  // Old data by bill month (C230). Only dates, readings and units reach the browser: no money.
  const periods = billPeriods(
    meters.map((m) => ({
      id: m.id,
      bills: bills
        .filter((b) => b.meterId === m.id)
        .map((b) => ({ billDate: b.billDate, readingDate: b.readingDate, currentReading: wholeUnits(toCents(b.currentReading)), units: toCents(b.units), createdAt: b.createdAt })),
      readings: readings.filter((r) => r.meterId === m.id).map(toReading),
    })),
    today,
  );

  // The live meter first, as on Home: the phone shows one and the edge of the next.
  const ordered = [...meters].sort((a, b) => Number(live?.meterId === b.id) - Number(live?.meterId === a.id));

  return (
    <>
      {meters.length === 0 ? (
        <EmptyState
          title={showArchived ? "No archived meters" : "No meters yet"}
          hint={showArchived ? "Meters you archive show up here with their history." : "Add your meters in Settings › Meters and rules, the last bill in Bills, then read the meters here."}
        />
      ) : (
        <ElectricityOverview
          meters={ordered}
          periods={periods}
          data={data}
          limits={showArchived ? { ...limits, advice: null, meters: meters.map((m) => limitFor(m.id)) } : limits}
          units={units}
          nameOf={nameOf}
          checks={checks}
          live={showArchived ? null : live}
          liveControlFor={liveControlFor}
          cycleDays={rules.billingCycleDays}
          nearUnits={rules.nearUnits}
          action={showArchived ? null : <ReadMeters place="page" meters={meters} readings={readings} bills={bills} rules={rules} live={live} can={can} today={today} />}
          today={today}
          canEdit={can.editReadings}
        />
      )}

      {showArchived ? (
        <Link href={basePath} className="text-sm underline-offset-2 hover:underline">
          ← Back to active meters
        </Link>
      ) : archivedCount > 0 ? (
          <Link href={`${basePath}?archived=1`} className="self-start text-sm text-muted-foreground underline-offset-2 hover:underline">
            Archived meters ({archivedCount})
          </Link>
      ) : null}
    </>
  );
}
