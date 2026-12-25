import type { Metadata } from "next";
import { Suspense } from "react";
import { OwnerOnly } from "@/components/settings/owner-only";
import { SlabRules } from "@/components/settings/rules-forms";
import { MeterList } from "@/components/settings/meter-list";
import { SettingsPageHeader } from "@/components/settings/settings-header";
import { Skeleton } from "@/components/ui/skeleton";
import { currentLive } from "@/features/electricity/live";
import { listLiveSwitches, listMeters } from "@/features/electricity/queries";
import { getRules } from "@/features/settings/queries";
import { todayInAppTz } from "@/lib/format";

export const metadata: Metadata = { title: "Meters and rules" };

async function Meters() {
  const [active, archived, switches] = await Promise.all([listMeters(false), listMeters(true), listLiveSwitches()]);
  const live = currentLive(switches, active.map((m) => m.id));
  return <MeterList meters={active} archived={archived} live={live} today={todayInAppTz()} />;
}

async function MetersAndRules() {
  return (
    <SlabRules
      rules={await getRules()}
      meters={
        <Suspense fallback={<Skeleton className="h-28 rounded-2xl" />}>
          <Meters />
        </Suspense>
      }
    />
  );
}

/**
 * Settings › Meters and rules (R.6, board HSettingsMore; S.2a, C106): the meters are added, edited,
 * archived and deleted here, which meter is live is switched here only, and the rule's numbers are
 * changed here (S.2b, C107), beside a picture of what they do (C462).
 */
export default function MetersAndRulesPage() {
  // Owner only on its own, not just through the Settings layout (a partial request can skip it).
  return (
    <OwnerOnly>
      <>
        <SettingsPageHeader title="Meters and rules" />

        <Suspense fallback={<Skeleton className="h-96 rounded-2xl xl:mr-[calc(50%+0.75rem)]" />}>
          <MetersAndRules />
        </Suspense>
      </>
    </OwnerOnly>
  );
}
