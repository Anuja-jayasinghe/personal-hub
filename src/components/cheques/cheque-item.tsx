"use client";

import { Bell } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type CSSProperties } from "react";
import { ChequeCaption } from "@/components/cheques/caption";
import { EditCheque } from "@/components/cheques/cheque-form-sheet";
import motions from "@/components/cheques/cheque-motion.module.css";
import { CHEQUE_ZOOM, ITEM, NAME, SIDE, STAGE } from "@/components/cheques/cheque-shape";
import { noteLeaf, setLanded } from "@/components/cheques/landed";
import { ChequeLeaf } from "@/components/cheques/leaf";
import { PhotoPanel, type ChequeFile } from "@/components/cheques/photo-panel";
import type { WallCheque } from "@/components/cheques/cheque-wall";
import { Arrival } from "@/components/shared/arrival";
import { GrowFromTile } from "@/components/shared/grow-from-tile";
import { HoldWhileSaving } from "@/components/shared/hold-while-saving";
import { HoldButton } from "@/components/shared/hold-button";
import { HOLD_SECONDS } from "@/components/shared/hold";
import { SheetPanel } from "@/components/shared/sheet-button";
import { SaveButton } from "@/components/shared/save-button";
import { useDeleteSoon } from "@/components/shared/undo-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { textareaClass } from "@/components/shared/form-styles";
import { appConfig } from "@/config/app.config";
import { deleteCheque, setChequeStatus, undoChequeMove, writeAndDepositCheque } from "@/features/cheques/actions";
import { canMove, lastMove, lookOf, staleDate, undoneState } from "@/features/cheques/logic";
import type { ChequeStatus } from "@/db/schema/cheques";
import { initialActionState, type ActionState } from "@/features/shared/types";
import { dayMonthIn, todayIn } from "@/lib/dates";
import { cn } from "@/lib/utils";

const dayOf = (iso: string) => todayIn(appConfig.timeZone, new Date(iso));
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const WORDS: Record<ChequeStatus, string> = {
  waiting: "Moved back to waiting",
  deposited: "Deposited",
  cleared: "Realised",
  bounced: "Bounced",
  unrealised: "Unrealised",
  settled: "Settled",
  cancelled: "Cancelled",
  returned_to_issuer: "Returned to issuer",
  discarded: "Discarded or lost",
};

/** This part's turn when the page opens. */
const turn = (i: number) => ({ "--i": i }) as CSSProperties;

/** The moves that need nothing filled in: each says what will happen and asks before it does (C457). */
const CONFIRM = {
  returned_to_issuer: { title: "Return to issuer", says: (from: string | null) => `It goes back to ${from || "the issuer"} unused, and moves to Returned or discarded.` },
  cancelled: { title: "Cancel this cheque", says: () => "It moves to Cancelled and gets no more reminders." },
  cleared: { title: "Realised", says: () => "The bank paid it. It moves to Done." },
  bounced: { title: "Bounced or unrealised", says: () => "The bank sent it back. It stays in view until it is settled." },
  restore: { title: "Restore to held", says: () => "It goes back to Held as security." },
  waiting: { title: "Move back to waiting", says: () => "It goes back to Waiting, and any deposit day is cleared." },
};
type Confirm = keyof typeof CONFIRM;
const isConfirm = (sheet: Sheet): sheet is Confirm => sheet in CONFIRM;

type Sheet = "deposit" | "settle" | "write" | "lost" | Confirm;

