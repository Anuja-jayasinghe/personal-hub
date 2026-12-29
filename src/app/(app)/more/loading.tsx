import { MoreRowsLoading } from "@/components/shell/more-loading";
import { PageHeader } from "@/components/shell/page-header";

export default function MoreLoading() {
  return (
    <>
      <PageHeader title="More" />
      <MoreRowsLoading />
    </>
  );
}
