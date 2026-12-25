import { AddBillButton, BillSlipProvider } from "@/components/bills/add-bill";
import { MonthSummaryLoading } from "@/components/bills/month-summary";
import { DotMatrixPrinter, PhonePrinter, ReceiptPrinter } from "@/components/bills/printers";
import { Shapes } from "@/components/shared/arrival";
import { IfCan } from "@/components/shared/if-can";
import { StampNow } from "@/components/shared/use-now";
import { PageHeader } from "@/components/shell/page-header";

/** While the bills are read: the printers, still without paper (C428), and the month's card with its figures to come (C468). */
export default function BillsLoading() {
  return (
    <>
      <PageHeader
        title="Bills"
        stamp={<StampNow />}
        actions={
          // As it will stand there; it works once the page has come.
          <IfCan need={[{ area: "bills", level: "edit" }, { area: "electricity_bills", level: "edit" }]}>
            <span inert className="contents">
              <BillSlipProvider>
                <AddBillButton />
              </BillSlipProvider>
            </span>
          </IfCan>
        }
      />
      <Shapes label="Loading bills" told={false} className="-mt-3 lg:-mt-2 min-[92rem]:[zoom:1.1] min-[100rem]:[zoom:1.2] min-[108rem]:[zoom:1.3]">
        <div className="mx-auto w-full max-w-[27.5rem] lg:hidden">
          <PhonePrinter />
        </div>
        <div className="hidden items-start lg:grid lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)_minmax(14.375rem,5fr)] lg:gap-x-6 xl:grid-cols-[minmax(0,30.25rem)_minmax(0,19rem)_minmax(15rem,20rem)] xl:justify-between xl:gap-x-[1.875rem]">
          <DotMatrixPrinter />
          <div className="flex min-h-[40.625rem] flex-col justify-end">
            <ReceiptPrinter />
          </div>
          <MonthSummaryLoading />
        </div>
      </Shapes>
    </>
  );
}