/** The track of where a regular cheque is (not for a cancelled or blank one). */
function Path({ cheque }: { cheque: WallCheque }) {
  if (cheque.kind === "blank" || cheque.status === "cancelled") return null;
  const returned = cheque.status === "bounced" || cheque.status === "unrealised" || (cheque.status === "settled" && cheque.statusHistory.some((h) => h.to === "bounced" || h.to === "unrealised"));
  const steps = returned || cheque.status === "settled" ? ["Waiting", "Deposited", "Returned", "Settled"] : ["Waiting", "Deposited", "Realised"];
  const at = { waiting: 0, deposited: 1, cleared: 2, bounced: 2, unrealised: 2, settled: 3, cancelled: 0, returned_to_issuer: 0, discarded: 0 }[cheque.status];
  return (
    <ol aria-label="Where it is" className="flex">
      {steps.map((step, i) => (
        <li
          key={step}
          aria-current={i === at ? "step" : undefined}
          className={cn(
            "relative flex flex-1 flex-col items-center gap-1.5 font-mono text-[0.6875rem]",
            i === at ? "text-foreground" : "text-muted-foreground",
            i > 0 && "before:absolute before:top-[0.375rem] before:right-1/2 before:h-0.5 before:w-full",
            i > 0 && (i <= at ? "before:bg-brand" : "before:bg-input"),
          )}
        >
          <i
            className={cn(
              "relative z-10 size-3.5 rounded-full border-2 transition-colors duration-500",
              i > at ? "border-input bg-background" : step === "Returned" ? "border-status-overdue bg-status-overdue" : "border-brand bg-brand",
              i === at && (step === "Returned" ? "shadow-[0_0_0.75rem_var(--status-overdue)]" : "shadow-[0_0_0.75rem_var(--brand)]"),
            )}
          />
          {step}
        </li>
      ))}
    </ol>
  );
}

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="flex min-w-0 flex-col gap-1.5 text-xs text-muted-foreground">
    {label}
    {children}
  </label>
);

function Act({ label, onClick, disabled, primary = false }: { label: string; onClick: (e: React.MouseEvent<HTMLButtonElement>) => void; disabled: boolean; primary?: boolean }) {
  return (
    <Button type="button" variant={primary ? "default" : "outline"} disabled={disabled} onClick={onClick} className="min-h-11 flex-auto rounded-[0.875rem]">
      {label}
    </Button>
  );
}

/**
 * One cheque's page (C299): the leaf with its stamp, the track, the moves, photos, history, undo and hold to
 * delete. A move is animated after it has been saved (C298).
 */
