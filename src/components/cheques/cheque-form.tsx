"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { ChequeLeaf } from "@/components/cheques/leaf";
import { sendPhoto } from "@/components/cheques/photo-panel";
import { textareaClass } from "@/components/shared/form-styles";
import { SaveButton, type SavePhase } from "@/components/shared/save-button";
import { Input } from "@/components/ui/input";
import { createCheque, updateCheque } from "@/features/cheques/actions";
import type { ChequeStatus } from "@/db/schema/cheques";
import { initialActionState } from "@/features/shared/types";
import { cn } from "@/lib/utils";

export type ChequeDraft = { id?: string; kind: "regular" | "blank"; fromParty: string; bank: string; amount: string; chequeDate: string; note: string; status: ChequeStatus };

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="flex min-w-0 flex-col gap-1.5 text-xs text-muted-foreground [&_:is(input,textarea,button)]:text-foreground">
    {label}
    {children}
  </label>
);

/** Digits and one dot, up to two decimals. */
const numeric = (text: string) => {
  const [whole, ...rest] = text.replace(/[^\d.]/g, "").split(".");
  return rest.length ? `${whole.slice(0, 12)}.${rest.join("").slice(0, 2)}` : whole.slice(0, 12);
};

/**
 * Add or edit a cheque (C299), in a sheet: the leaf fills in as you type. A new cheque's photos are sent after it is
 * saved; if one fails, saving again updates the same cheque and never adds a second.
 */
