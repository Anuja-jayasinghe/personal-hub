import { allows } from "@/features/people/access";
import { requirePage } from "@/lib/auth";
import { getRules } from "@/features/settings/queries";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache, Suspense } from "react";
import { ElectricityBody, ReadMeters } from "@/components/electricity/electricity-body";
import { PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { isModuleEnabled } from "@/config/app.config";
import { listAllBills, listAllReadings, listLiveSwitches, listMeters } from "@/features/electricity/queries";
import { currentLive } from "@/features/electricity/live";
import { dayStamp } from "@/features/home/home";
import { todayInAppTz } from "@/lib/format";

export const metadata: Metadata = { title: "Electricity" };

type Search = { archived?: string };

/** Read once for the header's button and the page under it. */
const loadElectricity = cache(async () => {
  const access = await requirePage({ area: "electricity_readings", level: "see" });
  const [active, archived, readings, bills, switches, rules] = await Promise.all([listMeters(false), listMeters(true), listAllReadings(), listAllBills(), listLiveSwitches(), getRules()]);
  const edit = allows(access, "electricity_readings", "edit");
  return {
    active,
    archived,
    readings,
    bills,
    rules,
    live: currentLive(switches, active.map((m) => m.id)),
    can: { addReadings: edit, editReadings: edit, switchLive: edit },
    today: todayInAppTz(), // after the queries, which opt this render into request time
  };
});

/** "Read the meters" in the header, on a computer. */
async function HeaderRead({ searchParams }: { searchParams: Promise<Search> }) {
  const [{ active, readings, bills, rules, live, can, today }, { archived }] = await Promise.all([loadElectricity(), searchParams]);
  return archived === "1" ? null : <ReadMeters place="header" meters={active} readings={readings} bills={bills} rules={rules} live={live} can={can} today={today} />;
}

async function ElectricityContent({ searchParams }: { searchParams: Promise<Search> }) {
  const [{ active, archived: archivedMeters, readings, bills, rules, live, can, today }, { archived }] = await Promise.all([loadElectricity(), searchParams]);
  const showArchived = archived === "1";

  return (
    <ElectricityBody
      meters={showArchived ? archivedMeters : active}
      archivedCount={archivedMeters.length}
      readings={readings}
      bills={bills}
      live={live}
      rules={rules}
      can={can}
      today={today}
      showArchived={showArchived}
    />
  );
}

export default async function ElectricityPage(props: PageProps<"/electricity">) {
  if (!isModuleEnabled("electricity")) notFound();
  await connection();
  const searchParams = props.searchParams as Promise<Search>;

  return (
    <div className="flex flex-col gap-3 md:gap-5 xl:flex-1">
      <PageHeader
        title="Electricity"
        stamp={dayStamp(todayInAppTz())}
        actions={
          <Suspense fallback={<Skeleton aria-hidden className="-my-1 hidden h-12 w-40 rounded-full md:block" />}>
            <HeaderRead searchParams={searchParams} />
          </Suspense>
        }
      />
      <Suspense fallback={<Skeleton className="h-80 w-full rounded-2xl" aria-label="Loading electricity" />}>
        <ElectricityContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
