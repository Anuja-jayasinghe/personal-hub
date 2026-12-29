import { PageTopBar } from "@/components/shell/page-header";
import { ItemLoading } from "@/components/warranties/warranty-loading";

/** While one item is read: the way back, the tapped thing and the places of the rest. */
export default function WarrantyLoading() {
  return (
    <>
      <PageTopBar parent={{ href: "/warranties", label: "Warranties" }} actions={<span className="min-h-11" />} />
      <ItemLoading />
    </>
  );
}
