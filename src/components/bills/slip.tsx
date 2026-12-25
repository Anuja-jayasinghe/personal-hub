"use client";

import { useActionState, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { TractorHoles } from "@/components/bills/printers";
import { SaveButton, type SavePhase } from "@/components/shared/save-button";
import { useKeepValuesOnError } from "@/components/shared/use-keep-values-on-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createBillItem, updateBillItem, updateBillPayment } from "@/features/bills/actions";
import { FREQUENCIES, FREQUENCY_LABELS } from "@/features/bills/schedule";
import { createBill, updateBillPaid, updateBillReading } from "@/features/electricity/actions";
import { electricityDueDate } from "@/features/electricity/dates";
import { initialActionState, type ActionState } from "@/features/shared/types";
import { dayMonthIn, isValidDate } from "@/lib/dates";

/**
 * Bills are added and changed by writing on a slip that comes out of the printer (DECISIONS C259, C260,
 * C355). Essentials show; the rest is under More, which stays in the form when closed so nothing is lost.
 */

export type SlipItem = {
  id: string;
  kind: "bill" | "subscription";
  name: string;
  frequency: "weekly" | "monthly" | "quarterly" | "yearly" | "one_off";
  nextDueDate: string | null;
  anchorDay: number | null;
  amount: string | null;
  autopay: boolean;
  paymentMethod: string | null;
  notes: string | null;
};
export type SlipReading = { id: string; name: string; previousReading: string; currentReading: string; amount: string | null };
export type SlipPayment = { id: string; name: string; amount: string | null; paidDate: string; note: string | null; receipts?: ReactNode; fileCount?: number; electricity?: boolean };
export type SlipMeter = { id: string; label: string; previousReading?: string; previousDate?: string };

export type Slip =
  | { type: "new" }
  | { type: "item"; item: SlipItem; papers?: ReactNode; papersCount?: number; footer?: ReactNode }
  | { type: "reading"; bill: SlipReading; footer?: ReactNode }
  | { type: "payment"; payment: SlipPayment; footer?: ReactNode };

type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;

const field =
  "h-11 w-full rounded-none border-0 border-b border-dashed border-black/40 bg-transparent px-0 font-mono text-[1.0625rem] text-[#161616] placeholder:text-[#8A8A86] focus-visible:border-solid focus-visible:border-black focus-visible:ring-0 md:text-[1.0625rem] dark:bg-transparent";
const select = `${field} cursor-pointer outline-none [&>option]:text-black`;
const tab = (on: boolean) =>
  `min-h-11 flex-1 rounded-lg border text-[0.6875rem] font-semibold uppercase outline-none focus-visible:ring-2 focus-visible:ring-black ${on ? "border-[#161616] bg-[#161616] text-white" : "border-black/40"}`;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col">
      <span className="text-[0.6875rem] text-[#5F5F5B] uppercase">{label}</span>
      {children}
    </label>
  );
}

function More({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className={open ? "flex flex-col gap-3" : "hidden"}>{children}</div>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="min-h-11 self-start text-[0.6875rem] font-semibold uppercase">
        {open ? "− Less" : "+ More"}
      </button>
    </>
  );
}

/** What the form would send, to tell whether anything was changed. */
const written = (form: HTMLFormElement) => JSON.stringify([...new FormData(form)].map(([name, value]) => [name, String(value).trim()]));

/**
 * A form on the slip: keeps the words after a refused save, closes after a good one. It saves as the
 * Electricity forms do (C418, C425, C428): off until something is written, then filling green. `filed` holds
 * forms of its own, so it stands outside this one, above the line; the buttons under the line belong to this one.
 */
