import { ElectricityLoading, ReadShape } from "@/components/electricity/electricity-loading";
import { IfCan } from "@/components/shared/if-can";
import { StampNow } from "@/components/shared/use-now";
import { PageHeader } from "@/components/shell/page-header";
import type { Requirement } from "@/lib/auth";

const READ: Requirement[] = [{ area: "electricity_readings", level: "edit" }];

/** Everyone who is signed in may read the meters (C376), so the button is there from the start; only the demo goes without. */
function Read({ place }: { place: "header" | "page" }) {
  return (
    <IfCan need={READ} meanwhile={<ReadShape place={place} />}>
      <ReadShape place={place} />
    </IfCan>
  );
}

/** The one loading screen of Electricity: the page brings its header and everything under it together. */
export default function Loading() {
  return (
    <div className="flex flex-col gap-3 md:gap-5 xl:flex-1">
      <PageHeader title="Electricity" stamp={<StampNow />} actions={<Read place="header" />} />
      <ElectricityLoading read={<Read place="page" />} />
    </div>
  );
}