export function ChequeForm({ initial, onDone }: { initial: ChequeDraft; onDone: () => void }) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  const [photos, setPhotos] = useState<{ front: File | null; back: File | null }>({ front: null, back: null });
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<SavePhase>("idle");
  const made = useRef(initial.id);
  const editing = Boolean(initial.id);
  const blank = draft.kind === "blank";
  // A new cheque needs one known detail (a blank one needs none); an edited one needs a change.
  const ready = editing
    ? JSON.stringify(draft) !== JSON.stringify(initial)
    : blank || [draft.fromParty, draft.bank, draft.amount, draft.chequeDate, draft.note].some((text) => text.trim() !== "");
  const set = (part: Partial<ChequeDraft>) => {
    setDraft((d) => ({ ...d, ...part }));
    setError(null);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (phase !== "idle") return;
    setPhase("saving");
    setError(null);
    let done = false;
    try {
      const fd = new FormData();
      fd.set("kind", draft.kind);
      fd.set("fromParty", draft.fromParty);
      fd.set("bank", draft.bank);
      fd.set("note", draft.note);
      fd.set("amount", blank ? "" : draft.amount);
      fd.set("chequeDate", blank ? "" : draft.chequeDate);
      if (made.current) {
        fd.set("id", made.current);
        const result = await updateCheque(initialActionState, fd);
        if (!result.ok) return setError(result.error ?? "Something went wrong. Please try again.");
      } else {
        const result = await createCheque(initialActionState, fd);
        if (!result.ok || !result.id) return setError(result.error ?? "Something went wrong. Please try again.");
        made.current = result.id;
      }
      const id = made.current;
      for (const side of [1, 2] as const) {
        const key = side === 1 ? "front" : "back";
        const file = photos[key];
        if (!file) continue;
        try {
          await sendPhoto(id, side, file);
        } catch (err) {
          return setError(`The cheque is saved, but the ${key} photo is not: ${err instanceof Error ? err.message : "the upload did not go through."} Save again to retry.`);
        }
        setPhotos((p) => ({ ...p, [key]: null }));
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
    if (!editing) router.push(`/cheques/${made.current}?new=1`);
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-3.5">
      {/* Which cheque an unsaved draft belongs to (C370). */}
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      <div className="grid items-start gap-3.5 @3xl:grid-cols-2 @3xl:gap-5">
        {/* It stays in sight on a phone while the fields below it are filled in. */}
        <div className="sticky top-0 z-10 bg-card py-1 @3xl:static @3xl:py-0">
          <ChequeLeaf cheque={{ kind: draft.kind, fromParty: draft.fromParty, bank: draft.bank, amount: blank ? null : draft.amount, chequeDate: blank || !/^\d{4}-\d{2}-\d{2}$/.test(draft.chequeDate) ? null : draft.chequeDate, note: draft.note }} />
        </div>

        <div className="flex min-w-0 flex-col gap-3 [&_:is(input,textarea,button)]:scroll-mt-56 @3xl:[&_:is(input,textarea,button)]:scroll-mt-0">
          <fieldset disabled={editing && initial.status !== "waiting"} className="flex gap-1 rounded-2xl border bg-background p-1 disabled:opacity-50">
            <legend className="sr-only">Kind of cheque</legend>
            {(
              [
                ["regular", "Deposit cheque"],
                ["blank", "Blank security cheque"],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="relative flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-xl text-center text-[0.8125rem] font-semibold text-muted-foreground has-checked:bg-foreground has-checked:text-background has-focus-visible:ring-2 has-focus-visible:ring-ring">
                <input type="radio" name="kind" value={value} checked={draft.kind === value} onChange={() => set({ kind: value })} className="sr-only" />
                {label}
              </label>
            ))}
          </fieldset>
          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Who it is from">
              <Input name="fromParty" maxLength={80} autoComplete="off" value={draft.fromParty} onChange={(e) => set({ fromParty: e.target.value })} />
            </Field>
            <Field label="Bank">
              <Input name="bank" maxLength={60} autoComplete="off" value={draft.bank} onChange={(e) => set({ bank: e.target.value })} />
            </Field>
          </div>
          {/* Only out of sight on a blank cheque: what was typed is still there after changing the kind back. */}
          <div className={blank ? "hidden" : "grid grid-cols-2 gap-2.5"}>
            <Field label="Amount (LKR)">
              <Input name="amount" inputMode="decimal" autoComplete="off" placeholder="e.g. 185,000" value={draft.amount} onChange={(e) => set({ amount: numeric(e.target.value) })} />
            </Field>
            <Field label="Written date">
              <Input type="date" name="chequeDate" value={draft.chequeDate} onChange={(e) => set({ chequeDate: e.target.value })} />
            </Field>
          </div>
          <Field label="What it is for">
            <textarea name="note" maxLength={300} rows={2} value={draft.note} onChange={(e) => set({ note: e.target.value })} className={textareaClass} />
          </Field>
          {editing ? (
            <p className="text-[0.78125rem] text-muted-foreground">Photos are added and removed on the cheque’s page.</p>
          ) : (
            <div className="flex flex-col gap-2.5 rounded-[1.125rem] border bg-background px-4 py-3.5">
              <h2 className="text-[0.8125rem] font-semibold text-muted-foreground">Photos</h2>
              <div className="grid gap-2 md:grid-cols-2">
                {(["front", "back"] as const).map((key) => (
                  <label key={key} className={cn("flex min-h-[3.75rem] cursor-pointer items-center justify-center rounded-[0.875rem] border px-3 text-center text-[0.8125rem] font-semibold has-focus-visible:ring-2 has-focus-visible:ring-ring", photos[key] ? "bg-card" : "border-dashed border-input")}>
                    {photos[key] ? `${key === "front" ? "Front" : "Back"} added · tap to change` : `+ ${key === "front" ? "Front" : "Back"} photo`}
                    <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,.heic" className="sr-only" onChange={(e) => setPhotos((p) => ({ ...p, [key]: e.target.files?.[0] ?? p[key] }))} />
                  </label>
                ))}
              </div>
            </div>
          )}
          <p className="text-[0.78125rem] text-muted-foreground">
            {blank ? "A blank cheque has only a signature. The amount and date are written when it is used." : "Everything can stay empty until you know it. A cheque with no date has no deposit reminder."}
          </p>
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
