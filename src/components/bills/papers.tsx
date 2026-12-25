"use client";

import { ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useBillSlip } from "@/components/bills/add-bill";
import { EveryMonth } from "@/components/bills/every-month";
import { MonthSummaryCard } from "@/components/bills/month-summary";
import { DotMatrixPrinter, PhonePrinter, ReceiptPrinter, TractorHoles } from "@/components/bills/printers";
import { BillSlip, type Slip, type SlipItem, type SlipMeter, type SlipPayment, type SlipReading } from "@/components/bills/slip";
import { HoldButton } from "@/components/shared/hold-button";
import { useUndoToast } from "@/components/shared/undo-toast";
import { Button } from "@/components/ui/button";
import { archiveBillItem, deleteBillItem, deleteBillPayment, markBillItemPaid, unarchiveBillItem } from "@/features/bills/actions";
import { monthSummary, paperDate, type ArchivedLine, type BillsPaper, type LaterLine, type PaidLine, type PaperLine } from "@/features/bills/paper";
import type { LinePrint } from "@/features/bills/print";
import { deleteBill, markBillPaid, markBillUnpaid } from "@/features/electricity/actions";
import { initialActionState } from "@/features/shared/types";
import { dayMonthIn, monthOf } from "@/lib/dates";
import { formatMonth, monthName, plainAmount } from "@/lib/format";

/** What the opened line shows and changes, built on the server. */
export type LineDetail = {
  facts: [string, string][];
  /** A bill or subscription: what its slip is filled with, its payments (newest first) and documents. */
  item?: SlipItem;
  history?: string[];
  papers?: ReactNode;
  papersCount?: number;
  /** An electricity bill. */
  reading?: SlipReading;
};

