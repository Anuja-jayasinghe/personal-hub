import { PageHeader } from "@/components/shell/page-header";
import { WallLoading } from "@/components/warranties/warranty-loading";

/** While the items are read: the title and the tiles' own places. */
export default function WarrantiesLoading() {
  return (
    <>
      <PageHeader title="Warranties" actions={<span className="min-h-11" />} />
      <WallLoading />
    </>
  );
}
