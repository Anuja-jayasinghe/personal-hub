"use client";

import { useActionState, useEffect, useRef } from "react";
import { FileButton } from "@/components/shared/file-button";
import { useDirectUpload } from "@/components/shared/direct-upload";
import { Button } from "@/components/ui/button";
import { uploadAttachment } from "@/features/shared/actions";
import { initialActionState } from "@/features/shared/types";
import type { OwnerRef } from "@/lib/owners";

/** Small upload form: pick an image or PDF (up to 10 MB) and attach it to `owner`. It goes straight to storage (C115). */
export function UploadForm({ owner, nameHint, onDone, imagesOnly = false }: { owner: OwnerRef; nameHint?: string; imagesOnly?: boolean; /** Called after a successful upload, e.g. to close the sheet it sits in. */ onDone?: () => void }) {
  const [state, formAction, saving] = useActionState(uploadAttachment, initialActionState);
  const formRef = useRef<HTMLFormElement>(null);
  const { onSubmit, error, sending } = useDirectUpload(formAction, () => ({ purpose: "attachment", ...owner }));

  useEffect(() => {
    if (!state.ok) return;
    formRef.current?.reset();
    onDone?.();
  }, [state, onDone]);

  const shown = error ?? state.error;
  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex flex-col gap-2">
      <input type="hidden" name="ownerType" value={owner.ownerType} />
      <input type="hidden" name="ownerId" value={owner.ownerId} />
      <div className="flex flex-wrap items-center gap-2">
        <FileButton name="file" required label={imagesOnly ? "Take or pick a photo" : undefined} accept={imagesOnly ? "image/jpeg,image/png,image/webp,image/heic,.heic" : "image/jpeg,image/png,image/webp,image/heic,application/pdf,.heic"} className="sm:w-auto sm:min-w-64" />
        <Button type="submit" variant="outline" disabled={sending || saving}>
          {sending || saving ? "Uploading…" : "Upload"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        {imagesOnly ? "Images only, up to 10 MB." : "Images or PDF, up to 10 MB."}
        {nameHint ? (
          <>
            {" "}
            Saved as <span className="font-mono break-all text-foreground">{nameHint.replace(/\.pdf$/, "")}</span>
          </>
        ) : null}
      </p>
      {shown ? (
        <p role="alert" className="text-sm text-destructive">
          {shown}
        </p>
      ) : null}
    </form>
  );
}
