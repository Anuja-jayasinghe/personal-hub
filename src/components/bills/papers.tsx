"use client";

import { Plus } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition, type ReactNode } from "react";
import { EveryMonth } from "@/components/bills/every-month";
import { DotMatrixPrinter, ReceiptPrinter } from "@/components/bills/printers";
import { BillSlip, type Slip, type SlipItem, type SlipMeter, type SlipPayment, type SlipReading } from "@/components/bills/slip";
import { HoldButton } from "@/components/shared/hold-button";
import { useUndoToast } from "@/components/shared/undo-toast";
import { Button } from "@/components/ui/button";
import { archiveBillItem, deleteBillItem, deleteBillPayment, markBillItemPaid, unarchiveBillItem } from "@/features/bills/actions";
import type { ArchivedLine, BillsPaper, LaterLine, PaidLine, PaperLine } from "@/features/bills/paper";
import { deleteBill, markBillPaid, markBillUnpaid } from "@/features/electricity/actions";
import { initialActionState } from "@/features/shared/types";
import { dayMonthIn } from "@/lib/dates";

/** What the opened line shows and changes, built on the server. */
export type LineDetail = {
  facts: [string, string][];
  /** A bill or subscription: what its slip is filled with, its payments (newest first) and documents. */
  item?: SlipItem;
  history?: string[];
  papers?: ReactNode;
  /** An electricity bill. */
  reading?: SlipReading;
};

type Props = {
  paper: BillsPaper;
  /** By `item:<id>` or `electricity:<id>`. */
  details: Record<string, LineDetail>;
  /** Every payment of the listed items, by id. */
  payments: Record<string, SlipPayment>;
  today: string;
  can: { items: boolean; electricity: boolean };
  see: { items: boolean; electricity: boolean };
  /** Meters a new electricity bill can be written for, or null when the person may not add one. */
  meters: SlipMeter[] | null;
  notes: string[];
};

type AnyLine = PaperLine | LaterLine | PaidLine | ArchivedLine;

const amountText = (cents: number | null) =>
  cents === null ? "—" : (cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 });

const DESKTOP = "(min-width: 1024px)";
function useDesktop(): boolean {
  return useSyncExternalStore(
    (changed) => {
      const query = window.matchMedia(DESKTOP);
      query.addEventListener("change", changed);
      return () => query.removeEventListener("change", changed);
    },
    () => window.matchMedia(DESKTOP).matches,
    () => false,
  );
}

const idForm = (id: string, key = "id") => {
  const fd = new FormData();
  fd.set(key, id);
  return fd;
};

/** How long a delete waits for Undo before it happens: as long as the message is up. */
const UNDO_MS = 6000;

function whenText(line: PaperLine, today: string): { text: string; tone: string } {
  if (line.date === null) return { text: "NO DUE DATE", tone: "text-[#5F5F5B]" };
  const date = dayMonthIn(line.date, today).toUpperCase();
  const d = line.days;
  if (d === null) return { text: date, tone: "text-[#5F5F5B]" };
  if (d < 0) return { text: `${date} · ${-d} ${d === -1 ? "DAY" : "DAYS"} LATE`, tone: "text-[#B01F27]" };
  const tone = d <= 7 ? "text-[#8A4B00]" : "text-[#5F5F5B]";
  if (line.autopay) return { text: `${date} · AUTOPAY`, tone };
  return { text: `${date} · ${d === 0 ? "TODAY" : d === 1 ? "TOMORROW" : `IN ${d} DAYS`}`, tone };
}

/**
 * The Bills page as two papers (DECISIONS C244, C245, C255–C258, C355): what is to pay comes out of a
 * printer, what is paid this month sits on a till receipt. On a phone the two are one receipt. A line opens
 * in the panel beside the papers on a computer, and under the line on a phone. Adding and changing happen
 * on a slip that comes out where the paper was.
 */
