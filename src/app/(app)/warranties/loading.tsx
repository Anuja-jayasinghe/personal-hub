import { IfCan } from "@/components/shared/if-can";
import { StillAdd } from "@/components/shared/last-shown";
import { PageHeader } from "@/components/shell/page-header";
import { AddWarranty } from "@/components/warranties/warranty-form-sheet";
import { WallLoading } from "@/components/warranties/warranty-loading";

/** While the items are read: the title, its button and the tiles' own places. */
export default function WarrantiesLoading() {
  return (
    <>
      <PageHeader
        title="Warranties"
        actions={
          <IfCan need={[{ area: "warranties", level: "edit" }]} meanwhile={<span className="min-h-11" />}>
            <StillAdd list="warranties">
              <AddWarranty today="" chooseVisibility={false} />
            </StillAdd>
          </IfCan>
        }
      />
      <WallLoading />
    </>
  );
}
