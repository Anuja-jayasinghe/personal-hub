import { connection } from "next/server";
import { DotMatrixPrinter, PhonePrinter, ReceiptPrinter } from "@/components/bills/printers";
import { PageHeader } from "@/components/shell/page-header";
import { dayStamp } from "@/features/home/home";
import { todayInAppTz } from "@/lib/format";

/** While the bills are read: the title and the printers, still without paper. */
export default async function BillsLoading() {
  await connection();
  return (
    <>
      <PageHeader title="Bills" stamp={dayStamp(todayInAppTz())} />
      <div role="status" aria-label="Loading bills" className="-mt-3 lg:-mt-2 min-[92rem]:[zoom:1.1] min-[100rem]:[zoom:1.2] min-[108rem]:[zoom:1.3]">
        <div className="mx-auto w-full max-w-[27.5rem] lg:hidden">
          <PhonePrinter />
        </div>
        <div className="hidden items-start lg:grid lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)_minmax(14.375rem,5fr)] lg:gap-x-6 xl:grid-cols-[minmax(0,30.25rem)_minmax(0,19rem)_minmax(15rem,20rem)] xl:justify-between xl:gap-x-[1.875rem]">
          <DotMatrixPrinter />
          <div className="flex min-h-[40.625rem] flex-col justify-end">
            <ReceiptPrinter />
          </div>
        </div>
      </div>
    </>
  );
}
