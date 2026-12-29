"use client";

import { useRef, useState, useTransition } from "react";
import { sendToStorage, optimizeImageUpload, putToStorage } from "@/components/shared/direct-upload";
import { SheetPanel } from "@/components/shared/sheet-button";
import { useDeleteSoon, UnlessDeleted } from "@/components/shared/undo-toast";
import { Button, buttonVariants } from "@/components/ui/button";
import { prepareChequeSide, removeChequePhoto, saveChequePhoto } from "@/features/cheques/actions";
import { photoSides, type Side } from "@/features/cheques/photos";
import { deleteAttachment, uploadAttachment } from "@/features/shared/actions";
import { initialActionState } from "@/features/shared/types";
import { cn } from "@/lib/utils";

export type ChequeFile = { id: string; fileName: string; mimeType: string; createdAt: Date };

const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp,image/heic,.heic";
const SHOWN = ["image/jpeg", "image/png", "image/webp"];

/** Sends one side's photo to private storage and records it, replacing what that side had. */
export async function sendPhoto(id: string, side: Side, chosen: File) {
  const { file, mimeType } = await optimizeImageUpload(chosen);
  const ready = await prepareChequeSide({ id, file: { fileName: file.name, mimeType, size: file.size } });
  if (!ready.ok) throw new Error(ready.error);
  await putToStorage(ready.signedUrl, file, mimeType);
  const saved = await saveChequePhoto({ id, side, path: ready.path });
  if (!saved.ok) throw new Error(saved.error ?? "The photo could not be saved.");
}

/** A button that is really a file picker. */
function Pick({ label, accept, busy, onFile, className }: { label: string; accept: string; busy: boolean; onFile: (file: File) => void; className?: string }) {
  return (
    <label className={cn("flex min-h-[3.75rem] cursor-pointer items-center justify-center rounded-[0.875rem] border border-dashed border-input px-3 text-[0.8125rem] font-semibold has-focus-visible:ring-2 has-focus-visible:ring-ring", busy && "pointer-events-none opacity-60", className)}>
      {busy ? "Uploading…" : label}
      <input
        type="file"
        accept={accept}
        className="sr-only"
        disabled={busy}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onFile(file);
        }}
      />
    </label>
  );
}

function Picture({ file }: { file: ChequeFile }) {
  return SHOWN.includes(file.mimeType) ? (
    // A plain <img>: /files/<id> redirects to a short-lived signed link, which Next's image optimiser can't follow.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/files/${file.id}`} alt="" loading="lazy" className="size-full object-cover" />
  ) : (
    <span className="font-mono text-[0.5625rem] text-muted-foreground uppercase">{file.mimeType === "application/pdf" ? "PDF" : "Photo"}</span>
  );
}

