"use client";

import { useActionState } from "react";
import { FileButton } from "@/components/shared/file-button";
import { useDirectUpload } from "@/components/shared/direct-upload";
import { SaveButton } from "@/components/shared/save-button";
import { setVehicleCover } from "@/features/vehicles/actions";
import { initialActionState } from "@/features/shared/types";

/** Upload or replace the vehicle's cover photo (JPEG, PNG or WebP, up to 10 MB). */
export function CoverPhotoForm({ vehicleId, hasCover, onDone }: { vehicleId: string; hasCover: boolean; /** Called once "Saved" has been read, e.g. to close the menu it sits in. */ onDone?: () => void }) {
  const [state, formAction, saving] = useActionState(setVehicleCover, initialActionState);
  // The photo goes straight to storage first (C115), then the action records it.
  const { onSubmit, error, sending } = useDirectUpload(formAction, () => ({ purpose: "cover", ownerType: "vehicle", ownerId: vehicleId }));

  const shown = error ?? state.error;
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2">
      <input type="hidden" name="vehicleId" value={vehicleId} />
      <FileButton name="file" required label="Take or pick a photo" accept="image/jpeg,image/png,image/webp" />
      <p className="text-xs text-muted-foreground">JPEG, PNG or WebP, up to 10 MB.</p>
      {shown ? (
        <p role="alert" className="text-sm text-destructive">
          {shown}
        </p>
      ) : null}
      <SaveButton type="submit" variant="outline" phase={sending || saving ? "saving" : state.ok ? "saved" : "idle"} onSaved={() => onDone?.()}>
        {hasCover ? "Replace photo" : "Add photo"}
      </SaveButton>
    </form>
  );
}
