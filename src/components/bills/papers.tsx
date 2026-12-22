"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition, type ReactNode } from "react";
import { DotMatrixPrinter, ReceiptPrinter } from "@/components/bills/printers";
import { useUndoToast } from "@/components/shared/undo-toast";
import { Button } from "@/components/ui/button";
import { deleteBillPayment, markBillItemPaid } from "@/features/bills/actions";
import type { BillsPaper, LaterLine, PaidLine, PaperLine } from "@/features/bills/paper";
import { markBillPaid, markBillUnpaid } from "@/features/electricity/actions";
import { initialActionState } from "@/features/shared/types";
import { dayMonthIn } from "@/lib/dates";

/** What the opened line shows besides its amount, built on the server. */
export type LineDetail = {
  facts: [string, string][];
  /** The usual amount of an item, sent along with a one-tap "Mark paid". */
  usualAmount?: string | null;
  /** Editing, history and documents. */
  more?: ReactNode;
};

type Props = {
  paper: BillsPaper;
  /** By `item:<id>` or `electricity:<id>`. */
  details: Record<string, LineDetail>;
  today: string;
  can: { items: boolean; electricity: boolean };
  archivedCount: number;
  notes: string[];
};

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

const lineKey = (kind: "item" | "electricity", id: string) => `${kind}:${id}`;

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
 * The Bills page as two papers (DECISIONS C244, C245, C255–C258): what is to pay comes out of a printer,
 * what is paid this month sits on a till receipt. On a phone the two are one receipt. A line opens in the
 * panel beside the papers on a computer, and under the line on a phone.
 */