/** Front and back of the cheque, and the bank's return document for a returned one. */
export function PhotoPanel({ chequeId, photos, document, returned }: { chequeId: string; photos: ChequeFile[]; document: ChequeFile | null; returned: boolean }) {
  /** The photo last opened; it stays in its sheet while that closes. */
  const [open, show] = useState<"front" | "back" | "doc" | null>(null);
  const [up, setUp] = useState(false);
  const setOpen = (which: typeof open) => {
    setUp(which !== null);
    if (which) show(which);
  };
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const sending = useRef(false);
  /** The photo that was pressed: it opens out of there (C436). */
  const pressed = useRef<HTMLButtonElement | null>(null);
  const deleteSoon = useDeleteSoon();
  const sides = photoSides(photos);

  const run = (key: string, work: () => Promise<void>) => {
    if (sending.current) return;
    sending.current = true;
    setBusy(key);
    setError(null);
    startTransition(async () => {
      try {
        await work();
        setOpen(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "The upload did not go through. Please try again.");
      } finally {
        sending.current = false;
        setBusy(null);
      }
    });
  };

  const addDocument = (chosen: File) =>
    run("doc", async () => {
      const sent = await sendToStorage(chosen, { purpose: "attachment", ownerType: "cheque_return", ownerId: chequeId });
      const fd = new FormData();
      fd.set("ownerType", "cheque_return");
      fd.set("ownerId", chequeId);
      fd.set("uploadedPath", sent.path);
      fd.set("fileName", sent.fileName);
      const saved = await uploadAttachment(initialActionState, fd);
      if (!saved.ok) throw new Error(saved.error ?? "The document could not be saved.");
    });

  const remove = (file: ChequeFile, what: string) => {
    setOpen(null);
    const fd = new FormData();
    fd.set("id", file.id);
    deleteSoon(file.id, `${what} removed.`, () => (file === document ? deleteAttachment(fd) : removeChequePhoto(fd)));
  };

  const tile = (key: "front" | "back" | "doc", file: ChequeFile | null, name: string, hint: string, add: React.ReactNode) =>
    file ? (
      <UnlessDeleted key={key} id={file.id}>
        <button
          type="button"
          onClick={(e) => {
            pressed.current = e.currentTarget;
            setOpen(key);
          }}
          className="flex min-h-[3.75rem] items-center gap-3 rounded-[0.875rem] border bg-background px-3 py-2 text-left outline-none hover:border-input focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className={cn("flex shrink-0 -rotate-3 items-center justify-center overflow-hidden rounded-[0.25rem] border bg-card", key === "doc" ? "h-12 w-9" : "h-9 w-16")}>
            <Picture file={file} />
          </span>
          <span className="min-w-0">
            <span className="block text-[0.8125rem] font-semibold">{name}</span>
            <span className="block text-[0.71875rem] text-muted-foreground">{hint}</span>
          </span>
        </button>
      </UnlessDeleted>
    ) : (
      add
    );

  const shown = open === "front" ? sides.front : open === "back" ? sides.back : open === "doc" ? document : null;
  const name = open === "front" ? "Front photo" : open === "back" ? "Back photo" : "Return document";

  return (
    <div className="flex flex-col gap-2.5 rounded-[1.125rem] border bg-card px-4 py-3.5">
      <h2 className="text-[0.8125rem] font-semibold text-muted-foreground">Photos and documents</h2>
      <div className="grid gap-2 md:grid-cols-2">
        {(["front", "back"] as const).map((key) =>
          tile(key, sides[key], key === "front" ? "Front" : "Back", "Tap to see your photo", <Pick key={key} label={key === "front" ? "+ Front photo" : "+ Back photo"} accept={PHOTO_ACCEPT} busy={busy === key} onFile={(f) => run(key, () => sendPhoto(chequeId, key === "front" ? 1 : 2, f))} />),
        )}
        {returned || document ? tile("doc", document, "Return document", "From the bank", <Pick key="doc" label="+ Return document" accept={`${PHOTO_ACCEPT},application/pdf`} busy={busy === "doc"} onFile={addDocument} />) : null}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <SheetPanel open={up && Boolean(shown)} onOpenChange={(next) => !next && setOpen(null)} title={name} crumb={`/ ${chequeId} / ${open ?? ""}`} bare growFrom={pressed}>
        {shown ? (
          <div className="flex flex-col gap-3">
            {SHOWN.includes(shown.mimeType) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/files/${shown.id}`} alt={name} className="max-h-[52svh] w-full rounded-xl bg-background object-contain" />
            ) : null}
            <a href={`/files/${shown.id}`} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", className: "min-h-11 rounded-[0.875rem]" })}>
              Open the file
            </a>
            {open === "front" || open === "back" ? <Pick label="Replace photo" accept={PHOTO_ACCEPT} busy={busy === open} className="min-h-11" onFile={(f) => run(open, () => sendPhoto(chequeId, open === "front" ? 1 : 2, f))} /> : null}
            <Button type="button" variant="ghost" className="min-h-11 rounded-[0.875rem] text-destructive" onClick={() => remove(shown, name)}>
              Remove
            </Button>
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
          </div>
        ) : null}
      </SheetPanel>
    </div>
  );
}
