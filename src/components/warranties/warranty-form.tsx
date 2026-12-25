"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { labelClass } from "@/components/shared/form-styles";
import { sendToStorage } from "@/components/shared/direct-upload";
import { SaveButton, type SavePhase } from "@/components/shared/save-button";
import { BOARD_BUTTON, BOARD_BUTTON_GREY } from "@/components/vehicles/board-button";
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
const isYears = (months: string) => YEARS.some((y) => String(y * 12) === months);
const field = "h-11 rounded-[0.875rem] px-3.5 dark:bg-card";
const caption = "text-xs text-muted-foreground";
const kindGroup = "-mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0";
const chip = "min-h-11 rounded-[0.875rem] border bg-card px-1 font-mono text-[0.8125rem] outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background";

/**
 * Add and edit happen on the item's page (C284): the fields sit beside the drawing, and the film follows the
 * dates as they are changed. `chooseVisibility` is for owners only; the action decides again (WARR-003).
 */
export function WarrantyForm({ initial, today, files, chooseVisibility }: { initial: FormValues; today: string; files: { id: string; fileName: string }[]; chooseVisibility: boolean }) {
  const router = useRouter();
  const editing = Boolean(initial.id);
  // Once the item exists, another Save (after a photo that did not upload) changes it instead of adding a second.
  const [madeId, setMadeId] = useState<string | undefined>(undefined);
  const [state, action, pending] = useActionState((prev: ActionState, fd: FormData) => (fd.get("id") ? updateWarranty(prev, fd) : createWarranty(prev, fd)), initialActionState);
  const itemId = initial.id ?? madeId;
  const [v, setV] = useState(initial);
  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) => setV((now) => ({ ...now, [key]: value }));
  // The box is only for a length the buttons do not have; a button empties it.
  const [typed, setTyped] = useState(isYears(initial.months) ? "" : initial.months);
  const typeMonths = (months: string) => {
    setTyped(months);
    set("months", months);
  };
  const chooseYears = (years: number) => {
    setTyped("");
    set("months", String(years * 12));
  };
  const [chosen, setChosen] = useState<File | null>(null);
  const [removed, setRemoved] = useState<readonly string[]>([]);
  /** How the photo went, for the save it belongs to. */
  const [sent, setSent] = useState<{ save: ActionState; problem: string | null } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const handled = useRef<ActionState | null>(null);

  // The photo goes straight to storage once the item is saved (C115); a removal waits for Save too.
  useEffect(() => {
    if (!state.ok || handled.current === state) return;
    handled.current = state;
    const id = itemId ?? state.id!;
    (async () => {
      setMadeId(id);
      try {
        if (chosen) {
          const file = await sendToStorage(chosen, { purpose: "attachment", ownerType: "warranty", ownerId: id });
          const fd = new FormData();
          fd.set("ownerType", "warranty");
          fd.set("ownerId", id);
          fd.set("uploadedPath", file.path);
          fd.set("fileName", file.fileName);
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
        setSent({ save: state, problem: null });
      } catch (err) {
        setSent({ save: state, problem: `The item is saved, but ${err instanceof Error ? err.message : "the photo did not upload."}` });
      }
    })();
  }, [state, itemId, removed, chosen]);

  const settled = state.ok && sent?.save === state;
  const problem = settled ? sent.problem : null;
  const phase: SavePhase = pending || (state.ok && !settled) ? "saving" : settled && !problem ? "saved" : "idle";
  const changed = chosen !== null || removed.length > 0 || JSON.stringify(v) !== JSON.stringify(initial);

  const months = /^\d{1,3}$/.test(v.months) ? Number(v.months) : null;
  const endsOn = v.mode === "end" ? v.endsOn || null : v.purchasedOn && months ? coverEnd(v.purchasedOn, months, null) : null;
  const shown = warrantyState(v.purchasedOn || null, endsOn, today);
  const covered = shown.state === "live" || shown.state === "soon";
  const kept = files.filter((f) => !removed.includes(f.id));

  return (
    <form action={action} onSubmit={(e) => phase !== "idle" && e.preventDefault()} className="flex flex-col gap-4">
      <FilmDefs />
      {itemId ? <input type="hidden" name="id" value={itemId} /> : null}
      <input type="hidden" name="kind" value={v.kind} />
      <input type="hidden" name="mode" value={v.mode} />

      <div className="flex items-center justify-between gap-2">
        <Link href={itemId ? `/warranties/${itemId}` : "/warranties"} className={buttonVariants({ variant: "outline", className: BOARD_BUTTON_GREY })}>
          Cancel
        </Link>
        <h1 className="text-[1.0625rem] font-semibold">{editing ? "Edit" : "Add"}</h1>
        <SaveButton
          type="submit"
          phase={phase}
          disabled={editing && !changed}
          onSaved={() => router.replace(`/warranties/${itemId}${editing ? "" : "?new=1"}`)}
          className={cn(BOARD_BUTTON, "w-24 px-2")}
        >
          Save
        </SaveButton>
      </div>

      {phase === "idle" && (state.error || problem) ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error || problem}
        </p>
      ) : null}

      <div className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,min(58%,41.25rem))_minmax(0,1fr)] lg:gap-5">
        {/* The film follows the dates, so the drawing stays in sight while they are typed (not on a short screen). */}
        <div className="sticky top-[env(safe-area-inset-top)] z-10 -mx-4 flex flex-col gap-3 bg-background px-4 pt-1 pb-2.5 md:mx-0 md:px-0 [@media(max-height:600px)]:static lg:top-4 lg:pt-0">
          <div className={cn("h-[10.625rem] rounded-3xl border bg-card p-2.5 md:h-[16.25rem] md:p-5 lg:h-[26.25rem]", shown.state === "soon" && "border-status-soon/55 bg-[#120c06]")}>
            <FilmArt kind={v.kind} share={covered ? shown.share : 0} soon={shown.state === "soon"} ended={shown.state === "ended"} film from={editing ? undefined : 0} className="size-full" />
          </div>
          <Answer endsOn={endsOn} today={today} />
        </div>

        {/* A field reached with the keyboard stops below the drawing, not under it. */}
        <div className="flex min-w-0 flex-col gap-3 [&_button]:scroll-mt-[16.875rem] [&_input]:scroll-mt-[16.875rem]">
          <div role="group" aria-label="Kind" data-no-gesture className={kindGroup}>
            {KINDS.map((k) => (
              <button key={k} type="button" aria-pressed={v.kind === k} onClick={() => set("kind", k)} className="flex w-[4.25rem] shrink-0 flex-col items-center rounded-[0.875rem] border bg-card px-1 py-1.5 text-[0.6875rem] outline-none md:w-[4.625rem] focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-foreground">
                <svg viewBox="0 0 200 150" aria-hidden className="h-10 w-full md:h-11" dangerouslySetInnerHTML={{ __html: ART[k].draw }} />
                {KIND_LABEL[k]}
              </button>
            ))}
          </div>

          <label className={labelClass}>
            <span className={caption}>Name</span>
            <Input name="name" required maxLength={120} placeholder="What is it?" value={v.name} onChange={(e) => set("name", e.target.value)} className={field} />
          </label>

          <div role="group" aria-label="How the period is given" className="grid grid-cols-2 gap-1 rounded-2xl border bg-card p-1">
            {(
              [
                ["length", "Bought + length"],
                ["end", "End date"],
              ] as const
            ).map(([mode, label]) => (
              <button key={mode} type="button" aria-pressed={v.mode === mode} onClick={() => set("mode", mode)} className="min-h-10 rounded-xl text-[0.8125rem] font-semibold text-muted-foreground outline-none pointer-coarse:min-h-11 focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-foreground aria-pressed:text-background">
                {label}
              </button>
            ))}
          </div>

          {v.mode === "end" ? (
            <label className={labelClass}>
              <span className={caption}>Warranty ends on</span>
              <Input type="date" name="endsOn" value={v.endsOn} onChange={(e) => set("endsOn", e.target.value)} className={field} />
            </label>
          ) : (
            <>
              <label className={labelClass}>
                <span className={caption}>Bought on</span>
                <Input type="date" name="purchasedOn" value={v.purchasedOn} onChange={(e) => set("purchasedOn", e.target.value)} className={field} />
              </label>
              <input type="hidden" name="months" value={v.months} />
              <div role="group" aria-label="Length" className="grid grid-cols-5 gap-1.5">
                {YEARS.map((y) => (
                  <button key={y} type="button" aria-pressed={v.months === String(y * 12)} aria-label={y === 1 ? "1 year" : `${y} years`} onClick={() => chooseYears(y)} className={chip}>
                    <span className="sm:hidden">{y}y</span>
                    <span className="hidden sm:inline">
                      {y} {y === 1 ? "year" : "years"}
                    </span>
                  </button>
                ))}
              </div>
              <label className={labelClass}>
                <span className={caption}>Or any number of months</span>
                <Input inputMode="numeric" maxLength={3} placeholder="6, 18, 30…" value={typed} onChange={(e) => typeMonths(e.target.value.replace(/\D/g, ""))} className={field} />
              </label>
            </>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <label className={labelClass}>
              <span className={caption}>Shop</span>
              <Input name="seller" maxLength={120} value={v.seller} onChange={(e) => set("seller", e.target.value)} className={field} />
            </label>
            <label className={labelClass}>
              <span className={caption}>Serial number</span>
              <Input name="serialNumber" maxLength={80} autoCapitalize="characters" value={v.serialNumber} onChange={(e) => set("serialNumber", e.target.value)} className={field} />
            </label>
          </div>

          {kept.map((f) => (
            <button key={f.id} type="button" onClick={() => setRemoved((r) => [...r, f.id])} className="flex min-h-16 flex-col justify-center rounded-[1.125rem] border bg-card px-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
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
            className={cn("flex min-h-16 flex-col items-center justify-center rounded-[1.125rem] border border-input px-4 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring", chosen ? "bg-card" : "border-dashed")}
          >
            <span className="text-sm font-semibold break-all">{chosen ? chosen.name : "+ Receipt or card photo"}</span>
            {chosen ? <span className="text-xs text-muted-foreground">Tap to remove</span> : null}
          </button>

          {chooseVisibility ? (
            <div role="group" aria-label="Who can see it" className="grid grid-cols-2 gap-1 rounded-2xl border bg-card p-1">
              <input type="hidden" name="visibility" value={v.visibility} />
              {(
                [
                  ["private", "Only owners"],
                  ["shared", "Shared"],
                ] as const
              ).map(([value, label]) => (
                <button key={value} type="button" aria-pressed={v.visibility === value} onClick={() => set("visibility", value)} className="min-h-10 rounded-xl text-[0.8125rem] font-semibold text-muted-foreground outline-none pointer-coarse:min-h-11 focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-foreground aria-pressed:text-background">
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
