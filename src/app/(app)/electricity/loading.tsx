import { connection } from "next/server";
import { PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { dayStamp } from "@/features/home/home";
import { todayInAppTz } from "@/lib/format";

export default async function ElectricityLoading() {
  await connection();
  return (
    <div role="status" aria-label="Loading Electricity" className="flex flex-col gap-3 md:gap-5 xl:flex-1">
      <PageHeader title="Electricity" stamp={dayStamp(todayInAppTz())} />
      <div className="grid gap-3 md:gap-5 xl:grid-cols-3">
        <Skeleton className="h-80 w-full rounded-2xl md:aspect-[2/1] md:h-auto md:max-h-[31rem] xl:col-span-2" />
        <Skeleton className="h-80 rounded-2xl xl:mt-[min(3.3255rem,10.727%)] xl:h-auto" />
      </div>
      <Skeleton className="h-60 rounded-2xl xl:min-h-[17.5rem] xl:flex-1" />
    </div>
  );
}