function SlipForm({ action, save, onClose, filed, complete = false, children }: { action: Action; save: string; onClose: () => void; filed?: ReactNode; /** Also wait until every needed field is filled. */ complete?: boolean; children: ReactNode }) {
  const id = useId();
  const [state, formAction, pending] = useActionState(action, initialActionState);
  const { formRef, onSubmit } = useKeepValuesOnError(state, true);
  const phase: SavePhase = pending ? "saving" : state.ok ? "saved" : "idle";
  const [ready, setReady] = useState(false);
  const before = useRef("");
  useEffect(() => {
    if (formRef.current) before.current = written(formRef.current);
  }, [formRef]);
  // After React has drawn what the change brings (another meter, another kind of date).
  const check = () =>
    setTimeout(() => {
      const form = formRef.current;
      if (form) setReady(written(form) !== before.current && !(complete && form.querySelector(":invalid")));
    });
  return (
    <div className="flex flex-col gap-3">
      <form
        id={id}
        ref={formRef}
        action={formAction}
        onInput={check}
        onChange={check}
        onClick={check}
        onSubmit={(e) => {
          if (phase !== "idle") e.preventDefault();
          else onSubmit(e);
        }}
        className="flex flex-col gap-3"
      >
        {children}
      </form>
      {filed}
      {phase === "idle" && state.error ? (
        <p role="alert" className="text-[0.8125rem] text-[#B01F27]">
          {state.error}
        </p>
      ) : null}
      <div className="grid grid-cols-[2fr_3fr] gap-2 border-t-2 border-[#161616] pt-3 font-sans">
        <Button type="button" variant="outline" size="lg" onClick={onClose}>
          Cancel
        </Button>
        <SaveButton type="submit" form={id} phase={phase} disabled={!ready} onSaved={onClose}>
          {save}
        </SaveButton>
      </div>
    </div>
  );
}

const amountField = (value?: string | null) => (
  <Input type="number" name="amount" min={0} step="0.01" inputMode="decimal" defaultValue={value?.replace(/\.0+$/, "") ?? ""} placeholder="optional" className={field} />
);

/** A meter reading is up to five whole digits (C260); older decimals show without their fraction. */
const whole = (value: string) => String(Math.floor(Number(value)));

