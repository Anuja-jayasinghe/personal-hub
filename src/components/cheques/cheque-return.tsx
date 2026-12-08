import { Trash2 } from "lucide-react";
import { SubmitButton } from "@/components/shared/submit-button";
import { UploadForm } from "@/components/shared/upload-form";
import type { Attachment } from "@/db/schema";
import { deleteAttachment } from "@/features/shared/actions";

type Document = Pick<Attachment, "id" | "fileName">;

export function ChequeReturn({ chequeId, document }: { chequeId: string; document?: Document }) {
  return document ? (
    <div className="flex items-center gap-2 text-sm">
      <a href={`/files/${document.id}`} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate underline-offset-2 hover:underline">Open return CRN · {document.fileName}</a>
      <form action={deleteAttachment}>
        <input type="hidden" name="id" value={document.id} />
        <SubmitButton variant="ghost" size="icon-sm" aria-label="Delete return CRN" confirm="Delete this return CRN? This cannot be undone."><Trash2 aria-hidden /></SubmitButton>
      </form>
    </div>
  ) : (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">Attach the bank’s return CRN for this unresolved cheque.</p>
      <UploadForm owner={{ ownerType: "cheque_return", ownerId: chequeId }} nameHint="cheque_return_crn" />
    </div>
  );
}