type Props = {
  paper: BillsPaper;
  /** By `item:<id>` or `electricity:<id>`. */
  details: Record<string, LineDetail>;
  /** What the invoice prints under each owed or paid line, by its key. */
  prints: Record<string, LinePrint>;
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
  cents === null ? "—" : plainAmount(cents / 100);

/** The bolt after an electricity bill's name (boards Bl, Bm); the name already says it. */
const Bolt = () => (
  <svg aria-hidden viewBox="0 0 10 14" className="ml-1.5 inline-block h-3 w-auto align-[-1px]" fill="currentColor">
    <path d="M6 0L0 8h5L4 14l6-8H5z" />
  </svg>
);

/** A row that opens what is filed with a bill: its name, how many, and our own arrow. */
function Filed({ label, count, children }: { label: string; count: number; children: ReactNode }) {
  return (
    <details className="group -mt-3 text-[0.8125rem]">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 border-b border-border outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <span className="flex-1 text-muted-foreground">{label}</span>
        <span className="font-mono">{count}</span>
        <ChevronDown aria-hidden className="size-4 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="pt-3">{children}</div>
    </details>
  );
}

/** The slip tears off and falls (C355, board Bm); the paper that follows must be drawn before `clear` runs. */
async function tearOff(): Promise<() => void> {
  const paper = document.querySelector<HTMLElement>("#bill-items [data-paper]");
  const clip = paper?.parentElement;
  if (!paper || !clip || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  clip.style.overflow = "visible";
  const fall = paper.animate(
    [
      { transform: "none", opacity: 1 },
      { transform: "translateY(16px) rotate(1.5deg)", opacity: 1, offset: 0.22 },
      { transform: "translateY(620px) rotate(9deg)", opacity: 0 },
    ],
    { duration: 640, easing: "cubic-bezier(.5,0,.8,.6)", fill: "forwards" },
  );
  await fall.finished.catch(() => {});
  return () => {
    clip.style.overflow = "";
    fall.cancel();
  };
}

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
  const date = paperDate(line.date, today).toUpperCase();
  const d = line.days;
  if (d === null) return { text: date, tone: "text-[#5F5F5B]" };
  if (d < 0) return { text: `${date} · ${-d} ${d === -1 ? "DAY" : "DAYS"} LATE`, tone: "text-[#B01F27]" };
  const tone = d <= 7 ? "text-[#8A4B00]" : "text-[#5F5F5B]";
  if (line.autopay) return { text: `${date} · AUTOPAY`, tone };
  return { text: `${date} · ${d === 0 ? "TODAY" : d === 1 ? "TOMORROW" : `IN ${d} DAYS`}`, tone };
}

/** The same day in words for the opened bill's card: "Due 24 Dec · in 3 days". */
function dueText(line: PaperLine | LaterLine, today: string): { text: string; tone: string } {
  const grey = "text-muted-foreground";
  if ("when" in line) {
    if (line.when.state === "finished") return { text: "Done", tone: grey };
    return { text: `${line.when.state === "next" ? "Next" : "Payable from"} ${paperDate(line.when.date, today)}`, tone: grey };
  }
  if (line.date === null) return { text: "No due date", tone: grey };
  const date = `Due ${paperDate(line.date, today)}`;
  const d = line.days;
  if (d === null) return { text: date, tone: grey };
  if (d < 0) return { text: `${date} · ${-d} ${d === -1 ? "day" : "days"} late`, tone: "text-status-overdue" };
  const when = d === 0 ? "today" : d === 1 ? "tomorrow" : `in ${d} days`;
  return { text: `${date} · ${line.autopay ? "autopay, " : ""}${when}`, tone: d <= 7 ? "text-status-soon" : grey };
}

/** Up to this many bills, the invoice prints the details of each; a longer month is long enough without (C431). */
const DETAILED = 5;

/** The green lines of the empty paper, each 1.4375rem high. */
const ruled = "-mx-2 bg-[repeating-linear-gradient(#E2E8DC_0_1.4375rem,transparent_1.4375rem_2.875rem)]";

const sumText = (lines: readonly { cents: number | null }[]) =>
  amountText(lines.length > 0 && lines.every((l) => l.cents === null) ? null : lines.reduce((total, l) => total + (l.cents ?? 0), 0));

/** The torn edge of the receipt. */
const torn = "h-2.5 bg-[#F5F4F0] [mask-image:linear-gradient(135deg,#000_25%,transparent_25%),linear-gradient(225deg,#000_25%,transparent_25%)] [mask-size:0.75rem_1.25rem] lg:bg-[#F7F6F2]";

/**
 * The Bills page as two papers (DECISIONS C244, C245, C255–C258, C355): what is to pay comes out of a
 * printer, what is paid this month sits on a till receipt. On a phone the two are one receipt. A line opens
 * in the panel beside the papers on a computer, and under the line on a phone. Adding and changing happen
 * on a slip that comes out where the paper was. Past months (C430): on a computer the invoice turns back, on
 * a phone the paid part of the receipt does; the panel sums the month up while no line is open. On a computer
 * the invoice prints like a real one (C431): details under each bill, the totals, then empty ruled paper.
 */
export function BillsPapers({ paper, details, prints, payments, today, can, see, meters, notes }: Props) {
  const desktop = useDesktop();
  const [open, setOpen] = useState<string | null>(null);
  /** The slip's content is read from the latest props, so an upload shows at once. */
  const { writing, setWriting } = useBillSlip();
  /** Later stands open while nothing is owed (C429), until you fold it yourself. */
  const [groups, setGroups] = useState<{ later: boolean | null; paid: boolean; archived: boolean }>({ later: null, paid: false, archived: false });
  /** The month looked at, or null for this month. */
  const [month, setMonth] = useState<string | null>(null);
  /** On a phone Every month is a sheet of its own (boards Bm). */
  const [monthSheet, setMonthSheet] = useState(false);
  /** Past the first print, the stamp comes sooner. */
  const [turned, setTurned] = useState(false);
  const [rollTo, setRollTo] = useState<"paid" | "month" | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Lines and payments being deleted: hidden while their Undo is still offered. */
  const [gone, setGone] = useState<readonly string[]>([]);
  const printerRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  /** The line just paid, so it rolls onto the till (C248). */
  const [justPaid, setJustPaid] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const showUndo = useUndoToast();
  const closeSlip = () => {
    // A new bill is on this month's paper.
    if (writing?.type === "new") setMonth(null);
    setWriting(null);
  };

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
  const months = paper.months.map((m) => ({ ...m, lines: m.lines.filter((l) => !hidden(l)) }));
  const paid = months[0].lines;
  const at = Math.max(0, months.findIndex((m) => m.month === month));
  const viewed = months[at];
  const archived = paper.archived.filter((l) => !hidden(l));
  const nothingOwed = toPay.length === 0;
  /** Everything of this month is paid: it stays on the invoice under a stamp (C429). */
  const allPaid = nothingOwed && paid.length > 0;
  /** The invoice of a past month; a phone keeps what is owed now on top. */
  const past = desktop && at > 0;
  /** A bill of that month that is still owed keeps the stamp away. */
  const stamped = past ? viewed.lines.length > 0 && !toPay.some((l) => l.date !== null && monthOf(l.date) === viewed.month) : allPaid;
  // When the invoice lists what was paid, the till has more to say with Every month.
  const roll = rollTo ?? ((nothingOwed || past) && see.items ? "month" : "paid");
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
    const paidIn = paper.months.find((m) => find(m.lines));
    const found = { to: find(paper.toPay), later: find(paper.later), paid: paidIn && find(paidIn.lines), archived: find(paper.archived) };
    const line = found.to ?? found.later ?? found.paid ?? found.archived;
    if (!line) return;
    setWriting(null);
    setMonthSheet(false);
    setMonth(line === found.paid ? paidIn!.month : null);
    setOpen(line.key);
    setGroups((g) => ({ ...g, later: found.later ? true : g.later, paid: g.paid || !!found.paid, archived: g.archived || !!found.archived }));
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "center" }));
  }, [setWriting]);

  useEffect(() => {
    const arrived = setTimeout(openFromHash, 0);
    window.addEventListener("hashchange", openFromHash);
    return () => {
      clearTimeout(arrived);
      window.removeEventListener("hashchange", openFromHash);
    };
  }, [openFromHash]);

  const all: AnyLine[] = [...toPay, ...later, ...months.flatMap((m) => m.lines), ...archived];
  const chosen = all.find((l) => l.key === open);

  /** Turns to an older (1) or newer (-1) month; on a computer the paper prints again. */
  const turn = (by: 1 | -1) => {
    const to = months[at + by];
    if (!to) return;
    setMonth(at + by === 0 ? null : to.month);
    setTurned(true);
    setOpen(null);
    setGroups((g) => ({ ...g, paid: at + by > 0 }));
    if (desktop && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) paperRef.current?.animate([{ transform: "translateY(-100%)" }, { transform: "none" }], { duration: 620, easing: "cubic-bezier(.25,.7,.2,1)" });
  };
  const turnButton = (by: 1 | -1) => {
    const Icon = by === 1 ? ChevronLeft : ChevronRight;
    // Only the symbol shows, so keyboard focus colours and thickens it instead of boxing it.
    return (
      <button type="button" aria-label={by === 1 ? "Month before" : "Month after"} disabled={!months[at + by]} onClick={() => turn(by)} className="grid size-11 shrink-0 place-items-center text-[#161616] outline-none focus-visible:text-[#2F62B8] focus-visible:[&>svg]:stroke-[4] disabled:opacity-25">
        <Icon aria-hidden className="size-4" strokeWidth={2.4} />
      </button>
    );
  };

  /** Hides `id` at once and deletes it for good when the Undo message has gone. */
  const removeSoon = async (id: string, text: string, run: () => Promise<void>, tear = false) => {
    const clear = tear ? await tearOff() : null;
    flushSync(() => {
      setWriting(null);
      setOpen(null);
      setError(null);
      setGone((g) => [...g, id]);
    });
    clear?.();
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
      const paidLine = months.flatMap((m) => m.lines).find((l) => l.recordId === writing.id);
      const payment: SlipPayment | undefined =
        own ?? (bill && paidLine ? { id: bill.id, name: bill.name, amount: bill.amount, paidDate: paidLine.paidDate, note: null, electricity: true } : undefined);
      if (!payment || gone.includes(payment.id)) return null;
      return {
        type: "payment",
        payment,
        footer: (
          <div className="mt-2 grid auto-cols-fr grid-flow-col gap-2 font-sans">
            {payment.electricity ? (
              <Button type="button" variant="outline" size="lg" onClick={() => setWriting({ type: "reading", id: payment.id })}>
                Change bill
              </Button>
            ) : null}
            <Button type="button" variant="outline" size="lg" onClick={() => notPaid(payment.id, payment.name, payment.paidDate, !!payment.electricity)}>
              Not paid
            </Button>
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
        footer: <HoldButton paper label="Hold to delete" seconds={1.2} className="mt-2 min-h-12 rounded-xl font-sans text-[0.9375rem]" onDone={() => removeSoon(bill.id, `${bill.name} deleted.`, () => deleteBill(idForm(bill.id)), true)} />,
      };
    }
    const detail = details[`item:${writing.id}`];
    const item = detail?.item;
    if (!item) return null;
    return {
      type: "item",
      item,
      papers: detail.papers,
      papersCount: detail.papersCount,
      footer: (
        <div className="mt-2 grid grid-cols-2 gap-2 font-sans">
          <Button
            type="button"
            variant="outline"
            size="lg"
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
          </Button>
          <HoldButton paper label="Hold to delete" seconds={1.2} className="min-h-12 rounded-xl text-[0.9375rem]" onDone={() => removeSoon(item.id, `${item.name} deleted.`, () => deleteBillItem(idForm(item.id)), true)} />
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

    const day = isPaid ? { text: `Paid ${dayMonthIn(line.paidDate, today)}`, tone: "text-muted-foreground" } : isArchived ? { text: "Archived", tone: "text-muted-foreground" } : dueText(line as PaperLine | LaterLine, today);

    const facts = detail?.facts.length ? (
      <dl className="text-[0.8125rem] max-lg:font-mono max-lg:text-[0.6875rem] max-lg:uppercase">
        {detail.facts.map(([label, value], i) => (
          <div key={i} className="flex justify-between gap-3 border-border py-2 max-lg:py-0.5 lg:border-b">
            <dt className="shrink-0 text-muted-foreground">{label}</dt>
            <dd className="min-w-0 text-right font-mono break-words">{value}</dd>
          </div>
        ))}
      </dl>
    ) : null;

    return (
      <div className="flex flex-col gap-3 font-sans text-foreground">
        {/* On a phone the line above already says these. */}
        <div className="max-lg:sr-only">
          <h2 className="text-[1.0625rem] leading-snug font-semibold break-words lg:pr-9">{line.name}</h2>
          <p className={`mt-1 font-mono text-xs ${day.tone}`}>{day.text}</p>
          <p className="mt-3 font-mono text-[2.125rem] leading-none font-medium tabular-nums">{amountText(line.cents)}</p>
        </div>
        {/* On a phone they are written on the paper, above the buttons (board Bm). */}
        {desktop ? null : facts}
        {may ? (
          <div className="flex flex-wrap gap-2">
            {isPaid ? (
              <>
                <Button type="button" variant="outline" size="lg" disabled={pending} onClick={() => notPaid(line.recordId, line.name, line.paidDate, electricity)}>
                  Not paid
                </Button>
                <Button type="button" size="lg" className="flex-1" onClick={() => (electricity ? change(line) : editPayment(line.recordId))}>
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
        {desktop ? facts : null}
        {/* With nothing filed, only someone who can add a paper needs the row. */}
        {detail?.papers && (detail.papersCount || can.items) ? (
          <Filed label="Papers" count={detail.papersCount ?? 0}>
            {detail.papers}
          </Filed>
        ) : null}
        {receipt?.fileCount ? (
          <Filed label="Receipt" count={receipt.fileCount}>
            {receipt.receipts}
          </Filed>
        ) : null}
        {detail?.history?.length ? (
          <div className="text-[0.8125rem]">
            <h3 className="text-xs text-muted-foreground">Paid before</h3>
            <ul className="max-h-56 overflow-y-auto">
              {detail.history
                .filter((id) => !gone.includes(id) && payments[id])
                .map((id) => (
                  <li key={id}>
                    <button type="button" disabled={!can.items} onClick={() => editPayment(id)} className="flex min-h-10 w-full justify-between pointer-coarse:min-h-11 gap-3 border-b border-border text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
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

  const row = (line: AnyLine, sub: string, tone: string, struck = false, printed?: string[]) => {
    const expanded = chosen?.key === line.key;
    return (
      <li key={line.key} id={line.anchor ?? undefined} className={`scroll-mt-24 border-b border-dashed border-black/25 lg:-mx-2 ${line.key === justPaid ? "motion-safe:animate-[hub-roll-in_0.6s_ease-out_0.2s_both]" : ""}`}>
        <button
          type="button"
          aria-expanded={desktop ? undefined : expanded}
          aria-pressed={desktop ? expanded : undefined}
          onClick={() => {
            setError(null);
            setWriting(null);
            setOpen(expanded ? null : line.key);
          }}
          className={`flex min-h-[3.125rem] w-full items-center gap-2.5 py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-black lg:min-h-[2.875rem] lg:px-2 ${desktop && expanded ? "shadow-[inset_0.1875rem_0_0_#2F62B8]" : ""}`}
        >
          <span className="min-w-0 flex-1">
            <span className={`line-clamp-2 text-[0.8125rem] font-medium break-words uppercase lg:text-xs ${struck ? "text-[#5F5F5B] line-through" : ""}`}>
              {"kind" in line && line.kind === "electricity" ? (
                // The bolt stays with the last word.
                <>
                  {line.name.slice(0, line.name.lastIndexOf(" ") + 1)}
                  <span className="whitespace-nowrap">
                    {line.name.slice(line.name.lastIndexOf(" ") + 1)}
                    <Bolt />
                  </span>
                </>
              ) : (
                line.name
              )}
            </span>
            <span className={`mt-0.5 block text-[0.6875rem] ${tone}`}>{sub}</span>
            {printed?.map((text) => (
              <span key={text} className="mt-0.5 block text-[0.6875rem] break-words text-[#5F5F5B] uppercase">
                {text}
              </span>
            ))}
          </span>
          <span className={`text-base font-medium tabular-nums lg:text-[0.9375rem] ${struck ? "text-[#5F5F5B] line-through" : ""}`}>{amountText(line.cents)}</span>
        </button>
        {!desktop && expanded && !slip ? (
          <div className="grid motion-safe:animate-[hub-unfold_0.32s_cubic-bezier(.2,.8,.2,1)]">
            <div className="on-paper -mx-1 min-h-0 overflow-hidden px-1 pb-3.5">{panel(line)}</div>
          </div>
        ) : null}
      </li>
    );
  };

  const group = (name: keyof typeof groups, label: string, right: string, content: ReactNode, className = "") => {
    const unfolded = groups[name] ?? nothingOwed;
    return (
      <div className={className}>
        <button
          type="button"
          aria-expanded={unfolded}
          onClick={() => setGroups((g) => ({ ...g, [name]: !unfolded }))}
          className="flex min-h-[3.125rem] w-full items-center justify-between gap-3 text-left text-xs font-medium uppercase outline-none focus-visible:ring-2 focus-visible:ring-black"
        >
          <span>
            {label} {unfolded ? "▴" : "▾"}
          </span>
          <span className="text-[0.9375rem] tabular-nums">{right}</span>
        </button>
        {unfolded ? <div className="border-t border-dashed border-black/25">{content}</div> : null}
      </div>
    );
  };

  const laterText = (l: LaterLine) =>
    l.when.state === "finished" ? "DONE" : `${l.when.state === "next" ? "NEXT" : "PAYABLE FROM"} ${paperDate(l.when.date, today).toUpperCase()}`;
  const paidRow = (l: PaidLine, printed?: string[]) => row(l, `PAID ${dayMonthIn(l.paidDate, today).toUpperCase()}`, "text-[#5F5F5B]", true, printed);
  const date = dayMonthIn(today, today).toUpperCase();
  const dashed = "border-b border-dashed border-black/25";
  const rollTab = (name: "paid" | "month", label: string) => (
    <button type="button" aria-pressed={roll === name} onClick={() => setRollTo(name)} className={`-mb-px min-h-11 flex-1 border-b-2 text-[0.6875rem] uppercase outline-none focus-visible:ring-2 focus-visible:ring-black ${roll === name ? "border-[#161616] font-semibold" : "border-transparent text-[#5F5F5B]"}`}>
      {label}
    </button>
  );

  const archivedGroup = archived.length > 0 ? group("archived", "Archived", String(archived.length), <ul>{archived.map((l) => row(l, "NO REMINDERS", "text-[#5F5F5B]"))}</ul>) : null;

  /** The bills on the invoice: what is owed, or what was paid once nothing is (or in a past month). */
  const listsPaid = past || allPaid;
  const onInvoice: readonly (PaperLine | PaidLine)[] = past ? viewed.lines : allPaid ? paid : toPay;
  const printed = (l: AnyLine) => (desktop && onInvoice.length <= DETAILED ? prints[l.key]?.lines : undefined);
  const electricityLines = onInvoice.filter((l) => l.kind === "electricity");
  const otherLines = onInvoice.filter((l) => l.kind !== "electricity");
  const units = electricityLines.reduce((total, l) => total + (prints[l.key]?.units ?? 0), 0);
  const leftOfMonth = past ? toPay.filter((l) => l.date !== null && monthOf(l.date) === viewed.month) : toPay;
  const small = "flex justify-between gap-3 text-[0.6875rem] text-[#5F5F5B]";
  const totals =
    desktop && onInvoice.length > 0 ? (
      <dl aria-label="Totals" className="flex flex-col gap-1.5 pt-4 pb-3 tabular-nums">
        {electricityLines.length > 0 ? (
          <div className={small}>
            <dt>ELECTRICITY{units > 0 ? ` · ${plainAmount(units / 100)} UNITS` : ""}</dt>
            <dd>{sumText(electricityLines)}</dd>
          </div>
        ) : null}
        {electricityLines.length > 0 && otherLines.length > 0 ? (
          <div className={small}>
            <dt>OTHER BILLS</dt>
            <dd>{sumText(otherLines)}</dd>
          </div>
        ) : null}
        <div className={`flex justify-between gap-3 text-[0.8125rem] font-semibold ${electricityLines.length > 0 ? "border-t border-[#161616] pt-2" : ""}`}>
          <dt>{listsPaid ? "TOTAL PAID" : "TOTAL TO PAY"}</dt>
          <dd>{sumText(onInvoice)}</dd>
        </div>
        <div className={small}>
          <dt>{listsPaid ? "LEFT TO PAY" : "PAID THIS MONTH"}</dt>
          <dd>{sumText(listsPaid ? leftOfMonth : paid)}</dd>
        </div>
      </dl>
    ) : null;
  /** It comes down once the paper is out: between the totals and the empty lines, or over the bills on a phone. */
  const stamp = (
    <span
      aria-hidden
      style={{ animationDelay: turned ? "0.5s" : "1.2s" }}
      className="pointer-events-none absolute top-1/2 left-[41%] lg:top-0 -translate-1/2 -rotate-12 rounded-lg border-[0.1875rem] border-[#2F62B8] px-3 py-1 text-[1.375rem] leading-tight font-bold tracking-[0.12em] whitespace-nowrap text-[#2F62B8] opacity-80 mix-blend-multiply motion-safe:animate-[hub-all-paid_0.32s_cubic-bezier(.5,0,.8,.4)_both] lg:left-1/2 xl:px-4 xl:text-[1.75rem]"
    >
      ALL PAID
    </span>
  );

  const toPayPaper = (
    <section id="electricity" aria-label={past ? `Paid in ${monthName(viewed.month)} ${viewed.month.slice(0, 4)}` : "To pay"} className="relative scroll-mt-24 bg-[#F5F4F0] px-[1.125rem] pt-4 pb-1 font-mono text-[#161616] motion-safe:animate-[hub-print-down_1.4s_cubic-bezier(.3,.6,.3,1)_both] lg:border-t-2 lg:border-dashed lg:border-black/35 lg:bg-[#EDECE6] lg:flex lg:min-h-[30rem] lg:flex-col lg:px-8 lg:pt-2">
      <TractorHoles />
      <div className="flex items-center justify-between text-[0.6875rem] text-[#5F5F5B]">
        {desktop ? (
          <div className="-my-2 -ml-3.5 flex items-center">
            {turnButton(1)}
            <h2 aria-live="polite" className="text-[0.8125rem] font-medium text-[#161616] uppercase">
              {monthName(viewed.month)} {viewed.month.slice(0, 4)}
            </h2>
            {turnButton(-1)}
          </div>
        ) : (
          <h2>TO PAY</h2>
        )}
        <span>{date}</span>
      </div>
      <p aria-live="polite" className="flex items-baseline justify-center gap-2 border-b-2 border-[#161616] pt-1.5 pb-2.5 lg:justify-end">
        <span className="text-[2.5rem] leading-none font-medium break-all tabular-nums lg:text-[2.125rem]">{amountText(sum(past ? viewed.lines : toPay))}</span>
        <span className="text-[0.6875rem] text-[#5F5F5B]">{past ? "PAID" : desktop ? "TO PAY" : "LKR"}</span>
      </p>
      {desktop && onInvoice.length > 0 ? (
        <p aria-hidden className="flex justify-between border-b border-dashed border-black/40 py-2 text-[0.625rem] tracking-wider text-[#5F5F5B]">
          <span>BILL</span>
          <span>LKR</span>
        </p>
      ) : null}
      {(past ? [] : notes).map((note) => (
        <p key={note} className="py-2 text-[0.6875rem] text-[#5F5F5B]">
          {note}
        </p>
      ))}
      {past ? (
        viewed.lines.length === 0 ? <p className={`${dashed} py-4 text-center text-[0.8125rem]`}>Nothing was paid in {monthName(viewed.month)}.</p> : null
      ) : nothingOwed ? (
        <p className={allPaid ? "sr-only" : `${dashed} py-4 text-center text-[0.8125rem]`}>Nothing to pay.</p>
      ) : null}
      {past && !stamped ? <ul>{viewed.lines.map((l) => paidRow(l, printed(l)))}</ul> : null}
      {stamped ? (
        <div key={past ? viewed.month : "now"} className="relative">
          <ul aria-label={past ? undefined : "Paid this month"}>{(past ? viewed.lines : paid).map((l) => paidRow(l, printed(l)))}</ul>
          {desktop ? null : stamp}
        </div>
      ) : null}
      {past ? null : (
        <ul className="lg:[&>li:nth-child(odd)]:bg-[#E2E8DC]">
          {toPay.map((l) => {
            const when = whenText(l, today);
            return row(l, when.text, when.tone, false, printed(l));
          })}
        </ul>
      )}
      {totals}
      {desktop && stamped ? (
        <div key={`stamp-${viewed.month}`} className={`relative h-[2.875rem] shrink-0 ${ruled}`}>
          {stamp}
        </div>
      ) : null}
      {!past && later.length > 0 ? group("later", "Later", String(later.length), <ul>{later.map((l) => row(l, laterText(l), "text-[#5F5F5B]"))}</ul>, dashed) : null}
      {desktop && !past ? archivedGroup : null}
      {desktop ? <div aria-hidden className={`min-h-3.5 flex-1 ${ruled}`} /> : null}
    </section>
  );

  // The phone's stepper; this month's lines are already above it while they stand under the stamp.
  const paidListed = allPaid && at === 0;
  const paidLabel = `Paid · ${viewed.month.slice(0, 4) === today.slice(0, 4) ? formatMonth(viewed.month).slice(0, 3) : formatMonth(viewed.month)}`;

  const next = toPay[0] ?? later.find((l) => l.when.state !== "finished");
  const openNext = (key: string) => {
    setError(null);
    setMonth(null);
    setGroups((g) => ({ ...g, later: nothingOwed ? true : g.later }));
    setOpen(key);
  };

  const onMonth = monthSheet && !desktop && see.items;
  const showMonth = (on: boolean) => {
    setMonthSheet(on);
    setOpen(null);
    window.scrollTo({ top: 0 });
  };
  const monthPaper = (
    <div className="motion-safe:animate-[hub-print-down_0.8s_cubic-bezier(.3,.6,.3,1)_both]">
      <section aria-label="Every month" className="bg-[#F5F4F0] px-[1.125rem] pt-4 pb-4 font-mono text-[#161616]">
        <EveryMonth monthly={paper.monthly} paidByMonth={paper.paidByMonth} electricity={see.electricity} date={date} onBack={() => showMonth(false)} />
      </section>
      <div aria-hidden className={torn} />
    </div>
  );

  return (
    // The same picture, larger, where there is room for it (C426). The drawing is 1140 wide.
    <div id="bill-items" className="-mt-3 lg:-mt-2 min-[92rem]:[zoom:1.1] min-[100rem]:[zoom:1.2] min-[108rem]:[zoom:1.3]">
      <div className="grid items-start justify-items-center lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)_minmax(14.375rem,5fr)] lg:gap-x-6 xl:grid-cols-[minmax(0,30.25rem)_minmax(0,19rem)_minmax(15rem,20rem)] xl:justify-between xl:gap-x-[1.875rem]">
        {/* To pay */}
        <div className="flex w-full max-w-[27.5rem] flex-col items-center lg:max-w-[30.25rem]">
          <DotMatrixPrinter className="-mb-2 hidden lg:block" />
          <div ref={printerRef} className="-mb-1.5 w-full lg:hidden">
            <PhonePrinter />
          </div>
          <div className="w-[calc(100%-1.5rem)] overflow-hidden lg:w-[90.9%]">
            <div ref={paperRef} data-paper className="scroll-mt-24">
              {error && (slip || !chosen) ? (
                <p role="alert" className="bg-[#F5F4F0] px-4 py-2 font-mono text-[0.8125rem] text-[#B01F27]">
                  {error}
                </p>
              ) : null}
              {slip ? <BillSlip key={"id" in writing! ? `${writing.type}-${writing.id}` : "new"} slip={slip} today={today} canAddItems={can.items} meters={meters} onClose={closeSlip} /> : onMonth ? monthPaper : toPayPaper}
            </div>
          </div>
        </div>

        {/* Paid this month: the end of the same receipt on a phone, its own till roll on a computer. */}
        <div className={`-mt-0.5 flex w-full max-w-[27.5rem] flex-col items-center lg:mt-0 lg:min-h-[40.625rem] lg:max-w-[19rem] lg:justify-end ${(slip || onMonth) && !desktop ? "hidden" : ""}`}>
          <div className="w-[calc(100%-1.5rem)] overflow-hidden lg:w-[88.2%]">
            <div className="lg:motion-safe:animate-[hub-print-up_1.4s_cubic-bezier(.3,.6,.3,1)_both]">
              <div aria-hidden className={`hidden rotate-180 lg:block ${torn}`} />
              <section aria-label="Paid this month" className="bg-[#F5F4F0] px-[1.125rem] pb-3 font-mono text-[#161616] lg:bg-[#F7F6F2] lg:px-4 lg:pt-3 lg:pb-5">
                {desktop ? (
                  <>
                    <div className="flex border-b border-dashed border-black/40">
                      {rollTab("paid", `Paid · ${formatMonth(viewed.month).slice(0, 3)}`)}
                      {see.items ? rollTab("month", "Every month") : null}
                    </div>
                    {roll === "paid" ? (
                      <>
                        {/* The invoice may have these too: links lead there. */}
                        <ul>{viewed.lines.map((l) => paidRow(allPaid || past ? { ...l, anchor: null } : l))}</ul>
                        <p className="flex items-baseline justify-between pt-2.5">
                          <span className="text-[0.6875rem]">TOTAL PAID</span>
                          <span className="text-lg font-medium tabular-nums">{amountText(sum(viewed.lines))}</span>
                        </p>
                      </>
                    ) : (
                      <EveryMonth monthly={paper.monthly} paidByMonth={paper.paidByMonth} electricity={see.electricity} />
                    )}
                  </>
                ) : (
                  <>
                    <div className={dashed}>
                      <div className="flex min-h-[3.125rem] items-center text-xs font-medium uppercase">
                        <span className="-ml-3.5">{turnButton(1)}</span>
                        {paidListed ? (
                          <span aria-live="polite">{paidLabel}</span>
                        ) : (
                          <button type="button" aria-expanded={groups.paid} onClick={() => setGroups((g) => ({ ...g, paid: !g.paid }))} className="min-h-11 uppercase outline-none focus-visible:ring-2 focus-visible:ring-black">
                            {paidLabel} {groups.paid ? "▴" : "▾"}
                          </button>
                        )}
                        {turnButton(-1)}
                        <span className="ml-auto text-[0.9375rem] tabular-nums">{amountText(sum(viewed.lines))}</span>
                      </div>
                      {groups.paid && !paidListed ? (
                        <div key={viewed.month} className="border-t border-dashed border-black/25 motion-safe:animate-[hub-roll-in_0.3s_ease-out]">
                          {viewed.lines.length > 0 ? <ul>{viewed.lines.map((l) => paidRow(l))}</ul> : <p className="py-4 text-center text-[0.8125rem]">Nothing was paid in {monthName(viewed.month)}.</p>}
                        </div>
                      ) : null}
                    </div>
                    {see.items ? (
                      <button type="button" onClick={() => showMonth(true)} className={`flex min-h-[3.125rem] w-full items-center justify-between gap-3 text-left text-xs font-medium uppercase outline-none focus-visible:ring-2 focus-visible:ring-black ${archivedGroup ? dashed : ""}`}>
                        <span>Every month ›</span>
                        <span className="text-[0.9375rem] tabular-nums">{amountText(Math.round(paper.monthly.total / 100) * 100)}</span>
                      </button>
                    ) : null}
                    {archivedGroup}
                  </>
                )}
              </section>
            </div>
            <div aria-hidden className={`lg:hidden ${torn}`} />
          </div>
          <ReceiptPrinter className="-mt-3 hidden lg:block" />
        </div>

        {/* The opened line, on a computer. */}
        {desktop && chosen && !slip ? (
          <aside aria-label="Opened bill" className="relative w-full self-start rounded-[1.125rem] border border-border bg-card p-[1.125rem]">
            {panel(chosen)}
            <button type="button" aria-label="Close" onClick={() => setOpen(null)} className="absolute top-2 right-2 grid size-10 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
              <X aria-hidden className="size-4" />
            </button>
          </aside>
        ) : null}
        {desktop && !chosen && !slip ? (
          <MonthSummaryCard month={viewed.month} running={at === 0} summary={monthSummary(months, at)} split={see.items && see.electricity} next={next ? { key: next.key, name: next.name, cents: next.cents, day: dueText(next, today) } : null} today={today} onOpen={openNext} />
        ) : null}
      </div>
    </div>
  );
}
