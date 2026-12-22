"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { labelClass, labelTextClass } from "@/components/shared/form-styles";
import { sendToStorage } from "@/components/shared/direct-upload";
import { SubmitButton } from "@/components/shared/submit-button";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ART } from "@/components/warranties/film-art";
import { FilmArt, FilmDefs } from "@/components/warranties/film";
import { Answer } from "@/components/warranties/warranty-answer";
import { deleteAttachment, uploadAttachment } from "@/features/shared/actions";
import { initialActionState, type ActionState } from "@/features/shared/types";
import { createWarranty, updateWarranty } from "@/features/warranties/actions";
import { coverEnd, KIND_LABEL, KINDS, warrantyState, type Kind } from "@/features/warranties/logic";
import type { Visibility } from "@/features/warranties/validate";
import { cn } from "@/lib/utils";

export type FormValues = {
  id?: string;
  name: string;
  kind: Kind;
  mode: "length" | "end";
  purchasedOn: string;
  months: string;
  endsOn: string;
  seller: string;
  serialNumber: string;
  visibility: Visibility;
};

const YEARS = [1, 2, 3, 5, 10];
const chip = "min-h-11 rounded-[14px] border px-1 font-mono text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background";

/**
 * Add and edit happen on the item's page (C284): the fields sit beside the drawing, and the film follows the
 * dates as they are changed. `chooseVisibility` is for owners only; the action decides again (WARR-003).
 */
