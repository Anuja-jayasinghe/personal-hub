import { allows } from "@/features/people/access";
import { requirePage } from "@/lib/auth";
import { getRules } from "@/features/settings/queries";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ElectricityBody, ReadMeters } from "@/components/electricity/electricity-body";
import { PageHeader } from "@/components/shell/page-header";
import { isModuleEnabled } from "@/config/app.config";
import { listAllBills, listAllReadings, listLiveSwitches, listMeters } from "@/features/electricity/queries";
import { currentLive } from "@/features/electricity/live";
import { dayStamp } from "@/features/home/home";
import { todayInAppTz } from "@/lib/format";

export const metadata: Metadata = { title: "Electricity" };

type Search = { archived?: string };

export default async function ElectricityPage(props: PageProps<"/electricity">) {
  if (!isModuleEnabled("electricity")) notFound();
  await connection();
  const access = await requirePage({ area: "electricity_readings", level: "see" });
  const { archived } = (await props.searchParams) as Search;
  const [active, archivedMeters, readings, bills, switches, rules] = await Promise.all([listMeters(false), listMeters(true), listAllReadings(), listAllBills(), listLiveSwitches(), getRules()]);
  const today = todayInAppTz(); // after the queries, which opt this render into request time
  const live = currentLive(switches, active.map((m) => m.id));
  const edit = allows(access, "electricity_readings", "edit");
  const can = { addReadings: edit, editReadings: edit, switchLive: edit };
  const showArchived = archived === "1";

  // `loading.tsx` stands in while this is read.
  return (
    <div className="flex flex-col gap-3 md:gap-5 xl:flex-1">
      <PageHeader
        title="Electricity"
        stamp={dayStamp(today)}
        actions={showArchived ? undefined : <ReadMeters place="header" meters={active} readings={readings} bills={bills} rules={rules} live={live} can={can} today={today} />}
      />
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
    </div>
  );
}
