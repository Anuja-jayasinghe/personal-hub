import { ItemLoading } from "@/components/cheques/cheque-loading";
import { PageTopBar } from "@/components/shell/page-header";

/** While one cheque is read: the way back, the tapped leaf and the places of the rest. */
export default function ChequeLoading() {
  return (
    <div className="flex flex-col gap-4">
      <PageTopBar parent={{ href: "/cheques", label: "Cheques" }} actions={<span className="min-h-11" />} />
      <ItemLoading />
    </div>
  );
}