export function ChequeItem({ cheque, photos, document, today, fresh }: { cheque: WallCheque; photos: ChequeFile[]; document: ChequeFile | null; today: string; fresh: boolean }) {
  const router = useRouter();
  const deleteSoon = useDeleteSoon();
  /** The sheet last opened; it keeps its words while it closes. */
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [sheetUp, setSheetUp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  /** `to` is the status a stamp belongs to: it lands on that one, not on the one being left. */
  const [motion, setMotion] = useState<{ to?: ChequeStatus; ink?: boolean }>({});
  /** What the leaf shows while a deposit is being animated: the page's data has already moved on. */
  const [held, setHeld] = useState<WallCheque | null>(null);
  /** The leaf as it was, behind a sheet that still says "Saved": its stamp lands once the sheet is gone. */
  const [frozen, setFrozen] = useState<WallCheque | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  /** Saved in a sheet that still says so; its motion waits for the sheet to close. */
  const [done, setDone] = useState<{ after?: () => void } | null>(null);
  const sheetOpen = useRef(false);
  /** The move that was pressed: its sheet grows out of it (C436). */
  const pressed = useRef<HTMLButtonElement | null>(null);

  // Leaving starts with a tap or with going back: note where the leaf stands then, for its way back to its tile.
  useEffect(() => {
    const note = (e: Event) => {
      const leaf = stage.current?.querySelector("svg");
      // The phone's own swipe back has already moved the page.
      if (leaf && !(e as PopStateEvent).hasUAVisualTransition) noteLeaf(cheque.id, leaf.getBoundingClientRect());
    };
    window.addEventListener("click", note, true);
    window.addEventListener("popstate", note, true);
    return () => {
      window.removeEventListener("click", note, true);
      window.removeEventListener("popstate", note, true);
    };
  }, [cheque.id]);

  const shown = held ?? frozen ?? cheque;
  const look = lookOf(shown, today, dayOf);
  const move = lastMove(cheque).last;
  const reminder =
    cheque.kind === "regular" && cheque.status === "waiting" && cheque.chequeDate && look.section !== "review"
      ? cheque.chequeDate > today
        ? `Reminder on ${dayMonthIn(cheque.chequeDate, today)}`
        : `Reminder when it goes stale, ${dayMonthIn(staleDate(cheque.chequeDate), today)}`
      : null;

  /** Down through the slot into the bank, then to the wall where it lands. */
  const intoBank = () => {
    const go = () => {
      setLanded(cheque.id);
      router.push("/cheques");
    };
    const leaf = stage.current?.querySelector("svg");
    if (!leaf || still()) return go();
    leaf.animate([{ transform: "none" }, { transform: "translateY(-6px)", offset: 0.18 }, { transform: "translateY(115%)" }], { duration: 640, easing: "cubic-bezier(.5,0,.8,.5)", fill: "forwards" }).onfinish = go;
  };

  /** Thrown back, then settles. */
  const bounceBack = () => {
    if (still()) return;
    stage.current?.animate(
      [{ transform: "none" }, { transform: "translate(-26px,-18px) rotate(-2.4deg) scale(1.035)", offset: 0.28 }, { transform: "translate(8px,5px) rotate(.8deg)", offset: 0.58 }, { transform: "translate(-3px,0) rotate(-.3deg)", offset: 0.8 }, { transform: "none" }],
      { duration: 760, easing: "cubic-bezier(.3,.7,.3,1)" },
    );
  };

  /** Closes the sheet and starts the motion of what was saved in it. */
  const closeSheet = () => {
    sheetOpen.current = false;
    setSheetUp(false);
    done?.after?.();
  };

  /** Runs one action once; `after` starts its motion only when it was saved, and once a sheet has said "Saved". */
  const run = (action: () => Promise<ActionState>, after?: () => void, before?: () => void) => {
    if (pending) return;
    setError(null);
    before?.();
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setHeld(null);
        setFrozen(null);
        setError(result.error ?? "Something went wrong. Please try again.");
        return;
      }
      if (sheetOpen.current) setDone({ after });
      else after?.();
    });
  };

  const fields = (values: Record<string, string>) => {
    const fd = new FormData();
    fd.set("id", cheque.id);
    for (const [k, v] of Object.entries(values)) fd.set(k, v);
    return fd;
  };
  const to = (status: ChequeStatus, values: Record<string, string> = {}) =>
    run(
      () => setChequeStatus(initialActionState, fields({ status, ...values })),
      () => {
        setFrozen(null);
        setMotion({ to: status });
        if (status === "bounced") bounceBack();
      },
      () => sheetOpen.current && setFrozen(cheque),
    );

  const submitSheet = (fd: FormData) => {
    const values = Object.fromEntries([...fd].filter((e): e is [string, string] => typeof e[1] === "string"));
    if (sheet === "deposit") {
      return run(() => setChequeStatus(initialActionState, fields({ status: "deposited", ...values })), intoBank, () => setHeld(cheque));
    }
    if (sheet === "write") {
      return run(
        () => writeAndDepositCheque(initialActionState, fields(values)),
        () => {
          // What was written goes on first, then it goes to the bank.
          setHeld({ ...cheque, kind: "regular", amount: (values.amount ?? "").replace(/,/g, ""), chequeDate: values.chequeDate ?? null });
          setMotion({ ink: true });
          setTimeout(intoBank, still() ? 0 : 1350);
        },
        () => setHeld(cheque),
      );
    }
    if (sheet === "settle") return to("settled", values);
    if (sheet === "lost") return to("discarded", values);
    if (sheet && isConfirm(sheet)) return to(sheet === "restore" ? "waiting" : sheet);
  };

  const remove = () => {
    const fd = fields({});
    const go = () => {
      deleteSoon(cheque.id, "Cheque deleted.", () => deleteCheque(fd));
      router.push("/cheques");
    };
    // The leaf drops away first (C299).
    if (!stage.current || still()) return go();
    stage.current.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(2.5rem) rotate(4deg) scale(.9)", opacity: 0 }], { duration: 700, easing: "cubic-bezier(.5,0,.8,.4)", fill: "forwards" }).onfinish = go;
  };

  const open = (which: Sheet, e: React.MouseEvent<HTMLButtonElement>) => {
    pressed.current = e.currentTarget;
    setError(null);
    setDone(null);
    sheetOpen.current = true;
    setSheet(which);
    setSheetUp(true);
  };

  const status = cheque.status;
  const isBlank = cheque.kind === "blank";
  const undo = undoneState(cheque);
  const returned = status === "bounced" || status === "unrealised";
  const history = [...cheque.statusHistory].reverse();
  const SHEET: Record<Exclude<Sheet, Confirm>, { title: string; cta: string }> = {
    deposit: { title: "Mark deposited", cta: "Mark deposited" },
    settle: { title: "Mark settled", cta: "Mark settled" },
    write: { title: "Write and deposit", cta: "Write and deposit" },
    lost: { title: "Discard or lost", cta: "Save" },
  };
  const words = !sheet ? null : isConfirm(sheet) ? { title: CONFIRM[sheet].title, cta: CONFIRM[sheet].title } : SHEET[sheet];
  const day = (name: string, label: string, min?: string) => (
    <Field label={label}>
      <Input type="date" name={name} required defaultValue={today} min={min} max={today} />
    </Field>
  );

  return (
    <Arrival className={cn(ITEM, CHEQUE_ZOOM)}>
      <GrowFromTile className={STAGE}>
        <div ref={stage} className={cn("relative", held && "overflow-hidden pb-1 after:absolute after:inset-x-[6%] after:bottom-0 after:h-2.5 after:rounded-full after:bg-black after:shadow-[0_0_0_1px_var(--input),0_0_1.25rem_color-mix(in_oklab,var(--bank)_55%,transparent)]")}>
          <ChequeLeaf cheque={shown} look={held ? undefined : look} seed={cheque.id.charCodeAt(0)} stamp={motion.to === cheque.status ? (motion.to === "bounced" ? "late" : "fresh") : undefined} ink={motion.ink} sign={fresh} />
        </div>
      </GrowFromTile>

      <div className={SIDE}>
        <div className={motions.rise}>
          <h1 className={NAME}>{cheque.fromParty || "Cheque"}</h1>
          <ChequeCaption text={look.text} tone={look.tone} className="mt-2 text-[0.71875rem]" />
        </div>
        <div style={turn(1)} className={cn("empty:hidden", motions.rise)}>
          <Path cheque={cheque} />
        </div>
        <div style={turn(2)} className={cn("flex flex-wrap gap-2", motions.rise)}>
          {/* The form that adds the date is opened from here, and its button goes once the date is saved. */}
          <HoldWhileSaving>
            {isBlank && status === "waiting" ? (
              <>
                <Act label="Write and deposit" primary disabled={pending} onClick={(e) => open("write", e)} />
                <Act label="Return to issuer" disabled={pending} onClick={(e) => open("returned_to_issuer", e)} />
                <Act label="Discard or lost" disabled={pending} onClick={(e) => open("lost", e)} />
              </>
            ) : null}
            {isBlank && status !== "waiting" ? <Act label="Restore to held" primary disabled={pending} onClick={(e) => open("restore", e)} /> : null}
            {!isBlank && status === "waiting" ? (
              <>
                {cheque.chequeDate ? (
                  <Act label="Mark deposited" primary disabled={pending} onClick={(e) => open("deposit", e)} />
                ) : (
                  <EditCheque cheque={cheque}>Add the written date first</EditCheque>
                )}
                <Act label="Cancel this cheque" disabled={pending} onClick={(e) => open("cancelled", e)} />
              </>
            ) : null}
            {status === "deposited" ? (
              <>
                <Act label="Realised" primary disabled={pending} onClick={(e) => open("cleared", e)} />
                <Act label="Bounced or unrealised" disabled={pending} onClick={(e) => open("bounced", e)} />
              </>
            ) : null}
            {returned ? <Act label="Mark settled" primary disabled={pending} onClick={(e) => open("settle", e)} /> : null}
            {/* When there is nothing that can be undone (an old record, or dates not kept), it can still go back. */}
            {!isBlank && status !== "waiting" && !undo?.ok && canMove(status, "waiting", cheque.kind) ? <Act label="Move back to waiting" disabled={pending} onClick={(e) => open("waiting", e)} /> : null}
          </HoldWhileSaving>
        </div>
        {error && !sheetUp ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {reminder ? (
          <p style={turn(3)} className={cn("flex items-center gap-2 text-[0.78125rem] text-muted-foreground", motions.rise)}>
            <Bell aria-hidden className="size-3.5" />
            {reminder}
          </p>
        ) : null}
        <div style={turn(4)} className={motions.rise}>
          <PhotoPanel chequeId={cheque.id} photos={photos} document={document} returned={returned} />
        </div>
        {history.length ? (
          <div style={turn(5)} className={cn("rounded-[1.125rem] border bg-card px-4 py-3.5", motions.rise)}>
            <h2 className="mb-1 text-[0.8125rem] font-semibold text-muted-foreground">History</h2>
            <ul className="divide-y text-[0.8125rem]">
              {history.map((h, i) => (
                <li key={`${h.at}-${i}`} className="flex justify-between gap-3 py-2 text-muted-foreground">
                  <span className="min-w-0 break-words">
                    {h.undo ? `Undone: back to ${WORDS[h.to].replace("Moved back to ", "").toLowerCase()}` : WORDS[h.to]}
                    {h.settlementNote && !h.undo ? ` · ${h.settlementNote}` : ""}
                  </span>
                  <b className="shrink-0 font-mono text-xs font-normal text-foreground">{dayMonthIn(!h.undo && h.to === "deposited" && h.depositedOn ? h.depositedOn : !h.undo && h.completedOn ? h.completedOn : dayOf(h.at), today)}</b>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div style={turn(6)} className={cn("flex flex-col gap-2.5", motions.rise)}>
          {move ? (
            <Button type="button" variant="ghost" disabled={pending} className="min-h-11 self-start px-0 text-[0.8125rem] text-muted-foreground underline" onClick={() => run(() => undoChequeMove(fields({})), () => setMotion({}))}>
              Undo the last move
            </Button>
          ) : null}
          <HoldButton label="Hold to delete" seconds={HOLD_SECONDS.undoable} onDone={remove} className="border-status-overdue/45" />
        </div>
      </div>

      <SheetPanel open={sheetUp} onOpenChange={(next) => !next && closeSheet()} title={words?.title ?? ""} crumb={`/ ${cheque.id} / ${sheet ?? ""}`} bare growFrom={pressed}>
        {sheet && words ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!done) submitSheet(new FormData(e.currentTarget));
            }}
            className="flex flex-col gap-3"
          >
            {/* Keeps what is typed to this cheque's own sheet. */}
            <input type="hidden" name="id" value={cheque.id} />
            {isConfirm(sheet) ? <p className="text-[0.8125rem] text-muted-foreground">{CONFIRM[sheet].says(cheque.fromParty)}</p> : null}
            {sheet === "deposit" ? (
              <>
                <p className="text-[0.8125rem] text-muted-foreground">The day you took it to the bank. It stops the reminders and waits for the bank’s answer.</p>
                {day("depositedOn", "Deposited on", cheque.chequeDate ?? undefined)}
              </>
            ) : null}
            {sheet === "settle" ? (
              <>
                {day("completedOn", "Settled on", cheque.depositedOn ?? undefined)}
                <Field label="How it was settled (optional)">
                  <textarea name="settlementNote" maxLength={300} placeholder="Paid in cash" className={textareaClass} />
                </Field>
              </>
            ) : null}
            {sheet === "write" ? (
              <>
                <p className="text-[0.8125rem] text-muted-foreground">What was written on the cheque, and the day it went to the bank.</p>
                <Field label="Amount (LKR)">
                  <Input name="amount" inputMode="decimal" autoComplete="off" required />
                </Field>
                <div className="grid grid-cols-2 gap-2.5">
                  <Field label="Written date">
                    <Input type="date" name="chequeDate" required max={today} />
                  </Field>
                  {day("depositedOn", "Deposited on")}
                </div>
              </>
            ) : null}
            {sheet === "lost" ? (
              <fieldset className="grid grid-cols-2 gap-1 rounded-2xl border bg-background p-1">
                <legend className="sr-only">What happened</legend>
                {(["lost", "damaged"] as const).map((reason, i) => (
                  <label key={reason} className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl text-[0.8125rem] font-semibold text-muted-foreground capitalize has-checked:bg-foreground has-checked:text-background has-focus-visible:ring-2 has-focus-visible:ring-ring">
                    <input type="radio" name="discardReason" value={reason} defaultChecked={i === 0} className="sr-only" />
                    {reason}
                  </label>
                ))}
              </fieldset>
            ) : null}
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <SaveButton type="submit" phase={done ? "saved" : pending ? "saving" : "idle"} onSaved={closeSheet}>
              {words.cta}
            </SaveButton>
          </form>
        ) : null}
      </SheetPanel>
    </Arrival>
  );
}
