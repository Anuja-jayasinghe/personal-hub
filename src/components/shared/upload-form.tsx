"use client";

import { useActionState, useRef, useState } from "react";
import { FileButton } from "@/components/shared/file-button";
import { useDirectUpload } from "@/components/shared/direct-upload";
import { SaveButton } from "@/components/shared/save-button";
import { uploadAttachment } from "@/features/shared/actions";
import { initialActionState, type ActionState } from "@/features/shared/types";
import type { OwnerRef } from "@/lib/owners";

/** Small upload form: pick an image or PDF (up to 10 MB) and attach it to `owner`. It goes straight to storage (C115). */
export function UploadForm({ owner, nameHint, onDone, imagesOnly = false }: { owner: OwnerRef; nameHint?: string; imagesOnly?: boolean; /** In a sheet: closes it after the upload. */ onDone?: () => void }) {
  const [state, formAction, saving] = useActionState(uploadAttachment, initialActionState);
  const formRef = useRef<HTMLFormElement>(null);
  const { onSubmit, error, sending } = useDirectUpload(formAction, () => ({ purpose: "attachment", ...owner }));

  // Where the form stays (a record's file list), it can be used again once "Saved" has been read.
  const [read, setRead] = useState<ActionState | null>(null);
  const finish = () => {
    if (onDone) return onDone();
    formRef.current?.reset();
    setRead(state);
  };

  const shown = error ?? state.error;
  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex flex-col gap-2">
      <input type="hidden" name="ownerType" value={owner.ownerType} />
      <input type="hidden" name="ownerId" value={owner.ownerId} />
      <FileButton name="file" required label={imagesOnly ? "Take or pick a photo" : undefined} accept={imagesOnly ? "image/jpeg,image/png,image/webp,image/heic,.heic" : "image/jpeg,image/png,image/webp,image/heic,application/pdf,.heic"} />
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
      <SaveButton type="submit" variant={onDone ? "default" : "outline"} phase={sending || saving ? "saving" : state.ok && read !== state ? "saved" : "idle"} onSaved={finish}>
        Upload
      </SaveButton>
    </form>
  );
}