export function BillsPapers({ paper, details, payments, today, can, see, meters, notes }: Props) {
  const desktop = useDesktop();
  const [open, setOpen] = useState<string | null>(null);
  /** What the slip is open for; its content is read from the latest props, so an upload shows at once. */
  const [writing, setWriting] = useState<{ type: "new" } | { type: "item" | "reading" | "payment"; id: string } | null>(null);
  const [groups, setGroups] = useState({ later: false, earlier: false, paid: false, archived: false, month: false });
  const [roll, setRoll] = useState<"paid" | "month">("paid");
  const [error, setError] = useState<string | null>(null);
  /** Lines and payments being deleted: hidden while their Undo is still offered. */
  const [gone, setGone] = useState<readonly string[]>([]);
  const printerRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  /** The line just paid, so it rolls onto the till (C248). */
  const [justPaid, setJustPaid] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const showUndo = useUndoToast();
  const closeSlip = useCallback(() => setWriting(null), []);

  // The slip comes out at the top of the paper: bring it into view from a line further down.
  useEffect(() => {
    if (writing) paperRef.current?.scrollIntoView({ block: "nearest" });
  }, [writing]);

  /** Feeds the paper a little and flashes the printer's light (C258). */
  const feed = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    paperRef.current?.animate([{ transform: "translateY(-14px)" }, { transform: "none" }], { duration: 500, easing: "ease-out" });
    printerRef.current?.animate([{ filter: "none" }, { filter: "brightness(1.7)" }, { filter: "none" }], { duration: 600 });
  };

  const hidden = (l: AnyLine) => gone.includes(l.recordId);
  const toPay = paper.toPay.filter((l) => !hidden(l));
  const later = paper.later.filter((l) => !hidden(l));
  const paid = paper.paid.filter((l) => !hidden(l));
  const earlier = paper.earlierElectricity.filter((l) => !hidden(l));
  const archived = paper.archived.filter((l) => !hidden(l));
  const sum = (lines: readonly { cents: number | null }[]) => lines.reduce((total, l) => total + (l.cents ?? 0), 0);

  // The latest paper, for a link followed after a save has changed the lines.
  const latest = useRef(paper);
  useEffect(() => {
    latest.current = paper;
  }, [paper]);

  // A link to one bill (`/bills#item-…`) opens its line.
  const openFromHash = useCallback(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const paper = latest.current;
    const find = (lines: readonly { anchor: string | null; key: string }[]) => lines.find((l) => l.anchor === id);
    const found = { to: find(paper.toPay), later: find(paper.later), paid: find(paper.paid), earlier: find(paper.earlierElectricity), archived: find(paper.archived) };
    const line = found.to ?? found.later ?? found.paid ?? found.earlier ?? found.archived;
    if (!line) return;
    setWriting(null);
    setOpen(line.key);
    setGroups((g) => ({ ...g, later: g.later || !!found.later, earlier: g.earlier || !!found.earlier, paid: g.paid || !!found.paid, archived: g.archived || !!found.archived }));
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "center" }));
  }, []);

  useEffect(() => {
    const arrived = setTimeout(openFromHash, 0);
    window.addEventListener("hashchange", openFromHash);
    return () => {
      clearTimeout(arrived);
      window.removeEventListener("hashchange", openFromHash);
    };
  }, [openFromHash]);

  const all: AnyLine[] = [...toPay, ...later, ...paid, ...earlier, ...archived];
  const chosen = all.find((l) => l.key === open) ?? (desktop ? toPay[0] : undefined);

  /** Hides `id` at once and deletes it for good when the Undo message has gone. */
  const removeSoon = (id: string, text: string, run: () => Promise<void>) => {
    setWriting(null);
    setOpen(null);
    setError(null);
    setGone((g) => [...g, id]);
    const back = () => setGone((g) => g.filter((x) => x !== id));
    const timer = setTimeout(() => {
      run().catch(() => {
        back();
        setError("That did not delete. Try again.");
      });
    }, UNDO_MS);
    showUndo(text, async () => {
      clearTimeout(timer);
      back();
    });
  };

  const attempt = (run: () => Promise<void>) => {
    setError(null);
    startTransition(async () => {
      try {
        await run();
      } catch {
        setError("That did not save. Try again.");
      }
    });
  };

  const pay = (line: PaperLine | LaterLine) =>
    attempt(async () => {
      if ("kind" in line && line.kind === "electricity") {
        const fd = idForm(line.recordId);
        await markBillPaid(fd);
        feed();
        setJustPaid(`paid-electricity:${line.recordId}`);
        setOpen(desktop ? `paid-electricity:${line.recordId}` : null);
        showUndo(`${line.name} is paid.`, async () => markBillUnpaid(fd));
        return;
      }
      const fd = idForm(line.recordId, "itemId");
      fd.set("paidDate", today);
      fd.set("amount", details[`item:${line.recordId}`]?.item?.amount ?? "");
      const result = await markBillItemPaid(initialActionState, fd);
      if (!result.ok || !result.id) {
        setError(result.error ?? "That did not save. Try again.");
        return;
      }
      const undo = idForm(result.id);
      feed();
      setJustPaid(`paid:${result.id}`);
      setOpen(desktop ? `paid:${result.id}` : null);
      showUndo(`${line.name} is paid.`, () => deleteBillPayment(undo));
    });

  const detailOf = (line: AnyLine) => {
    if ("kind" in line && line.kind === "electricity") return details[`electricity:${line.recordId}`];
    const itemId = "itemId" in line && line.itemId ? line.itemId : line.recordId;
    return details[`item:${itemId}`];
  };

  const editPayment = (id: string) => setWriting({ type: "payment", id });

  const change = (line: AnyLine) => {
    const detail = detailOf(line);
    if (detail?.reading) setWriting(line.key.startsWith("paid-electricity:") ? { type: "payment", id: detail.reading.id } : { type: "reading", id: detail.reading.id });
    else if (detail?.item) setWriting({ type: "item", id: detail.item.id });
  };

  /** "Not paid" for a payment of any month, or for a paid electricity bill. */
  const notPaid = (id: string, name: string, paidDate: string, electricity: boolean) => {
    if (!electricity) {
      removeSoon(id, `${name} is not paid.`, () => deleteBillPayment(idForm(id)));
      return;
    }
    attempt(async () => {
      await markBillUnpaid(idForm(id));
      setWriting(null);
      setOpen(null);
      showUndo(`${name} is not paid.`, async () => {
        const fd = idForm(id);
        fd.set("paidDate", paidDate);
        await markBillPaid(fd);
      });
    });
  };

  const slipFor = (): Slip | null => {
    if (!writing) return null;
    if (writing.type === "new") return writing;
    if (writing.type === "payment") {
      const own = payments[writing.id];
      const bill = details[`electricity:${writing.id}`]?.reading;
      const paidLine = [...paid, ...earlier].find((l) => l.recordId === writing.id);
      const payment: SlipPayment | undefined =
        own ?? (bill && paidLine ? { id: bill.id, name: bill.name, amount: bill.amount, paidDate: paidLine.paidDate, note: null, electricity: true } : undefined);
      if (!payment || gone.includes(payment.id)) return null;
      return {
        type: "payment",
        payment,
        footer: (
          <div className="mt-2 flex flex-col gap-2 font-sans text-sm font-semibold">
            {payment.electricity ? (
              <button type="button" className="min-h-11 rounded-lg border border-black/40" onClick={() => setWriting({ type: "reading", id: payment.id })}>
                Change bill
              </button>
            ) : null}
            <button type="button" className="min-h-11 rounded-lg border border-black/40" onClick={() => notPaid(payment.id, payment.name, payment.paidDate, !!payment.electricity)}>
              Not paid
            </button>
          </div>
        ),
      };
    }
    if (writing.type === "reading") {
      const bill = details[`electricity:${writing.id}`]?.reading;
      if (!bill) return null;
      return {
        type: "reading",
        bill,
        footer: <HoldButton paper label="Hold to delete" seconds={1.2} className="mt-3 font-sans" onDone={() => removeSoon(bill.id, `${bill.name} deleted.`, () => deleteBill(idForm(bill.id)))} />,
      };
    }
    const detail = details[`item:${writing.id}`];
    const item = detail?.item;
    if (!item) return null;
    return {
      type: "item",
      item,
      papers: detail.papers,
      footer: (
        <div className="mt-3 flex flex-col gap-2 font-sans">
          <button
            type="button"
            className="min-h-11 rounded-lg border border-black/40 text-sm font-semibold"
            onClick={() =>
              attempt(async () => {
                await archiveBillItem(idForm(item.id));
                setWriting(null);
                setOpen(null);
                showUndo(`${item.name} is archived.`, () => unarchiveBillItem(idForm(item.id)));
              })
            }
          >
            Archive
          </button>
          <HoldButton paper label="Hold to delete" seconds={1.2} onDone={() => removeSoon(item.id, `${item.name} deleted.`, () => deleteBillItem(idForm(item.id)))} />
        </div>
      ),
    };
  };
  const slip = slipFor();

  const panel = (line: AnyLine) => {
    const detail = detailOf(line);
    const isPaid = "paidDate" in line;
    const isArchived = line.key.startsWith("archived:");
    const electricity = "kind" in line && line.kind === "electricity";
    const may = electricity ? can.electricity : can.items;
    const settles = "settles" in line ? line.settles : null;
    const shown = "date" in line ? line.date : "when" in line && line.when.state !== "finished" ? line.when.date : null;
    const payLabel = settles && shown && settles !== shown ? `Mark ${dayMonthIn(settles, today)} paid` : "Mark paid";
    const receipt = isPaid && !electricity ? payments[line.recordId] : undefined;

    return (
      <div className="flex flex-col gap-3 font-sans text-foreground">
        <div>
          <h2 className="text-[17px] leading-snug font-semibold break-words">{line.name}</h2>
          <p className="mt-1 font-mono text-4xl font-medium tabular-nums">{amountText(line.cents)}</p>
        </div>
        {may ? (
          <div className="flex gap-2">
            {isPaid ? (
              <>
                <Button type="button" variant="outline" size="lg" disabled={pending} onClick={() => notPaid(line.recordId, line.name, line.paidDate, electricity)}>
                  Not paid
                </Button>
                <Button type="button" variant="outline" size="lg" className="flex-1" onClick={() => (electricity ? change(line) : editPayment(line.recordId))}>
                  Change
                </Button>
              </>
            ) : isArchived ? (
              <>
                <Button type="button" size="lg" className="flex-1" disabled={pending} onClick={() => attempt(async () => unarchiveBillItem(idForm(line.recordId)))}>
                  Bring back
                </Button>
                <HoldButton label="Hold to delete" seconds={1.2} className="flex-1" onDone={() => removeSoon(line.recordId, `${line.name} deleted.`, () => deleteBillItem(idForm(line.recordId)))} />
              </>
            ) : (
              <>
                <Button type="button" variant="outline" size="lg" className={settles === null ? "flex-1" : ""} onClick={() => change(line)}>
                  Change
                </Button>
                {settles !== null ? (
                  <Button type="button" size="lg" className="flex-1" disabled={pending} onClick={() => pay(line as PaperLine)}>
                    {pending ? "Saving…" : payLabel}
                  </Button>
                ) : null}
              </>
            )}
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {detail?.facts.length ? (
          <dl className="text-[13px]">
            {detail.facts.map(([label, value], i) => (
              <div key={i} className="flex justify-between gap-3 border-b border-border py-2">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right font-mono break-words">{value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {detail?.papers ? (
          <details>
            <summary className="min-h-11 cursor-pointer py-2.5 text-sm text-muted-foreground hover:text-foreground">Papers</summary>
            {detail.papers}
          </details>
        ) : null}
        {receipt?.fileCount ? (
          <details>
            <summary className="min-h-11 cursor-pointer py-2.5 text-sm text-muted-foreground hover:text-foreground">Receipt</summary>
            {receipt.receipts}
          </details>
        ) : null}
        {detail?.history?.length ? (
          <div className="text-[13px]">
            <h3 className="text-xs text-muted-foreground">Paid before</h3>
            <ul className="max-h-56 overflow-y-auto">
              {detail.history
                .filter((id) => !gone.includes(id) && payments[id])
                .map((id) => (
                  <li key={id}>
                    <button type="button" disabled={!can.items} onClick={() => editPayment(id)} className="flex min-h-10 w-full justify-between gap-3 border-b border-border text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <span className="self-center">{dayMonthIn(payments[id].paidDate, today)}</span>
                      <span className="self-center font-mono tabular-nums">{payments[id].amount === null ? "—" : amountText(Math.round(Number(payments[id].amount) * 100))}</span>
                    </button>
                    {!can.items && payments[id].fileCount ? payments[id].receipts : null}
                  </li>
                ))}
            </ul>
          </div>
        ) : null}
      </div>
    );
  };

  const row = (line: AnyLine, sub: string, tone: string, struck = false) => {
    const expanded = chosen?.key === line.key;
    return (
      <li key={line.key} id={line.anchor ?? undefined} className={`scroll-mt-24 border-b border-dashed border-black/25 ${line.key === justPaid ? "motion-safe:animate-[hub-roll-in_0.6s_ease-out_0.2s_both]" : ""}`}>
        <button
          type="button"
          aria-expanded={desktop ? undefined : expanded}
          aria-pressed={desktop ? expanded : undefined}
          onClick={() => {
            setError(null);
            setWriting(null);
            setOpen(!desktop && expanded ? null : line.key);
          }}
          className={`flex min-h-[50px] w-full items-center gap-2.5 px-1 py-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-black ${desktop && expanded ? "bg-black/[0.06] shadow-[inset_3px_0_0_#2E66C9]" : ""}`}
        >
          <span className="min-w-0 flex-1">
            <span className={`line-clamp-2 text-[13px] font-medium break-words uppercase ${struck ? "text-[#5F5F5B] line-through" : ""}`}>{line.name}</span>
            <span className={`mt-0.5 block text-[11px] ${tone}`}>{sub}</span>
          </span>
          <span className={`text-base font-medium tabular-nums ${struck ? "text-[#5F5F5B] line-through" : ""}`}>{amountText(line.cents)}</span>
        </button>
        {!desktop && expanded && !slip ? <div className="mb-3 rounded-xl bg-background p-3">{panel(line)}</div> : null}
      </li>
    );
  };

  const group = (name: keyof typeof groups, label: string, right: string, content: ReactNode, className = "") => (
    <div className={className}>
      <button
        type="button"
        aria-expanded={groups[name]}
        onClick={() => setGroups((g) => ({ ...g, [name]: !g[name] }))}
        className="flex min-h-11 w-full items-center justify-between gap-3 px-1 text-left text-[11px] font-medium uppercase outline-none focus-visible:ring-2 focus-visible:ring-black"
      >
        <span>
          {label} {groups[name] ? "▴" : "▾"}
        </span>
        <span className="text-sm tabular-nums">{right}</span>
      </button>
      {groups[name] ? <div className="border-t border-dashed border-black/25">{content}</div> : null}
    </div>
  );

  const laterText = (l: LaterLine) =>
    l.when.state === "finished" ? "DONE" : `${l.when.state === "next" ? "NEXT" : "PAYABLE FROM"} ${dayMonthIn(l.when.date, today).toUpperCase()}`;
  const paidRow = (l: PaidLine) => row(l, `PAID ${dayMonthIn(l.paidDate, today).toUpperCase()}`, "text-[#5F5F5B]", true);
  const date = dayMonthIn(today, today).toUpperCase();
  const dashed = "border-b border-dashed border-black/25";
  const canAdd = can.items || meters !== null;
  const rollTab = (name: "paid" | "month", label: string) => (
    <button type="button" aria-pressed={roll === name} onClick={() => setRoll(name)} className={`min-h-9 flex-1 text-[11px] font-medium uppercase ${roll === name ? "border-b-2 border-[#161616]" : "text-[#5F5F5B]"}`}>
      {label}
    </button>
  );

  const toPayPaper = (
    <section id="electricity" aria-labelledby="to-pay-title" className="relative scroll-mt-24 bg-[#F5F4F0] px-4 pt-4 pb-1 font-mono text-[#161616] motion-safe:animate-[hub-print-down_1.4s_cubic-bezier(.3,.6,.3,1)_both] lg:bg-[#EDECE6] lg:px-8">
      <span aria-hidden className="absolute inset-y-0 left-0 hidden w-[22px] border-r border-dashed border-black/35 bg-[radial-gradient(circle_at_50%_9px,#000_0_4px,transparent_4.5px)] bg-[length:22px_18px] lg:block" />
      <span aria-hidden className="absolute inset-y-0 right-0 hidden w-[22px] border-l border-dashed border-black/35 bg-[radial-gradient(circle_at_50%_9px,#000_0_4px,transparent_4.5px)] bg-[length:22px_18px] lg:block" />
      <div className="flex justify-between text-[11px] text-[#5F5F5B]">
        <h2 id="to-pay-title">TO PAY</h2>
        <span>{date}</span>
      </div>
      <p aria-live="polite" className="flex items-baseline justify-center gap-2 border-b-2 border-[#161616] pt-1.5 pb-2.5 lg:justify-end">
        <span className="text-[40px] leading-none font-medium break-all tabular-nums">{amountText(sum(toPay))}</span>
        <span className="text-[11px] text-[#5F5F5B]">LKR</span>
      </p>
      {notes.map((note) => (
        <p key={note} className="pt-2 text-[11px] text-[#5F5F5B]">
          {note}
        </p>
      ))}
      {toPay.length === 0 ? <p className={`${dashed} py-4 text-center text-[13px]`}>Nothing to pay.</p> : null}
      <ul className="lg:[&>li:nth-child(even)]:bg-[#E2E8DC]">
        {toPay.map((l) => {
          const when = whenText(l, today);
          return row(l, when.text, when.tone);
        })}
      </ul>
      {later.length > 0 ? group("later", "Later", String(later.length), <ul>{later.map((l) => row(l, laterText(l), "text-[#5F5F5B]"))}</ul>, dashed) : null}
      {earlier.length > 0 ? group("earlier", "Earlier electricity bills", String(earlier.length), <ul>{earlier.map(paidRow)}</ul>, dashed) : null}
      {archived.length > 0 ? group("archived", "Archived", String(archived.length), <ul>{archived.map((l) => row(l, "ARCHIVED", "text-[#5F5F5B]"))}</ul>) : null}
    </section>
  );

  return (
    <div id="bill-items" className="flex flex-col gap-3">
      {canAdd ? (
        <Button type="button" className="self-end rounded-full" onClick={() => setWriting({ type: "new" })}>
          <Plus aria-hidden /> Add a bill
        </Button>
      ) : null}
      <div className="grid items-start justify-items-center gap-x-6 lg:grid-cols-[minmax(0,440px)_minmax(0,290px)_minmax(240px,1fr)]">
        {/* To pay */}
        <div className="flex w-full max-w-[440px] flex-col items-center">
          <DotMatrixPrinter className="-mb-2 hidden lg:block" />
          <div ref={printerRef} className="-mb-1 w-full lg:hidden">
            <ReceiptPrinter className="mx-auto max-w-[440px]" />
          </div>
          <div className="w-[calc(100%-1.5rem)] overflow-hidden lg:w-full">
            <div ref={paperRef} className="scroll-mt-24">
              {error && (slip || !chosen) ? (
                <p role="alert" className="bg-[#F5F4F0] px-4 py-2 font-mono text-[13px] text-[#B01F27]">
                  {error}
                </p>
              ) : null}
              {slip ? <BillSlip key={"id" in writing! ? `${writing.type}-${writing.id}` : "new"} slip={slip} today={today} canAddItems={can.items} meters={meters} onClose={closeSlip} /> : toPayPaper}
            </div>
          </div>
        </div>

        {/* Paid this month: the end of the same receipt on a phone, its own till roll on a computer. */}
        <div className={`flex w-full max-w-[440px] flex-col items-center lg:max-w-[290px] lg:pt-24 ${slip && !desktop ? "hidden" : ""}`}>
          <div className="w-[calc(100%-1.5rem)] overflow-hidden lg:w-full">
            <section aria-label="Paid this month" className="bg-[#F5F4F0] px-4 pt-1 pb-3 font-mono text-[#161616] lg:pt-3 lg:motion-safe:animate-[hub-print-up_1.4s_cubic-bezier(.3,.6,.3,1)_both]">
              {desktop ? (
                <>
                  <div className="mb-2 flex gap-2">
                    {rollTab("paid", "Paid this month")}
                    {see.items ? rollTab("month", "Every month") : null}
                  </div>
                  {roll === "paid" ? (
                    <>
                      <ul className="border-t border-dashed border-black/25">{paid.map(paidRow)}</ul>
                      <p className="flex items-baseline justify-between pt-2.5">
                        <span className="text-[11px]">TOTAL PAID</span>
                        <span className="text-lg font-medium tabular-nums">{amountText(sum(paid))}</span>
                      </p>
                    </>
                  ) : (
                    <EveryMonth monthly={paper.monthly} paidByMonth={paper.paidByMonth} electricity={see.electricity} />
                  )}
                </>
              ) : (
                <>
                  {group("paid", "Paid this month", amountText(sum(paid)), <ul>{paid.map(paidRow)}</ul>, dashed)}
                  {see.items ? group("month", "Every month", amountText(paper.monthly.total - (paper.monthly.total % 100)), <EveryMonth monthly={paper.monthly} paidByMonth={paper.paidByMonth} electricity={see.electricity} />) : null}
                </>
              )}
            </section>
            <div aria-hidden className="h-2.5 bg-[#F5F4F0] [mask-image:linear-gradient(135deg,#000_25%,transparent_25%),linear-gradient(225deg,#000_25%,transparent_25%)] [mask-size:12px_20px] lg:hidden" />
          </div>
          <ReceiptPrinter flipped className="-mt-2 hidden max-w-[304px] lg:block" />
        </div>

        {/* The opened line, on a computer. */}
        {desktop && chosen && !slip ? (
          <aside aria-label="Opened bill" className="w-full self-start rounded-[18px] border border-border bg-card p-4">
            {panel(chosen)}
          </aside>
        ) : null}
      </div>
    </div>
  );
}