export function WarrantyForm({ initial, today, files, chooseVisibility }: { initial: FormValues; today: string; files: { id: string; fileName: string }[]; chooseVisibility: boolean }) {
  const router = useRouter();
  const editing = Boolean(initial.id);
  // Once the item exists, another Save (after a photo that did not upload) changes it instead of adding a second.
  const [madeId, setMadeId] = useState<string | undefined>(undefined);
  const [state, action] = useActionState((prev: ActionState, fd: FormData) => (fd.get("id") ? updateWarranty(prev, fd) : createWarranty(prev, fd)), initialActionState);
  const itemId = initial.id ?? madeId;
  const [v, setV] = useState(initial);
  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) => setV((now) => ({ ...now, [key]: value }));
  const [chosen, setChosen] = useState<File | null>(null);
  const [removed, setRemoved] = useState<readonly string[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const handled = useRef<ActionState | null>(null);

  // The photo goes straight to storage once the item is saved (C115); a removal waits for Save too.
  useEffect(() => {
    if (!state.ok || handled.current === state) return;
    handled.current = state;
    const id = itemId ?? state.id!;
    (async () => {
      setMadeId(id);
      setProblem(null);
      setBusy(true);
      try {
        if (chosen) {
          const sent = await sendToStorage(chosen, { purpose: "attachment", ownerType: "warranty", ownerId: id });
          const fd = new FormData();
          fd.set("ownerType", "warranty");
          fd.set("ownerId", id);
          fd.set("uploadedPath", sent.path);
          fd.set("fileName", sent.fileName);
          const recorded = await uploadAttachment(initialActionState, fd);
          if (!recorded.ok) throw new Error(recorded.error ?? "the photo could not be saved.");
          setChosen(null);
        }
        // Only once the new one is safe: removing then adding is how a receipt is replaced.
        for (const fileId of removed) {
          const fd = new FormData();
          fd.set("id", fileId);
          await deleteAttachment(fd);
        }
        router.replace(`/warranties/${id}${editing ? "" : "?new=1"}`);
      } catch (err) {
        setProblem(`The item is saved, but ${err instanceof Error ? err.message : "the photo did not upload."}`);
        setBusy(false);
      }
    })();
  }, [state, itemId, editing, removed, chosen, router]);

  const months = /^\d{1,3}$/.test(v.months) ? Number(v.months) : null;
  const endsOn = v.mode === "end" ? v.endsOn || null : v.purchasedOn && months ? coverEnd(v.purchasedOn, months, null) : null;
  const shown = warrantyState(v.purchasedOn || null, endsOn, today);
  const covered = shown.state === "live" || shown.state === "soon";
  const kept = files.filter((f) => !removed.includes(f.id));

  return (
    <form action={action} className="flex flex-col gap-4">
      <FilmDefs />
      {itemId ? <input type="hidden" name="id" value={itemId} /> : null}
      <input type="hidden" name="kind" value={v.kind} />
      <input type="hidden" name="mode" value={v.mode} />

      <div className="flex items-center justify-between gap-2">
        <Link href={itemId ? `/warranties/${itemId}` : "/warranties"} className={buttonVariants({ variant: "outline", className: "min-h-11 rounded-[14px]" })}>
          Cancel
        </Link>
        <h1 className="text-base font-semibold">{editing ? "Edit" : "Add"}</h1>
        <SubmitButton className="min-h-11 rounded-[14px]" pendingLabel="Saving…" disabled={busy}>
          {busy ? "Saving…" : "Save"}
        </SubmitButton>
      </div>

      {state.error || problem ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error || problem}
        </p>
      ) : null}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,660px)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3 lg:sticky lg:top-4">
          <div className={cn("rounded-3xl border bg-card p-5", shown.state === "soon" && "border-status-soon/55 bg-status-soon-soft")}>
            <FilmArt kind={v.kind} share={covered ? shown.share : 0} soon={shown.state === "soon"} ended={shown.state === "ended"} film from={editing ? undefined : 0} className="mx-auto aspect-[4/3] w-full max-w-[420px]" />
          </div>
          <Answer endsOn={endsOn} today={today} />
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <div role="group" aria-label="Kind" className="flex flex-wrap gap-2">
            {KINDS.map((k) => (
              <button key={k} type="button" aria-pressed={v.kind === k} onClick={() => set("kind", k)} className="flex w-[74px] flex-col items-center rounded-[14px] border bg-card px-1 py-1.5 text-[11px] outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-foreground">
                <svg viewBox="0 0 200 150" aria-hidden className="h-11 w-full" dangerouslySetInnerHTML={{ __html: ART[k].draw }} />
                {KIND_LABEL[k]}
              </button>
            ))}
          </div>

          <label className={labelClass}>
            <span className={labelTextClass}>Name</span>
            <Input name="name" required maxLength={120} placeholder="What is it?" value={v.name} onChange={(e) => set("name", e.target.value)} className="h-11" />
          </label>

          <div role="group" aria-label="How the period is given" className="grid grid-cols-2 gap-1 rounded-[14px] border p-1">
            {(
              [
                ["length", "Bought + length"],
                ["end", "End date"],
              ] as const
            ).map(([mode, label]) => (
              <button key={mode} type="button" aria-pressed={v.mode === mode} onClick={() => set("mode", mode)} className="min-h-10 rounded-[10px] text-[13px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-foreground aria-pressed:text-background">
                {label}
              </button>
            ))}
          </div>

          {v.mode === "end" ? (
            <label className={labelClass}>
              <span className={labelTextClass}>Warranty ends on</span>
              <Input type="date" name="endsOn" value={v.endsOn} onChange={(e) => set("endsOn", e.target.value)} className="h-11" />
            </label>
          ) : (
            <>
              <label className={labelClass}>
                <span className={labelTextClass}>Bought on</span>
                <Input type="date" name="purchasedOn" value={v.purchasedOn} onChange={(e) => set("purchasedOn", e.target.value)} className="h-11" />
              </label>
              <div role="group" aria-label="Length" className="grid grid-cols-5 gap-2">
                {YEARS.map((y) => (
                  <button key={y} type="button" aria-pressed={v.months === String(y * 12)} onClick={() => set("months", String(y * 12))} className={chip}>
                    {y} {y === 1 ? "year" : "years"}
                  </button>
                ))}
              </div>
              <label className={labelClass}>
                <span className={labelTextClass}>Or any number of months</span>
                <Input name="months" inputMode="numeric" maxLength={3} placeholder="6, 18, 30…" value={v.months} onChange={(e) => set("months", e.target.value.replace(/\D/g, ""))} className="h-11" />
              </label>
            </>
          )}

          <div className="grid grid-cols-2 gap-3">
            <label className={labelClass}>
              <span className={labelTextClass}>Shop</span>
              <Input name="seller" maxLength={120} value={v.seller} onChange={(e) => set("seller", e.target.value)} className="h-11" />
            </label>
            <label className={labelClass}>
              <span className={labelTextClass}>Serial number</span>
              <Input name="serialNumber" maxLength={80} autoCapitalize="characters" value={v.serialNumber} onChange={(e) => set("serialNumber", e.target.value)} className="h-11" />
            </label>
          </div>

          {kept.map((f) => (
            <button key={f.id} type="button" onClick={() => setRemoved((r) => [...r, f.id])} className="flex min-h-14 flex-col justify-center rounded-[18px] border bg-card px-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span className="text-sm font-semibold break-all">{f.fileName}</span>
              <span className="text-xs text-muted-foreground">Tap to remove. It goes when you save.</span>
            </button>
          ))}
          <input ref={fileRef} type="file" accept="image/*,application/pdf" aria-label="Receipt or card photo" className="sr-only" tabIndex={-1} onChange={(e) => setChosen(e.target.files?.[0] ?? null)} />
          <button
            type="button"
            onClick={() => {
              if (!chosen) return fileRef.current?.click();
              setChosen(null);
              if (fileRef.current) fileRef.current.value = "";
            }}
            className={cn("flex min-h-14 flex-col items-center justify-center rounded-[18px] border border-input px-4 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring", chosen ? "bg-card" : "border-dashed")}
          >
            <span className="text-sm font-semibold break-all">{chosen ? chosen.name : "+ Receipt or card photo"}</span>
            {chosen ? <span className="text-xs text-muted-foreground">Tap to remove</span> : null}
          </button>

          {chooseVisibility ? (
            <div role="group" aria-label="Who can see it" className="grid grid-cols-2 gap-1 rounded-[14px] border p-1">
              <input type="hidden" name="visibility" value={v.visibility} />
              {(
                [
                  ["private", "Only owners"],
                  ["shared", "Shared"],
                ] as const
              ).map(([value, label]) => (
                <button key={value} type="button" aria-pressed={v.visibility === value} onClick={() => set("visibility", value)} className="min-h-10 rounded-[10px] text-[13px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-foreground aria-pressed:text-background">
                  {label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </form>
  );
}
