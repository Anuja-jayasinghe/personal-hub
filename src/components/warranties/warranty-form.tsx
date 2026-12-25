"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { sendToStorage } from "@/components/shared/direct-upload";
import { SaveButton, type SavePhase } from "@/components/shared/save-button";
import { Input } from "@/components/ui/input";
import { ART } from "@/components/warranties/film-art";
import { FilmArt, FilmDefs } from "@/components/warranties/film";
import { Answer } from "@/components/warranties/warranty-answer";
import { deleteAttachment, uploadAttachment } from "@/features/shared/actions";
import { initialActionState } from "@/features/shared/types";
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
const focusRing = "has-focus-visible:ring-2 has-focus-visible:ring-ring";
const fileRow = "flex min-h-16 flex-col justify-center rounded-[1.125rem] border bg-background px-4 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring";

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="flex min-w-0 flex-col gap-1.5 text-xs text-muted-foreground [&_:is(input,textarea,button)]:text-foreground">
    {label}
    {children}
  </label>
);

/** Two choices beside each other. Radios, so an unsaved draft remembers the choice (C370). */
function Either<T extends string>({ name, legend, options, value, onChange }: { name: string; legend: string; options: readonly (readonly [T, string])[]; value: T; onChange: (value: T) => void }) {
  return (
    <fieldset className="flex gap-1 rounded-2xl border bg-background p-1">
      <legend className="sr-only">{legend}</legend>
      {options.map(([option, label]) => (
        <label key={option} className={cn("relative flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-xl text-center text-[0.8125rem] font-semibold text-muted-foreground has-checked:bg-foreground has-checked:text-background", focusRing)}>
          <input type="radio" name={name} value={option} checked={value === option} onChange={() => onChange(option)} className="sr-only" />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

/**
 * Add or edit an item (C284, C458), in a sheet: the film follows the dates as they are changed. The receipt is sent
 * after the item is saved; if that fails, saving again updates the same item and never adds a second.
 * `chooseVisibility` is for owners only; the action decides again (WARR-003).
 */
export function WarrantyForm({ initial, today, files, chooseVisibility, onDone }: { initial: FormValues; today: string; files: { id: string; fileName: string }[]; chooseVisibility: boolean; onDone: () => void }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  // The box is only for a length the buttons do not have; a button empties it.
  const [typed, setTyped] = useState(isYears(initial.months) ? "" : initial.months);
  const [chosen, setChosen] = useState<File | null>(null);
  const [removed, setRemoved] = useState<readonly string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<SavePhase>("idle");
  const fileRef = useRef<HTMLInputElement>(null);
  const made = useRef(initial.id);
  /** Files already deleted by a save that then stopped halfway. */
  const gone = useRef(new Set<string>());
  const editing = Boolean(initial.id);

  const set = (part: Partial<FormValues>) => {
    setV((now) => ({ ...now, ...part }));
    setError(null);
  };
  const typeMonths = (months: string) => {
    setTyped(months);
    setError(null);
    // Emptying the box leaves a length chosen with a button alone.
    setV((now) => (months === "" && isYears(now.months) ? now : { ...now, months }));
  };
  const chooseYears = (years: number) => {
    setTyped("");
    set({ months: String(years * 12) });
  };

  const ready = !editing || chosen !== null || removed.length > 0 || JSON.stringify(v) !== JSON.stringify(initial);
  const months = /^\d{1,3}$/.test(v.months) ? Number(v.months) : null;
  const endsOn = v.mode === "end" ? v.endsOn || null : v.purchasedOn && months ? coverEnd(v.purchasedOn, months, null) : null;
  const shown = warrantyState(v.purchasedOn || null, endsOn, today);
  const covered = shown.state === "live" || shown.state === "soon";
  const kept = files.filter((f) => !removed.includes(f.id));

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (phase !== "idle") return;
    setPhase("saving");
    setError(null);
    let done = false;
    try {
      const fd = new FormData();
      for (const key of ["name", "kind", "mode", "purchasedOn", "months", "endsOn", "seller", "serialNumber"] as const) fd.set(key, v[key]);
      if (chooseVisibility) fd.set("visibility", v.visibility);
      if (made.current) fd.set("id", made.current);
      const result = await (made.current ? updateWarranty : createWarranty)(initialActionState, fd);
      made.current ??= result.id;
      if (!result.ok || !made.current) return setError(result.error ?? "Something went wrong. Please try again.");
      try {
        if (chosen) {
          const sent = await sendToStorage(chosen, { purpose: "attachment", ownerType: "warranty", ownerId: made.current });
          const photo = new FormData();
          photo.set("ownerType", "warranty");
          photo.set("ownerId", made.current);
          photo.set("uploadedPath", sent.path);
          photo.set("fileName", sent.fileName);
          const recorded = await uploadAttachment(initialActionState, photo);
          if (!recorded.ok) throw new Error(recorded.error ?? "the photo could not be saved.");
          setChosen(null);
        }
        // Only once the new one is safe: removing then adding is how a receipt is replaced.
        for (const fileId of removed) {
          if (gone.current.has(fileId)) continue;
          const old = new FormData();
          old.set("id", fileId);
          await deleteAttachment(old);
          gone.current.add(fileId);
        }
      } catch (err) {
        return setError(`The item is saved, but its photo is not: ${err instanceof Error ? err.message : "the upload did not go through."} Save again to retry.`);
      }
      done = true;
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPhase(done ? "saved" : "idle");
    }
  };
  const leave = () => {
    onDone();
    if (!editing) router.push(`/warranties/${made.current}?new=1`);
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-3.5">
      <FilmDefs />
      {/* Which item an unsaved draft belongs to (C370). */}
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      <div className="grid items-start gap-3 @3xl:grid-cols-2 @3xl:grid-rows-[auto_1fr] @3xl:gap-x-5 @3xl:gap-y-4">
        {/* It stays in sight on a phone while the dates below it are changed (not on a short screen). */}
        <div className="sticky top-0 z-10 -mx-4 flex flex-col gap-3 bg-card px-4 pb-1.5 @3xl:static @3xl:mx-0 @3xl:px-0 @3xl:pb-0 [@media(max-height:600px)]:static">
          <div className={cn("h-[8.75rem] rounded-3xl border bg-background p-2.5 @3xl:h-[16rem] @3xl:p-4", shown.state === "soon" && "border-status-soon/55 bg-[#120c06]")}>
            <FilmArt kind={v.kind} share={covered ? shown.share : 0} soon={shown.state === "soon"} ended={shown.state === "ended"} film from={editing ? undefined : 0} className="size-full" />
          </div>
          <Answer endsOn={endsOn} today={today} />
        </div>

        {/* A field reached with the keyboard stops below the drawing, not under it. */}
        <div className="flex min-w-0 flex-col gap-3 @3xl:col-start-2 @3xl:row-span-2 @3xl:row-start-1 [&_:is(input,button)]:scroll-mt-60 @3xl:[&_:is(input,button)]:scroll-mt-0">
          <fieldset data-no-gesture className="min-w-0">
            <legend className="sr-only">Kind</legend>
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] @3xl:mx-0 @3xl:grid @3xl:grid-cols-7 @3xl:gap-1.5 @3xl:overflow-visible @3xl:px-0">
              {KINDS.map((k) => (
                <label key={k} className={cn("relative flex w-[4.25rem] shrink-0 cursor-pointer flex-col items-center rounded-[0.875rem] border bg-background px-1 py-1.5 text-[0.6875rem] has-checked:border-foreground @3xl:w-auto", focusRing)}>
                  <input type="radio" name="kind" value={k} checked={v.kind === k} onChange={() => set({ kind: k })} className="sr-only" />
                  <svg viewBox="0 0 200 150" aria-hidden className="h-10 w-full" dangerouslySetInnerHTML={{ __html: ART[k].draw }} />
                  {KIND_LABEL[k]}
                </label>
              ))}
            </div>
          </fieldset>

          <Field label="Name">
            <Input name="name" required maxLength={120} autoComplete="off" placeholder="What is it?" value={v.name} onChange={(e) => set({ name: e.target.value })} />
          </Field>

          <Either
            name="mode"
            legend="How the period is given"
            options={[
              ["length", "Bought + length"],
              ["end", "End date"],
            ]}
            value={v.mode}
            onChange={(mode) => set({ mode })}
          />

          {/* The other way is only out of sight: what was filled in is still there after changing back. */}
          <div className={v.mode === "end" ? "contents" : "hidden"}>
            <Field label="Warranty ends on">
              <Input type="date" name="endsOn" value={v.endsOn} onChange={(e) => set({ endsOn: e.target.value })} />
            </Field>
          </div>
          <div className={v.mode === "end" ? "hidden" : "contents"}>
            <Field label="Bought on">
              <Input type="date" name="purchasedOn" value={v.purchasedOn} onChange={(e) => set({ purchasedOn: e.target.value })} />
            </Field>
            <fieldset className="min-w-0">
              <legend className="sr-only">Length</legend>
              <div className="grid grid-cols-5 gap-1.5">
                {YEARS.map((y) => (
                  <label key={y} className={cn("relative flex min-h-11 cursor-pointer items-center justify-center rounded-[0.875rem] border bg-background px-1 font-mono text-[0.8125rem] whitespace-nowrap has-checked:border-foreground has-checked:bg-foreground has-checked:text-background", focusRing)}>
                    <input type="radio" name="years" value={y} aria-label={y === 1 ? "1 year" : `${y} years`} checked={v.months === String(y * 12)} onChange={() => chooseYears(y)} className="sr-only" />
                    <span aria-hidden className="@3xl:hidden">{y}y</span>
                    <span aria-hidden className="hidden @3xl:inline">
                      {y} {y === 1 ? "year" : "years"}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label="Or any number of months">
              <Input name="months" inputMode="numeric" autoComplete="off" maxLength={3} placeholder="6, 18, 30…" value={typed} onChange={(e) => typeMonths(e.target.value.replace(/\D/g, ""))} />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Shop">
              <Input name="seller" maxLength={120} autoComplete="off" value={v.seller} onChange={(e) => set({ seller: e.target.value })} />
            </Field>
            <Field label="Serial number">
              <Input name="serialNumber" maxLength={80} autoComplete="off" autoCapitalize="characters" value={v.serialNumber} onChange={(e) => set({ serialNumber: e.target.value })} />
            </Field>
          </div>

        </div>

        {/* Under the drawing on a computer, after the fields on a phone. */}
        <div className="flex min-w-0 flex-col gap-3">
          {kept.map((f) => (
            <button key={f.id} type="button" onClick={() => setRemoved((r) => [...r, f.id])} className={cn(fileRow, "text-left")}>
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
            className={cn(fileRow, "items-center border-input", !chosen && "border-dashed")}
          >
            <span className="text-sm font-semibold break-all">{chosen ? chosen.name : "+ Receipt or card photo"}</span>
            {chosen ? <span className="text-xs text-muted-foreground">Tap to remove</span> : null}
          </button>

          {chooseVisibility ? (
            <Either
              name="visibility"
              legend="Who can see it"
              options={[
                ["private", "Only owners"],
                ["shared", "Shared"],
              ]}
              value={v.visibility}
              onChange={(visibility) => set({ visibility })}
            />
          ) : null}
        </div>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <SaveButton type="submit" phase={phase} disabled={!ready} onSaved={leave}>
        Save
      </SaveButton>
    </form>
  );
}
