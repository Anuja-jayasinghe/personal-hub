"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Minus, Plus, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { PopoverButton } from "@/components/electricity/popover-button";
import { GlidePill, useGlide } from "@/components/shared/glide";
import { HoldButton } from "@/components/shared/hold-button";
import { HOLD_SECONDS } from "@/components/shared/hold";
import { buttonVariants } from "@/components/ui/button";
import { DocumentRenameForm, ReplaceFileForm } from "@/components/vehicles/document-forms";
import { PaperArt } from "@/components/vehicles/paper-art";
import { RenewSheet } from "@/components/vehicles/vehicle-sheets";
import type { VehicleRenewal } from "@/db/schema";
import { deleteAttachment } from "@/features/shared/actions";
import { yearLabel, kindLabel, toneOfDays, type Paper, type PaperFile } from "@/features/vehicles/papers";
import { daysBetween } from "@/lib/dates";
import { formatBytes, formatDate, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * The on-page viewer for one paper (issue #187, C138; design canvas "Viewing a paper"): the file itself
 * (an image, or the PDF embedded) from the private /files/<id> route, and a side panel with its dates,
 * the file's name, size and the day it was added. Actions: the main one ("Renew", for the current paper
 * of a renewal), Download, and a ⋯ menu with replace, rename and delete for people who may edit Vehicle
 * documents. A renewal scanned in more than one file shows them as thumbnails; nothing else is a "page"
 * the hub can know about, so nothing else gets one. In the demo there are no real files, so it shows the
 * paper's drawing instead.
 */

export type RenewProps = { renewal: VehicleRenewal; vehicleName: string; types: readonly string[]; askOdometer: boolean };

const isImage = (f: PaperFile) => f.mimeType.startsWith("image/");
const isPdf = (f: PaperFile) => f.mimeType === "application/pdf";
const ROUND_SHAPE = "size-11 rounded-full";
const ROUND = cn(buttonVariants({ variant: "outline", size: "icon" }), ROUND_SHAPE);

export function PaperViewer({
  paper: opened,
  siblings,
  isCurrent: openedIsCurrent,
  today,
  sample,
  canEdit,
  renew: openedRenew,
  className,
  ariaLabel,
  children,
}: {
  paper: Paper;
  /** The papers of the same kind, newest first: the viewer moves between them. */
  siblings?: Paper[];
  isCurrent: boolean;
  today: string;
  /** The demo: there are no real files behind the sample papers. */
  sample: boolean;
  canEdit: boolean;
  /** Set when "Renew" applies: the current paper of a renewal, for someone who may edit Vehicles. */
  renew: RenewProps | null;
  className: string;
  ariaLabel: string;
  /** What the button that opens the viewer shows. */
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const paper = siblings?.find((p) => p.key === chosen) ?? opened;
  const years = useGlide<HTMLDivElement>(paper.key);
  // Current and Renew belong to the paper that was opened from its row.
  const isCurrent = paper.key === opened.key && openedIsCurrent;
  const renew = paper.key === opened.key ? openedRenew : null;
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [failed, setFailed] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  /** Set when the paper is going away (deleted or replaced): focus then returns to the Documents tab, not the old button. */
  const leaving = useRef(false);
  /** Where the paper was opened from: it grows out of there and goes back into it. */
  const [origin, setOrigin] = useState("50% 50%");
  const swipe = useRef<number | null>(null);
  const file = paper.files[Math.min(index, paper.files.length - 1)];
  const fileId = file?.id;
  const pdf = file ? isPdf(file) : false;

  // An iframe gives no sign when the file behind it cannot be had, so ask the private route first (without
  // following its redirect to storage): a refusal or a missing file shows the fallback instead.
  useEffect(() => {
    if (!open || sample || !pdf || !fileId) return;
    let live = true;
    fetch(`/files/${fileId}`, { redirect: "manual", cache: "no-store" })
      .then((res) => {
        if (live && res.type !== "opaqueredirect" && !res.ok) setFailed(fileId);
      })
      .catch(() => {
        if (live) setFailed(fileId);
      });
    return () => {
      live = false;
    };
  }, [open, sample, pdf, fileId]);

  if (!file) return null;

  const label = kindLabel(paper.kind);
  // The board titles it with the kind of paper; who issued it stands in the line under the paper.
  const issued = paper.renewalId !== null && paper.kind !== "other";
  const title = issued ? label : (paper.name ?? label);
  const days = isCurrent && paper.until ? daysBetween(today, paper.until) : null;
  const tone = days === null ? null : toneOfDays(days);
  const when = paper.until
    ? days !== null
      ? days < 0
        ? `${-days} ${days === -1 ? "day" : "days"} late`
        : `Until ${formatDate(paper.until)}`
      : `Until ${formatDate(paper.until)}`
    : paper.dated
      ? `${paper.kind === "book" ? "Printed" : "Dated"} ${formatDate(paper.dated)}`
      : "On file";
  const facts = [issued ? paper.name : null, paper.start ? `From ${formatDate(paper.start)}` : null, paper.amount !== null ? formatMoney(Number(paper.amount)) : null, file.fileName, formatBytes(file.sizeBytes)].filter(Boolean).join(" · ");
  const goAway = () => {
    leaving.current = true;
    setOpen(false);
  };
  // Delete closes the viewer first (the paper is about to go); if the delete fails, it opens again and says so.
  const remove = async (fd: FormData) => {
    goAway();
    try {
      await deleteAttachment(fd);
    } catch {
      setProblem("That file could not be deleted. Please try again.");
      setOpen(true);
    }
  };
  const choose = (i: number) => {
    setIndex(i);
    setZoom(1);
    setFailed(null);
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        // Start fresh on opening, never on closing: the paper must not change while it fades away.
        if (next) {
          setProblem(null);
          setChosen(null);
          choose(0);
          const from = triggerRef.current?.getBoundingClientRect();
          if (from) setOrigin(`${from.left + from.width / 2}px ${from.top + from.height / 2}px`);
        }
        setOpen(next);
      }}
    >
      <Dialog.Trigger ref={triggerRef} className={className} aria-label={ariaLabel}>
        {children}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-[rgb(5_7_11/0.66)] transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          style={{ transformOrigin: origin }}
          finalFocus={() => {
            const back = leaving.current || !triggerRef.current?.isConnected ? document.getElementById("vehicle-documents") : triggerRef.current;
            leaving.current = false;
            return back ?? true;
          }}
          className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-black text-foreground transition duration-300 outline-none data-ending-style:scale-[0.15] data-ending-style:opacity-0 data-starting-style:scale-[0.15] data-starting-style:opacity-0 motion-reduce:scale-100 motion-reduce:transition-opacity">
          <div className="flex items-center gap-2 px-3 py-2.5 md:px-5">
            <Dialog.Close className={ROUND} aria-label="Back to documents">
              <X aria-hidden />
            </Dialog.Close>
            <span className="flex min-w-0 flex-1 flex-col items-center text-center">
              <Dialog.Title className="max-w-full truncate text-base font-semibold">{title}</Dialog.Title>
              <span className={`max-w-full truncate font-mono text-xs ${tone === "overdue" ? "text-status-overdue" : "text-muted-foreground"}`}>{when}</span>
            </span>
            {!sample && isImage(file) && !failed ? (
              <span className="flex items-center gap-1">
                <button type="button" onClick={() => setZoom((z) => Math.max(1, z - 0.5))} disabled={zoom <= 1} aria-label="Zoom out" className={ROUND}>
                  <Minus aria-hidden />
                </button>
                <button type="button" onClick={() => setZoom((z) => Math.min(4, z + 0.5))} disabled={zoom >= 4} aria-label="Zoom in" className={ROUND}>
                  <Plus aria-hidden />
                </button>
              </span>
            ) : null}
            {sample ? <span className="size-11" /> : <FileMenu file={file} canEdit={canEdit} pdf={pdf} onGone={goAway} onDelete={remove} />}
          </div>

            <div
            className={`relative flex min-h-0 flex-1 overflow-auto ${zoom > 1 ? "items-start justify-start" : "items-center justify-center"}`}
            onDoubleClick={() => (!sample && isImage(file) ? setZoom((z) => (z > 1 ? 1 : 2.5)) : undefined)}
            // A sideways swipe moves to the paper before or after.
            onPointerDown={(e) => (swipe.current = zoom === 1 && e.pointerType === "touch" ? e.clientX : null)}
            onPointerUp={(e) => {
              const from = swipe.current;
              swipe.current = null;
              if (from === null || !siblings || Math.abs(e.clientX - from) < 60) return;
              const next = siblings[siblings.findIndex((p) => p.key === paper.key) + (e.clientX < from ? 1 : -1)];
              if (next) {
                setChosen(next.key);
                choose(0);
              }
            }}
          >
              {sample ? (
                <figure className="flex flex-col items-center gap-4 p-6">
                  <div className="origin-center scale-125 md:scale-150">
                    <PaperArt kind={paper.kind} size="lg" month={paper.until?.slice(0, 7)} />
                  </div>
                  <figcaption className="mt-8 font-mono text-[0.6875rem] tracking-[0.12em] text-label uppercase">Sample · the demo has no real files</figcaption>
                </figure>
              ) : failed === file.id ? (
                <div className="flex flex-col items-center gap-3 p-6 text-center">
                  <PaperArt kind={paper.kind} size="lg" month={paper.until?.slice(0, 7)} faded />
                  <p className="max-w-xs text-sm text-muted-foreground">This file can’t be shown here.</p>
                  <a href={`/files/${file.id}`} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}>
                    Open in a new tab
                  </a>
                </div>
              ) : isImage(file) ? (
                <div className={zoom > 1 ? "p-2" : "flex h-full w-full items-center justify-center p-4 md:p-8"}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- a private file behind a signed redirect, not a static asset */}
                  <img
                    key={file.id}
                    src={`/files/${file.id}`}
                    alt={`${label}: ${file.fileName}`}
                    onError={() => setFailed(file.id)}
                    style={zoom > 1 ? { width: `${zoom * 100}%`, maxWidth: "none" } : undefined}
                    className={`rounded-lg object-contain shadow-[0_1.5rem_3.75rem_rgb(0_0_0/0.55)] ${zoom > 1 ? "" : "max-h-full max-w-full"}`}
                  />
                </div>
              ) : isPdf(file) ? (
                <iframe key={file.id} src={`/files/${file.id}`} title={`${label}: ${file.fileName}`} className="absolute inset-0 h-full w-full border-0 bg-deepest" />
              ) : (
                <p className="p-6 text-sm text-muted-foreground">Download this file to open it.</p>
              )}
            </div>

            {paper.files.length > 1 ? (
              <div className="flex justify-center gap-3 overflow-x-auto px-3 pt-2">
                {paper.files.map((f, i) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => choose(i)}
                    aria-label={`File ${i + 1}: ${f.fileName}`}
                    aria-current={i === index ? "true" : undefined}
                    className={`flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[0.625rem] border-2 bg-card ${i === index ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"}`}
                  >
                    {!sample && isImage(f) ? (
                      // eslint-disable-next-line @next/next/no-img-element -- a private file behind a signed redirect
                      <img src={`/files/${f.id}`} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <PaperArt kind={paper.kind} size="sm" />
                    )}
                  </button>
                ))}
              </div>
            ) : null}

          <div className="flex flex-col items-center gap-3 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {problem ? (
              <p role="alert" className="text-sm text-destructive">
                {problem}
              </p>
            ) : null}
            {facts ? <p className="text-center font-mono text-[0.6875rem] break-all text-muted-foreground">{facts}</p> : null}
            {siblings && siblings.length > 1 ? (
              <div role="group" ref={years} aria-label="Other years" className="isolate flex max-w-full gap-1 overflow-x-auto rounded-[0.9375rem] border bg-deepest p-1">
                {siblings.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    aria-pressed={p.key === paper.key}
                    onClick={() => {
                      setChosen(p.key);
                      choose(0);
                    }}
                    className="relative min-h-11 shrink-0 rounded-[0.6875rem] px-4 font-mono text-sm font-medium text-muted-foreground transition-colors aria-pressed:text-background"
                  >
                    <GlidePill id={p.key} on={p.key === paper.key} />
                    {yearLabel(p, siblings)}
                  </button>
                ))}
              </div>
            ) : null}
            {renew ? <RenewSheet {...renew} variant="default" size="lg" onDone={goAway} /> : null}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** The file actions, behind ⋯: open, download, share; for people who may edit: replace, rename, delete. */