export function BillsPapers({ paper, details, today, can, archivedCount, notes }: Props) {
  const desktop = useDesktop();
  const [open, setOpen] = useState<string | null>(null);
  const [groups, setGroups] = useState({ later: false, earlier: false, paid: false });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const showUndo = useUndoToast();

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
    const to = paper.toPay.find((l) => l.anchor === id);
    const later = paper.later.find((l) => l.anchor === id);
    const paid = paper.paid.find((l) => l.anchor === id);
    const earlier = paper.earlierElectricity.find((l) => l.anchor === id);
    const found = to?.key ?? later?.key ?? paid?.key ?? earlier?.key;
    if (!found) return;
    setOpen(found);
    setGroups((g) => ({ later: g.later || !!later, earlier: g.earlier || !!earlier, paid: g.paid || !!paid }));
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

  type AnyLine = PaperLine | LaterLine | PaidLine;
  const all: AnyLine[] = [...paper.toPay, ...paper.later, ...paper.paid, ...paper.earlierElectricity];
  const chosen = all.find((l) => l.key === open) ?? (desktop ? paper.toPay[0] : undefined);

  const pay = (line: PaperLine) => {
    setError(null);
    startTransition(async () => {
      try {
        await settle(line);
      } catch {
        setError("That did not save. Try again.");
      }
    });
  };

  const settle = async (line: PaperLine) => {
    const fd = new FormData();
    if (line.kind === "electricity") {
      fd.set("id", line.recordId);
      await markBillPaid(fd);
      setOpen(desktop ? `paid-electricity:${line.recordId}` : null);
      showUndo(`${line.name} is paid.`, async () => markBillUnpaid(fd));
      return;
    }
    fd.set("itemId", line.recordId);
    fd.set("paidDate", today);
    fd.set("amount", details[lineKey("item", line.recordId)]?.usualAmount ?? "");
    const result = await markBillItemPaid(initialActionState, fd);
    if (!result.ok || !result.id) {
      setError(result.error ?? "That did not save. Try again.");
      return;
    }
    const undo = new FormData();
    undo.set("id", result.id);
    setOpen(desktop ? `paid:${result.id}` : null);
    showUndo(`${line.name} is paid.`, () => deleteBillPayment(undo));
  };

  const detailKey = (line: AnyLine) => ("itemId" in line && line.kind === "item" ? lineKey("item", line.itemId!) : lineKey("kind" in line ? line.kind : "item", line.recordId));

  const panel = (line: AnyLine) => {
    const detail = details[detailKey(line)];
    const toPay = "canPay" in line ? line : null;
    const mayPay = toPay?.canPay && (toPay.kind === "item" ? can.items : can.electricity);
    return (
      <div className="flex flex-col gap-3 font-sans text-foreground">
        <div>
          <h2 className="text-[17px] leading-snug font-semibold break-words">{line.name}</h2>
          <p className="mt-1 font-mono text-4xl font-medium tabular-nums">{amountText(line.cents)}</p>
        </div>
        {mayPay ? (
          <Button type="button" size="lg" className="w-full" disabled={pending} onClick={() => pay(toPay!)}>
            {pending ? "Saving…" : "Mark paid"}
          </Button>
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
        {detail?.more ? (
          <details>
            <summary className="min-h-11 cursor-pointer py-2.5 text-sm text-muted-foreground hover:text-foreground">Change, history and documents</summary>
            {detail.more}
          </details>
        ) : null}
      </div>
    );
  };

  const row = (line: AnyLine, sub: string, tone: string, struck = false) => {
    const expanded = chosen?.key === line.key;
    return (
      <li key={line.key} id={"anchor" in line && line.anchor ? line.anchor : undefined} className="scroll-mt-24 border-b border-dashed border-black/25">
        <button
          type="button"
          aria-expanded={desktop ? undefined : expanded}
          aria-pressed={desktop ? expanded : undefined}
          onClick={() => {
            setError(null);
            setOpen(!desktop && expanded ? null : line.key);
          }}
          className={`flex min-h-[50px] w-full items-center gap-2.5 py-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-black ${desktop && expanded ? "bg-black/[0.06] shadow-[inset_3px_0_0_#2E66C9]" : ""} px-1`}
        >
          <span className="min-w-0 flex-1">
            <span className={`line-clamp-2 text-[13px] break-words font-medium uppercase ${struck ? "text-[#5F5F5B] line-through" : ""}`}>{line.name}</span>
            <span className={`mt-0.5 block text-[11px] ${tone}`}>{sub}</span>
          </span>
          <span className={`text-base font-medium tabular-nums ${struck ? "text-[#5F5F5B] line-through" : ""}`}>{amountText(line.cents)}</span>
        </button>
        {!desktop && expanded ? <div className="mb-3 rounded-xl bg-background p-3">{panel(line)}</div> : null}
      </li>
    );
  };

  const group = (name: "later" | "earlier" | "paid", label: string, right: string, lines: ReactNode, className = "") => (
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
      {groups[name] ? <ul className="border-t border-dashed border-black/25">{lines}</ul> : null}
    </div>
  );

  const laterText = (l: LaterLine) =>
    l.when.state === "finished" ? "DONE" : `${l.when.state === "next" ? "NEXT" : "PAYABLE FROM"} ${dayMonthIn(l.when.date, today).toUpperCase()}`;
  const paidRow = (l: PaidLine) => row(l, `PAID ${dayMonthIn(l.paidDate, today).toUpperCase()}`, "text-[#5F5F5B]", true);
  const date = dayMonthIn(today, today).toUpperCase();

  return (
    <div id="bill-items" className="grid items-start justify-items-center gap-x-6 gap-y-0 lg:grid-cols-[minmax(0,440px)_minmax(0,290px)_minmax(240px,1fr)]">
      {/* To pay */}
      <div className="flex w-full max-w-[440px] flex-col items-center">
        <DotMatrixPrinter className="-mb-2 hidden lg:block" />
        <ReceiptPrinter className="-mb-1 max-w-[440px] lg:hidden" />
        <div className="w-[calc(100%-1.5rem)] overflow-hidden lg:w-full">
          <section id="electricity" aria-labelledby="to-pay-title" className="relative scroll-mt-24 bg-[#F5F4F0] px-4 pt-4 pb-1 font-mono text-[#161616] motion-safe:animate-[hub-print-down_1.4s_cubic-bezier(.3,.6,.3,1)_both] lg:bg-[#EDECE6] lg:px-8">
            <span aria-hidden className="absolute inset-y-0 left-0 hidden w-[22px] border-r border-dashed border-black/35 bg-[radial-gradient(circle_at_50%_9px,#000_0_4px,transparent_4.5px)] bg-[length:22px_18px] lg:block" />
            <span aria-hidden className="absolute inset-y-0 right-0 hidden w-[22px] border-l border-dashed border-black/35 bg-[radial-gradient(circle_at_50%_9px,#000_0_4px,transparent_4.5px)] bg-[length:22px_18px] lg:block" />
            <div className="flex justify-between text-[11px] text-[#5F5F5B]">
              <h2 id="to-pay-title">TO PAY</h2>
              <span>{date}</span>
            </div>
            <p className="flex items-baseline justify-center gap-2 border-b-2 border-[#161616] pt-1.5 pb-2.5 lg:justify-end">
              <span className="text-[40px] leading-none font-medium break-all tabular-nums">{amountText(paper.toPayCents)}</span>
              <span className="text-[11px] text-[#5F5F5B]">LKR</span>
            </p>
            {notes.map((note) => (
              <p key={note} className="pt-2 text-[11px] text-[#5F5F5B]">
                {note}
              </p>
            ))}
            {paper.toPay.length === 0 ? <p className="border-b border-dashed border-black/25 py-4 text-center text-[13px]">Nothing to pay.</p> : null}
            <ul className="lg:[&>li:nth-child(even)]:bg-[#E2E8DC]">{paper.toPay.map((l) => { const w = whenText(l, today); return row(l, w.text, w.tone); })}</ul>
            {paper.later.length > 0 ? group("later", "Later", String(paper.later.length), paper.later.map((l) => row(l, laterText(l), "text-[#5F5F5B]")), "border-b border-dashed border-black/25") : null}
            {paper.earlierElectricity.length > 0 ? group("earlier", "Earlier electricity bills", String(paper.earlierElectricity.length), paper.earlierElectricity.map(paidRow), "border-b border-dashed border-black/25") : null}
            {archivedCount > 0 ? (
              <Link href="/bills?archived=1" className="flex min-h-11 items-center justify-between px-1 text-[11px] font-medium uppercase">
                <span>Archived ▸</span>
                <span className="text-sm">{archivedCount}</span>
              </Link>
            ) : null}
          </section>
        </div>
      </div>

      {/* Paid this month: the end of the same receipt on a phone, its own till roll on a computer. */}
      <div className="flex w-full max-w-[440px] flex-col items-center lg:max-w-[290px] lg:self-start lg:pt-24">
        <div className="w-[calc(100%-1.5rem)] overflow-hidden lg:w-full">
          <section aria-label="Paid this month" className="bg-[#F5F4F0] px-4 pt-1 pb-3 font-mono text-[#161616] lg:pt-4 lg:motion-safe:animate-[hub-print-up_1.4s_cubic-bezier(.3,.6,.3,1)_both]">
            {desktop ? (
              <>
                <h2 className="pb-2 text-center text-[11px] font-medium uppercase">Paid this month</h2>
                <ul className="border-t border-dashed border-black/25">{paper.paid.map(paidRow)}</ul>
                <p className="flex items-baseline justify-between pt-2.5">
                  <span className="text-[11px]">TOTAL PAID</span>
                  <span className="text-lg font-medium tabular-nums">{amountText(paper.paidCents)}</span>
                </p>
              </>
            ) : (
              group("paid", "Paid this month", amountText(paper.paidCents), paper.paid.map(paidRow))
            )}
          </section>
          <div aria-hidden className="h-2.5 bg-[#F5F4F0] [mask-image:linear-gradient(135deg,#000_25%,transparent_25%),linear-gradient(225deg,#000_25%,transparent_25%)] [mask-size:12px_20px] lg:hidden" />
        </div>
        <ReceiptPrinter flipped className="-mt-2 hidden lg:block" />
      </div>

      {/* The opened line, on a computer. */}
      {desktop && chosen ? (
        <aside aria-label="Opened bill" className="w-full self-start rounded-[18px] border border-border bg-card p-4">
          {panel(chosen)}
        </aside>
      ) : null}
    </div>
  );
}
