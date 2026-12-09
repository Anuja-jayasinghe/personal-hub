"use client";

import { useActionState, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { optimizeImageUpload, putToStorage, typeOf } from "@/components/shared/direct-upload";
import { labelClass, labelTextClass, textareaClass } from "@/components/shared/form-styles";
import { SubmitButton } from "@/components/shared/submit-button";
import { useKeepValuesOnError } from "@/components/shared/use-keep-values-on-error";
import { Input } from "@/components/ui/input";
import type { Cheque } from "@/db/schema";
import { createCheque, prepareChequePhoto, updateCheque } from "@/features/cheques/actions";
import { staleDate } from "@/features/cheques/logic";
import { initialActionState } from "@/features/shared/types";
import { dayMonthIn } from "@/lib/dates";

/**
 * Add or edit a received cheque (createCheque / updateCheque). Who gave it, the amount and the cheque
 * date are the only required parts; the date is the earliest day it can be deposited. An optional front photo
 * is uploaded straight to private storage before the cheque and attachment are saved together.
 */
export function ChequeForm({ cheque, today, onDone }: { cheque?: Cheque; today: string; onDone?: () => void }) {
  const [state, formAction, actionPending] = useActionState(cheque ? updateCheque : createCheque, initialActionState);
  const { formRef, onSubmit } = useKeepValuesOnError(state);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const submitting = useRef(false);
  const [, startTransition] = useTransition();

  const submit = (e: FormEvent<HTMLFormElement>) => {
    onSubmit(e);
    if (cheque) return;
    const fd = new FormData(e.currentTarget);
    const file = fd.get("frontPhoto");
    if (!(file instanceof File) || file.size === 0) return;
    e.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setUploading(true);
    setUploadError(null);
    void (async () => {
      try {
        const fields: Record<string, string> = {};
        for (const [name, value] of fd) if (typeof value === "string") fields[name] = value;
        const optimized = await optimizeImageUpload(file);
        const mimeType = optimized.mimeType;
        const prepared = await prepareChequePhoto({ fields, file: { fileName: optimized.file.name, mimeType, size: optimized.file.size } });
        if (!prepared.ok) throw new Error(prepared.error);
        await putToStorage(prepared.signedUrl, optimized.file, mimeType);
        fd.delete("frontPhoto");
        fd.set("uploadId", prepared.id);
        fd.set("uploadedPath", prepared.path);
        startTransition(() => formAction(fd));
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : "The upload did not go through. Please try again.");
      } finally {
        submitting.current = false;
        setUploading(false);
      }
    })();
  };

  useEffect(() => {
    if (!state.ok) return;
    if (!cheque) formRef.current?.reset();
    onDone?.();
  }, [formRef, state, cheque, onDone]);

  return (
    <form ref={formRef} action={formAction} onSubmit={submit} className="flex flex-col gap-3">
      {cheque ? <input type="hidden" name="id" value={cheque.id} /> : null}
      <label className={labelClass}>
        <span className={labelTextClass}>Cheque type</span>
        <select name="kind" defaultValue={cheque?.kind ?? "regular"} className="h-11 rounded-md border bg-background px-3 text-sm">
          <option value="regular">Regular or undated cheque</option>
          <option value="blank">Signed blank cheque · security</option>
        </select>
      </label>
      <p className="text-xs text-muted-foreground">For a blank cheque, leave amount and date empty. You can add known details now and complete them later.</p>
      <label className={labelClass}>
        <span className={labelTextClass}>Who gave it to you (if known)</span>
        <Input name="fromParty" maxLength={80} defaultValue={cheque?.fromParty ?? ""} placeholder="e.g. Perera Hardware" autoComplete="off" />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          <span className={labelTextClass}>Amount (LKR)</span>
          <Input name="amount" inputMode="decimal" defaultValue={cheque?.amount ?? ""} placeholder="If known" autoComplete="off" />
        </label>
        <label className={labelClass}>
          <span className={labelTextClass}>Cheque date</span>
          <Input type="date" name="chequeDate" defaultValue={cheque?.chequeDate ?? ""} />
        </label>
      </div>
      <p className="-mt-1 text-xs text-muted-foreground">
        The date written on it is the earliest deposit day. It goes stale six months later{cheque?.chequeDate ? ` (${dayMonthIn(staleDate(cheque.chequeDate), today)} for this one)` : ""}. Leave empty if undated.
      </p>
      <label className={labelClass}>
        <span className={labelTextClass}>Bank (optional)</span>
        <Input name="bank" maxLength={60} defaultValue={cheque?.bank ?? ""} placeholder="e.g. Sampath" autoComplete="off" />
      </label>
      <label className={labelClass}>
        <span className={labelTextClass}>Note (optional)</span>
        <textarea name="note" maxLength={300} defaultValue={cheque?.note ?? ""} className={textareaClass} />
      </label>
      {!cheque ? (
        <label className={labelClass}>
          <span className={labelTextClass}>Front photo (optional)</span>
          <Input type="file" name="frontPhoto" accept="image/jpeg,image/png,image/webp,image/heic,.heic" className="h-auto min-h-11 py-2" />
          <span className="text-xs text-muted-foreground">JPEG, PNG, WebP or HEIC, up to 10 MB. You can add a back photo after saving.</span>
        </label>
      ) : null}
      {uploadError ? <p role="alert" className="text-sm text-destructive">{uploadError}</p> : null}
      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      {cheque ? (
        <div>
          <SubmitButton pendingLabel="Saving…">Save changes</SubmitButton>
        </div>
      ) : (
        <SubmitButton pendingLabel="Saving…" size="lg" className="w-full" disabled={uploading || actionPending}>
          {uploading ? "Uploading photo…" : "Save the cheque"}
        </SubmitButton>
      )}
    </form>
  );
}
