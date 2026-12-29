import { AddCheque } from "@/components/cheques/cheque-form-sheet";
import { WallLoading } from "@/components/cheques/cheque-loading";
import { PageHeader } from "@/components/shell/page-header";

/** While the cheques are read: the title and the page's own places. */
export default function ChequesLoading() {
  return (
    <>
      <PageHeader
        title="Cheques"
        actions={
          // As it will stand there; it works once the page has come.
          <span inert className="contents">
            <AddCheque />
          </span>
        }
      />
      <div className="mt-4">
        <WallLoading />
      </div>
    </>
  );
}
