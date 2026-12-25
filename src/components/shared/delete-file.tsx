"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { HoldButton } from "@/components/shared/hold-button";
import { HOLD_SECONDS } from "@/components/shared/hold";
import { Button } from "@/components/ui/button";
import { deleteAttachment } from "@/features/shared/actions";

/** The bin at the end of a file's row: it opens the button that must be held, on a line of its own (C436). */
export function DeleteFile({ id, fileName }: { id: string; fileName: string }) {
  const [open, setOpen] = useState(false);
  const [busy, startTransition] = useTransition();
  return (
    <>
      <Button type="button" variant="ghost" size="icon-sm" aria-label={`Delete ${fileName}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Trash2 aria-hidden />
      </Button>
      {open ? (
        <HoldButton
          label="Hold to delete the file"
          seconds={HOLD_SECONDS.forGood}
          disabled={busy}
          className="mb-1 min-h-11 basis-full rounded-xl text-sm motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-1"
          onDone={() => {
            const fd = new FormData();
            fd.set("id", id);
            startTransition(() => deleteAttachment(fd));
          }}
        />
      ) : null}
    </>
  );
}
