"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { TractorHoles } from "@/components/bills/printers";
import { useKeepValuesOnError } from "@/components/shared/use-keep-values-on-error";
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
  | { type: "item"; item: SlipItem; papers?: ReactNode; footer?: ReactNode }
  | { type: "reading"; bill: SlipReading; footer?: ReactNode }
  | { type: "payment"; payment: SlipPayment; footer?: ReactNode };

type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;

const field =
  "h-11 w-full rounded-none border-0 border-b border-dashed border-black/40 bg-transparent px-0 font-mono text-base text-[#161616] placeholder:text-[#8A8A86] focus-visible:border-solid focus-visible:border-black focus-visible:ring-0 md:text-sm dark:bg-transparent";
const select = `${field} cursor-pointer outline-none [&>option]:text-black`;
const tab = (on: boolean) =>
  `min-h-11 flex-1 rounded-lg border text-[0.6875rem] font-semibold uppercase outline-none focus-visible:ring-2 focus-visible:ring-black ${on ? "border-[#161616] bg-[#161616] text-white" : "border-black/40"}`;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col">
      <span className="text-[0.625rem] text-[#5F5F5B] uppercase">{label}</span>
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

/** A form on the slip: keeps the words after a refused save, closes after a good one. */
function SlipForm({ action, save, onClose, children }: { action: Action; save: string; onClose: () => void; children: ReactNode }) {
  const [state, formAction, pending] = useActionState(action, initialActionState);
  const { formRef, onSubmit } = useKeepValuesOnError(state);
  useEffect(() => {
    if (state.ok) onClose();
  }, [state, onClose]);
  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} className="flex flex-col gap-3">
      {children}
      {state.error ? (
        <p role="alert" className="text-[0.8125rem] text-[#B01F27]">
          {state.error}
        </p>
      ) : null}
      <div className="flex gap-2 border-t-2 border-[#161616] pt-2">
        <button type="button" onClick={onClose} className="min-h-11 rounded-lg border border-black/40 px-4 font-sans text-sm font-semibold">
          Cancel
        </button>
        <button type="submit" disabled={pending} className="min-h-11 flex-1 rounded-lg bg-[#161616] font-sans text-sm font-semibold text-white disabled:opacity-60">
          {pending ? "Saving…" : save}
        </button>
      </div>
    </form>
  );
}

const amountField = (value?: string | null) => (
  <Input type="number" name="amount" min={0} step="0.01" inputMode="decimal" defaultValue={value ?? ""} placeholder="optional" className={field} />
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
          <span>{previous}</span>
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
      <SlipForm key={kind} action={kind === "electricity" ? createBill : createBillItem} save="Add to the bill" onClose={onClose}>
        {kind === "electricity" ? <ElectricityFields meters={meters ?? []} today={today} /> : <ItemFields shape={kind} today={today} />}
      </SlipForm>
    </>
  );
}

/** A dark inset on the slip for what the app's own file controls draw. */
function Inset({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="group mt-3">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-[0.6875rem] font-semibold uppercase outline-none focus-visible:ring-2 focus-visible:ring-black [&::-webkit-details-marker]:hidden">
        {label}
        <span aria-hidden className="group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="rounded-xl bg-background p-3 font-sans text-foreground">{children}</div>
    </details>
  );
}

export function BillSlip({ slip, today, canAddItems, meters, onClose }: { slip: Slip; today: string; canAddItems: boolean; meters: SlipMeter[] | null; onClose: () => void }) {
  const title = slip.type === "new" ? "New bill" : slip.type === "payment" ? "Change payment" : "Change bill";
  return (
    <section aria-label={title} className="relative scheme-light bg-[#F5F4F0] px-4 pt-4 pb-4 font-mono text-[#161616] motion-safe:animate-[hub-print-down_0.8s_cubic-bezier(.3,.6,.3,1)_both] lg:bg-[#EDECE6] lg:px-8">
      <TractorHoles />
      <div className="mb-3 flex justify-between text-[0.6875rem] text-[#5F5F5B] uppercase">
        <h2>{title}</h2>
        <span>{dayMonthIn(today, today)}</span>
      </div>
      {slip.type === "new" ? <NewSlip today={today} canAddItems={canAddItems} meters={meters} onClose={onClose} /> : null}
      {slip.type === "item" ? (
        <>
          <SlipForm action={updateBillItem} save="Save" onClose={onClose}>
            <input type="hidden" name="id" value={slip.item.id} />
            <ItemFields shape={slip.item.frequency === "one_off" ? "once" : "repeats"} item={slip.item} today={today} />
          </SlipForm>
          {slip.papers ? <Inset label="Papers">{slip.papers}</Inset> : null}
          {slip.footer}
        </>
      ) : null}
      {slip.type === "reading" ? (
        <>
          <SlipForm action={updateBillReading} save="Save" onClose={onClose}>
            <input type="hidden" name="id" value={slip.bill.id} />
            <p className="text-[0.8125rem] font-medium uppercase">{slip.bill.name}</p>
            <p className="flex justify-between text-[0.6875rem] uppercase">
              <span className="text-[#5F5F5B]">Last bill reading</span>
              <span>{Number(slip.bill.previousReading)}</span>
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
          <SlipForm action={slip.payment.electricity ? updateBillPaid : updateBillPayment} save="Save" onClose={onClose}>
            <input type="hidden" name="id" value={slip.payment.id} />
            <input type="hidden" name="note" value={slip.payment.note ?? ""} />
            <p className="text-[0.8125rem] font-medium uppercase">{slip.payment.name}</p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Amount, LKR">{amountField(slip.payment.amount)}</Field>
              <Field label="Paid on">
                <Input type="date" name="paidDate" required defaultValue={slip.payment.paidDate} className={field} />
              </Field>
            </div>
          </SlipForm>
          {slip.payment.receipts ? <Inset label="Receipt">{slip.payment.receipts}</Inset> : null}
          {slip.footer}
        </>
      ) : null}
    </section>
  );
}