function FileMenu({ file, canEdit, pdf, onGone, onDelete }: { file: PaperFile; canEdit: boolean; pdf: boolean; onGone: () => void; onDelete: (fd: FormData) => Promise<void> }) {
  // Replace and Title are for vehicle papers. A warranty's receipt is changed in its Edit page.
  const owner = file.ownerType === "vehicle" || file.ownerType === "vehicle_renewal" || file.ownerType === "vehicle_service" ? file.ownerType : null;
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();
  /** Downloaded but not yet shared: a slow download outlives the tap that browsers require. */
  const [ready, setReady] = useState<File | null>(null);
  // Sharing hands the file itself to the phone's share sheet, never the private address.
  const share = async () => {
    setProblem(null);
    let shared = ready?.name === file.fileName ? ready : null;
    try {
      if (!shared) {
        const res = await fetch(`/files/${file.id}?download=1`, { cache: "no-store" });
        if (!res.ok) throw new Error();
        const blob = await res.blob();
        shared = new File([blob], file.fileName, { type: blob.type });
      }
      if (!navigator.canShare?.({ files: [shared] })) return setProblem("This device cannot share files. Use Download.");
      await navigator.share({ files: [shared] });
      setReady(null);
    } catch (err) {
      const name = (err as Error).name;
      if (name === "NotAllowedError" && shared) setReady(shared);
      else if (name !== "AbortError") setProblem("That file could not be shared. Use Download.");
    }
  };
  const item = `${buttonVariants({ variant: "outline", size: "sm" })} w-full`;
  return (
    <PopoverButton icon="more" className={ROUND_SHAPE} ariaLabel="More: download, share, replace or delete" align="end">
      {(close) => (
        <div className="flex w-72 flex-col gap-2 p-1.5">
          {pdf ? (
            <a href={`/files/${file.id}`} target="_blank" rel="noreferrer" className={item}>
              Open in a new tab
            </a>
          ) : null}
          <a href={`/files/${file.id}?download=1`} className={item}>
            Download
          </a>
          <button type="button" onClick={share} className={item}>
            {ready?.name === file.fileName ? "Tap again to share" : "Share"}
          </button>
          {problem ? (
            <p role="alert" className="text-sm text-destructive">
              {problem}
            </p>
          ) : null}
          {canEdit ? (
            <>
              {owner ? (
                <div className="flex flex-col gap-2 border-t pt-3">
                  <span className="font-mono text-[0.625rem] tracking-[0.14em] text-label uppercase">Replace the file</span>
                  <ReplaceFileForm
                    id={file.id}
                    owner={{ ownerType: owner, ownerId: file.ownerId }}
                    onDone={() => {
                      close();
                      onGone();
                    }}
                  />
                </div>
              ) : null}
              {owner === "vehicle" ? (
                <div className="flex flex-col gap-2 border-t pt-3">
                  <span className="font-mono text-[0.625rem] tracking-[0.14em] text-label uppercase">Title</span>
                  <DocumentRenameForm id={file.id} title={file.title ?? ""} />
                </div>
              ) : null}
              <div className="border-t pt-3">
                <HoldButton
                  label="Hold to delete the file"
                  seconds={HOLD_SECONDS.forGood}
                  disabled={busy}
                  onDone={() => {
                    const fd = new FormData();
                    fd.set("id", file.id);
                    startTransition(async () => {
                      await onDelete(fd);
                      close();
                    });
                  }}
                />
              </div>
            </>
          ) : null}
        </div>
      )}
    </PopoverButton>
  );
}
