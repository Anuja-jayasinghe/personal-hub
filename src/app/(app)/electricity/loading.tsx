import { connection } from "next/server";
import { PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { dayStamp } from "@/features/home/home";
import { todayInAppTz } from "@/lib/format";

export default async function ElectricityLoading() {
  await connection();
  return (
    <div role="status" aria-label="Loading Electricity" className="flex flex-col gap-3 md:gap-5">
      <PageHeader title="Electricity" stamp={dayStamp(todayInAppTz())} />
      <div className="grid gap-3 md:gap-5 xl:grid-cols-3">
        <Skeleton className="h-80 rounded-2xl xl:col-span-2" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
      <Skeleton className="h-60 rounded-2xl" />
    </div>
  );
}