/** The fields of a bill that repeats or comes once. */
function ItemFields({ shape, item, today }: { shape: "repeats" | "once"; item?: SlipItem; today: string }) {
  const [frequency, setFrequency] = useState(item && item.frequency !== "one_off" ? item.frequency : "monthly");
  const monthly = shape === "repeats" && frequency === "monthly";
  return (
    <>
      <Field label="Name">
        <Input name="name" required maxLength={80} defaultValue={item?.name} placeholder={shape === "once" ? "Plumber" : "Dialog fibre"} className={field} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={shape === "once" ? "Amount, LKR" : "Usual amount, LKR"}>{amountField(item?.amount)}</Field>
        {monthly ? (
          <Field label="Arrives on day">
            <Input type="number" name="billDay" required min={1} max={31} step={1} inputMode="numeric" defaultValue={item?.anchorDay ?? Number(today.slice(8, 10))} className={field} />
          </Field>
        ) : (
          <Field label={shape === "once" ? "Due date" : "Next due date"}>
            {/* A paid one-off has no date, and saving it must not give it one. */}
            <Input type="date" name="nextDueDate" required={!item || item.nextDueDate !== null} defaultValue={item ? (item.nextDueDate ?? "") : today} className={field} />
          </Field>
        )}
      </div>
      {shape === "once" ? (
        <>
          <input type="hidden" name="kind" value="bill" />
          <input type="hidden" name="frequency" value="one_off" />
        </>
      ) : null}
      <More>
        {shape === "repeats" ? (
          <div className="grid grid-cols-2 gap-3">
            <Field label="How often">
              <select name="frequency" value={frequency} onChange={(e) => setFrequency(e.target.value as typeof frequency)} className={select}>
                {FREQUENCIES.filter((f) => f !== "one_off").map((f) => (
                  <option key={f} value={f}>
                    {FREQUENCY_LABELS[f]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Type">
              <select name="kind" defaultValue={item?.kind ?? "bill"} className={select}>
                <option value="bill">Bill</option>
                <option value="subscription">Subscription</option>
              </select>
            </Field>
          </div>
        ) : null}
        <Field label="Paid with">
          <Input name="paymentMethod" maxLength={60} defaultValue={item?.paymentMethod ?? ""} placeholder="a label, never a card number" className={field} />
        </Field>
        {shape === "repeats" ? (
          <label className="flex min-h-11 items-center gap-2 text-[0.6875rem] uppercase">
            <input type="checkbox" name="autopay" defaultChecked={item?.autopay ?? false} className="size-4 accent-black" />
            Pays itself (autopay)
          </label>
        ) : null}
        <Field label="Notes">
          <Input name="notes" maxLength={500} defaultValue={item?.notes ?? ""} placeholder="optional" className={field} />
        </Field>
      </More>
    </>
  );
}

function ElectricityFields({ meters, today }: { meters: SlipMeter[]; today: string }) {
  const [meterId, setMeterId] = useState(meters[0]?.id ?? "");
  const meter = meters.find((m) => m.id === meterId);
  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Meter">
        {meters.map((m) => (
          <button key={m.id} type="button" aria-pressed={m.id === meterId} onClick={() => setMeterId(m.id)} className={`${tab(m.id === meterId)} px-3`}>
            {m.label}
          </button>
        ))}
      </div>
      {meter ? <ReadingFields key={meter.id} meter={meter} today={today} /> : <p className="text-[0.8125rem]">Add a meter in Settings first.</p>}
    </>
  );
}

function ReadingFields({ meter, today }: { meter: SlipMeter; today: string }) {
  const [current, setCurrent] = useState("");
  const [previous, setPrevious] = useState(meter.previousReading === undefined ? "" : String(Number(meter.previousReading)));
  const [billDate, setBillDate] = useState(today);
  const used = current && previous ? Number(current) - Number(previous) : null;
  const previousField = (
    <Field label="Last bill reading">
      <Input type="number" name="previousReading" min={0} max={99999} step="any" inputMode="decimal" required value={previous} onChange={(e) => setPrevious(e.target.value)} className={field} />
    </Field>
  );
  return (
    <>
      <input type="hidden" name="meterId" value={meter.id} />
      {meter.previousReading === undefined ? (
        previousField
      ) : (
        <p className="flex justify-between text-[0.6875rem] uppercase">
          <span className="text-[#5F5F5B]">Last bill{meter.previousDate ? ` · ${dayMonthIn(meter.previousDate, today)}` : ""}</span>
          <span>{previous ? whole(previous) : ""}</span>
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="This reading">
          <Input type="number" name="currentReading" min={0} max={99999} step={1} inputMode="numeric" required value={current} onChange={(e) => setCurrent(e.target.value)} className={field} />
        </Field>
        <Field label="Amount, LKR">{amountField()}</Field>
      </div>
      <p className="flex justify-between text-[0.6875rem] uppercase">
        <span className="text-[#5F5F5B]">Used</span>
        <span>{used === null || used < 0 ? "—" : `${Math.round(used * 100) / 100} units`}</span>
      </p>
      {isValidDate(billDate) ? (
        <p className="text-[0.6875rem] text-[#5F5F5B] uppercase">
          Issued {dayMonthIn(billDate, today)} · due {dayMonthIn(electricityDueDate(billDate), today)}
        </p>
      ) : null}
      <More>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Issued">
            <Input type="date" name="billDate" required value={billDate} onChange={(e) => setBillDate(e.target.value)} className={field} />
          </Field>
          <Field label="Reading date">
            <Input type="date" name="readingDate" className={field} />
          </Field>
          {meter.previousReading === undefined ? null : previousField}
          <Field label="Units on the bill">
            <Input type="number" name="units" min={0} step="0.01" inputMode="decimal" placeholder="if the meter was replaced" className={field} />
          </Field>
          <Field label="Paid on">
            <Input type="date" name="paidDate" className={field} />
          </Field>
        </div>
        <Field label="Notes">
          <Input name="notes" maxLength={500} placeholder="optional" className={field} />
        </Field>
      </More>
    </>
  );
}

function NewSlip({ today, canAddItems, meters, onClose }: { today: string; canAddItems: boolean; meters: SlipMeter[] | null; onClose: () => void }) {
  const kinds = [...(canAddItems ? (["repeats", "once"] as const) : []), ...(meters ? (["electricity"] as const) : [])];
  const [kind, setKind] = useState<"repeats" | "once" | "electricity">(kinds[0] ?? "repeats");
  return (
    <>
      <div className="mb-3 flex gap-2" role="group" aria-label="Kind of bill">
        {kinds.map((k) => (
          <button key={k} type="button" aria-pressed={k === kind} onClick={() => setKind(k)} className={tab(k === kind)}>
            {k}
          </button>
        ))}
      </div>
      <SlipForm key={kind} action={kind === "electricity" ? createBill : createBillItem} save="Add to the bill" complete onClose={onClose}>
        {kind === "electricity" ? <ElectricityFields meters={meters ?? []} today={today} /> : <ItemFields shape={kind} today={today} />}
      </SlipForm>
    </>
  );
}

/** What is filed with a bill or a payment: a quiet row, opened on the paper itself. */
function FiledRow({ label, count = 0, children }: { label: string; count?: number; children: ReactNode }) {
  return (
    <details className="group">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-[0.6875rem] text-[#5F5F5B] uppercase outline-none focus-visible:ring-2 focus-visible:ring-black [&::-webkit-details-marker]:hidden">
        {label}
        <span className="rounded-[0.625rem] border border-dashed border-black/45 px-3.5 py-2.5 font-sans text-[0.8125rem] font-semibold text-[#161616] normal-case">
          <span className="group-open:hidden">{count > 0 ? `See ${count}` : "+ Add"}</span>
          <span className="hidden group-open:inline">Close</span>
        </span>
      </summary>
      <div className="pt-2 font-sans">{children}</div>
    </details>
  );
}

export function BillSlip({ slip, today, canAddItems, meters, onClose }: { slip: Slip; today: string; canAddItems: boolean; meters: SlipMeter[] | null; onClose: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  // What opened the slip is gone from the page: the focus goes on to the slip.
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const title = slip.type === "new" ? "New bill" : slip.type === "payment" ? "Change payment" : "Change bill";
  return (
    <section aria-label={title} className="on-paper relative bg-[#F5F4F0] px-4 pt-4 pb-4 font-mono text-[#161616] motion-safe:animate-[hub-print-down_0.8s_cubic-bezier(.3,.6,.3,1)_both] lg:bg-[#EDECE6] lg:px-8">
      <TractorHoles />
      <div className="mb-3 flex justify-between text-[0.6875rem] text-[#5F5F5B] uppercase">
        <h2 ref={heading} tabIndex={-1} className="outline-none">
          {title}
        </h2>
        <span>{dayMonthIn(today, today)}</span>
      </div>
      {slip.type === "new" ? <NewSlip today={today} canAddItems={canAddItems} meters={meters} onClose={onClose} /> : null}
      {slip.type === "item" ? (
        <>
          <SlipForm action={updateBillItem} save="Save" onClose={onClose} filed={slip.papers ? <FiledRow label="Papers" count={slip.papersCount}>{slip.papers}</FiledRow> : null}>
            <input type="hidden" name="id" value={slip.item.id} />
            <ItemFields shape={slip.item.frequency === "one_off" ? "once" : "repeats"} item={slip.item} today={today} />
          </SlipForm>
          {slip.footer}
        </>
      ) : null}
      {slip.type === "reading" ? (
        <>
          <SlipForm action={updateBillReading} save="Save" onClose={onClose}>
            <input type="hidden" name="id" value={slip.bill.id} />
            <p className="text-[1.0625rem] font-medium uppercase">{slip.bill.name}</p>
            <p className="flex justify-between text-[0.6875rem] uppercase">
              <span className="text-[#5F5F5B]">Last bill reading</span>
              <span>{whole(slip.bill.previousReading)}</span>
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="This reading">
                <Input type="number" name="currentReading" min={0} max={99999} step={1} inputMode="numeric" required defaultValue={whole(slip.bill.currentReading)} className={field} />
              </Field>
              <Field label="Amount, LKR">{amountField(slip.bill.amount)}</Field>
            </div>
          </SlipForm>
          {slip.footer}
        </>
      ) : null}
      {slip.type === "payment" ? (
        <>
          <SlipForm action={slip.payment.electricity ? updateBillPaid : updateBillPayment} save="Save" onClose={onClose} filed={slip.payment.receipts ? <FiledRow label="Receipt" count={slip.payment.fileCount}>{slip.payment.receipts}</FiledRow> : null}>
            <input type="hidden" name="id" value={slip.payment.id} />
            <input type="hidden" name="note" value={slip.payment.note ?? ""} />
            <p className="text-[1.0625rem] font-medium uppercase">{slip.payment.name}</p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Amount, LKR">{amountField(slip.payment.amount)}</Field>
              <Field label="Paid on">
                <Input type="date" name="paidDate" required defaultValue={slip.payment.paidDate} className={field} />
              </Field>
            </div>
          </SlipForm>
          {slip.footer}
        </>
      ) : null}
    </section>
  );
}
