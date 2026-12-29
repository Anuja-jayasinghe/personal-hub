"use client";

import { useState, useTransition } from "react";
import { sendToStorage } from "@/components/shared/direct-upload";
import { PROOF } from "@/components/warranties/warranty-shape";
import { uploadAttachment } from "@/features/shared/actions";
import { initialActionState } from "@/features/shared/types";
import { cn } from "@/lib/utils";

/** "+ Receipt or card photo" on an item that has none: it picks the file there and then (board Wr-app). */
export function AddReceipt({ itemId, onAdded }: { itemId: string; onAdded: () => void }) {
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const send = (file: File) => {
    setError(null);
    startTransition(async () => {
      try {
        const sent = await sendToStorage(file, { purpose: "attachment", ownerType: "warranty", ownerId: itemId });
        const fd = new FormData();
        fd.set("ownerType", "warranty");
        fd.set("ownerId", itemId);
        fd.set("uploadedPath", sent.path);
        fd.set("fileName", sent.fileName);
        const saved = await uploadAttachment(initialActionState, fd);
        if (!saved.ok) throw new Error(saved.error ?? "The photo could not be saved.");
        onAdded();
      } catch (err) {
        setError(err instanceof Error ? err.message : "The photo did not upload. Please try again.");
      }
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <label className={cn(PROOF, "cursor-pointer justify-center border-dashed border-input bg-transparent text-sm font-semibold hover:border-foreground/45 has-focus-visible:ring-2 has-focus-visible:ring-ring", busy && "pointer-events-none opacity-60")}>
        <span role="status">{busy ? "Uploading…" : "+ Receipt or card photo"}</span>
        <input
          type="file"
          accept="image/*,application/pdf"
          aria-label="Receipt or card photo"
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) send(file);
          }}
        />
      </label>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
