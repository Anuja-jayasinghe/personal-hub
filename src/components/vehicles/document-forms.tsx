"use client";

import { useActionState } from "react";
import { FileButton } from "@/components/shared/file-button";
import { useDirectUpload } from "@/components/shared/direct-upload";
import { labelClass } from "@/components/shared/form-styles";
import { SaveButton } from "@/components/shared/save-button";
import { useSaveForm } from "@/components/shared/use-save-form";
import { Input } from "@/components/ui/input";
import { renameVehicleDocument, replaceVehicleFile } from "@/features/vehicles/document-actions";
import { DOC_TITLE_MAX } from "@/features/vehicles/documents";
import { initialActionState } from "@/features/shared/types";

/** Change a document's title. */
export function DocumentRenameForm({ id, title }: { id: string; title: string }) {
  const { formRef, formProps, phase, error, ready, finish } = useSaveForm(renameVehicleDocument, { editing: true, stays: true });

  return (
    <form ref={formRef} {...formProps} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <label className={labelClass}>
        <Input name="title" required maxLength={DOC_TITLE_MAX} defaultValue={title} aria-label="Title" />
      </label>
      <SaveButton type="submit" variant="outline" phase={phase} disabled={!ready} onSaved={finish}>
        Save title
      </SaveButton>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </form>
  );
}

/**
 * Replace a paper's file (issue #187): pick the new image or PDF; it keeps the old file's name and title,
 * and the old file is removed once the new one is saved. Same upload as the record's own form (C115).
 */
export function ReplaceFileForm({ id, owner, onDone }: { id: string; owner: { ownerType: "vehicle" | "vehicle_renewal" | "vehicle_service"; ownerId: string }; onDone?: () => void }) {
  const [state, formAction, saving] = useActionState(replaceVehicleFile, initialActionState);
  const { onSubmit, error, sending } = useDirectUpload(formAction, () => ({ purpose: "attachment", ...owner }));

  // Replaced, but the old file is still there: say so, and offer no second replace (it would add a third file).
  if (state.ok && state.notice) {
    return (
      <p role="status" className="text-sm text-status-soon">
        {state.notice}
      </p>
    );
  }
  const shown = error ?? state.error;
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <FileButton name="file" required accept="image/jpeg,image/png,image/webp,image/heic,application/pdf,.heic" />
      <SaveButton type="submit" variant="outline" phase={sending || saving ? "saving" : state.ok ? "saved" : "idle"} onSaved={() => onDone?.()}>
        Replace file
      </SaveButton>
      {shown ? (
        <p role="alert" className="text-sm text-destructive">
          {shown}
        </p>
      ) : null}
    </form>
  );
}
