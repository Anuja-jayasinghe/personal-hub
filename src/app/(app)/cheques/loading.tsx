import { AddCheque } from "@/components/cheques/cheque-form-sheet";
import { WallLoading } from "@/components/cheques/cheque-loading";
import { PageHeader } from "@/components/shell/page-header";

/** While the cheques are read: the title and the page's own places. */
export default function ChequesLoading() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Cheques" actions={<AddCheque />} />
      <WallLoading />
    </div>
  );
}
