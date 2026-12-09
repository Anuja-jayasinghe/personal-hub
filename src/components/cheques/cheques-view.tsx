import { ChequeCard } from "@/components/cheques/cheque-card";
import { EmptyState } from "@/components/shell/page-header";
import type { Attachment, Cheque } from "@/db/schema";
import { finished, inTheBank, unresolved, viewOf, waitingFirst } from "@/features/cheques/logic";
import { dayMonthIn } from "@/lib/dates";
import { toCents } from "@/lib/decimal";
import { formatMoney } from "@/lib/format";
import { ChequeTabs } from "@/components/cheques/cheque-tabs";

type Photo = Pick<Attachment, "id" | "fileName" | "mimeType">;

/**
 * The Cheques page below its title (issue #178): what is waiting in one line, then the waiting cheques
 * (the one to deposit first on top), the ones in the bank, and the finished ones tucked away. The page
 * checks the owner and loads the data; this only draws it.
 */
export function ChequesView({ rows, photos, returns, today }: { rows: readonly Cheque[]; photos: ReadonlyMap<string, Photo[]>; returns: ReadonlyMap<string, Photo[]>; today: string }) {
  const waiting = waitingFirst(rows);
  const bank = inTheBank(rows);
  const returned = unresolved(rows);
  const done = finished(rows);
  const cancelled = rows.filter((c) => c.kind === "regular" && c.status === "cancelled");
  const regularCount = rows.filter((c) => c.kind === "regular").length;
  const blankCount = rows.filter((c) => c.kind === "blank").length;
  const closedBlanks = rows.filter((c) => c.kind === "blank" && (c.status === "returned_to_issuer" || c.status === "discarded")).sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  const states = waiting.map((c) => viewOf(c, today).state);
  const stale = states.filter((s) => s === "stale").length;
  const active = waiting.filter((c, i) => c.kind === "regular" && states[i] !== "stale" && states[i] !== "undated");
  const staleRows = waiting.filter((c, i) => c.kind === "regular" && states[i] === "stale");
  const undated = waiting.filter((c, i) => c.kind === "regular" && states[i] === "undated");
  const blank = waiting.filter((c) => c.kind === "blank");
  // Ready: a written date has arrived and is within the usual deposit window.
  const ready = waiting.filter((c, i) => c.chequeDate && c.chequeDate <= today && states[i] !== "stale").length;
  const closing = states.filter((s) => s === "going-stale").length;
  // A stale cheque needs review; counting its face value as depositable overstates what is available.
  const waitingCents = active.reduce((sum, c) => sum + (c.amount ? toCents(c.amount) : 0), 0);
  const next = waiting.find((c) => c.chequeDate && c.chequeDate > today);

  const card = (c: Cheque) => <ChequeCard key={c.id} cheque={c} photos={photos.get(c.id) ?? []} returnDocument={returns.get(c.id)?.[0]} today={today} />;
  const h2 = "font-mono text-xs font-medium tracking-[0.08em] text-muted-foreground uppercase";

  return (
    <>
      {/* With no cheques at all the empty state below takes this place (DESIGN.md, Layout). */}
      {rows.length > 0 ? (
      <section aria-label="Cheques waiting" className="flex flex-col gap-1 rounded-3xl border border-border bg-deepest p-4 md:p-5 dark:border-raised">
        <div className="flex items-baseline font-mono text-xs tracking-[0.08em] text-muted-foreground uppercase">
          <span>Awaiting deposit</span>
          <span className="ml-auto">
            {active.length} cheque{active.length === 1 ? "" : "s"}
          </span>
        </div>
        <p className="font-display text-4xl leading-none font-semibold tracking-tight md:text-5xl">{formatMoney(waitingCents / 100)}</p>
        <p className="text-sm text-muted-foreground">
          {waiting.length === 0
            ? "Nothing waiting."
            : [
                ready > 0 ? `${ready} can be deposited now` : next?.chequeDate ? `The next one can be deposited ${dayMonthIn(next.chequeDate, today)}` : "",
                closing > 0 ? `${closing} close to going stale` : "",
                stale > 0 ? `${stale} went stale` : "",
                undated.length > 0 ? `${undated.length} undated` : "",
                blank.length > 0 ? `${blank.length} blank/security` : "",
              ]
                .filter(Boolean)
                .join(", ") + "."}
        </p>
      </section>
      ) : null}

      {rows.length === 0 ? (
        <EmptyState
          title="No cheques yet"
          hint="Add a received cheque with whatever details are known. Dated cheques receive deposit reminders; undated and blank cheques stay visible without date based notices."
        />
      ) : (
        <ChequeTabs
          regularCount={regularCount}
          blankCount={blankCount}
          regular={
        <>
          {regularCount === 0 ? <p className="rounded-2xl border border-dashed p-5 text-sm text-muted-foreground">No deposit cheques yet.</p> : null}
          {active.length > 0 ? (
            <section aria-label="Waiting" className="flex flex-col gap-3">
              <h2 className={h2}>Waiting</h2>
              <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-2">{active.map(card)}</ul>
            </section>
          ) : null}
          {staleRows.length > 0 ? (
            <section aria-label="Stale cheques" className="flex flex-col gap-3">
              <h2 className={h2}>Needs review · went stale</h2>
              <p className="text-sm text-muted-foreground">This date is past the usual deposit window. Review it with the bank; if already deposited, record the actual deposit day.</p>
              <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-2">{staleRows.map(card)}</ul>
            </section>
          ) : null}
          {undated.length > 0 ? <section aria-label="Undated cheques" className="flex flex-col gap-3"><h2 className={h2}>Undated · add the written date when known</h2><ul className="grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-2">{undated.map(card)}</ul></section> : null}
          {bank.length > 0 ? (
            <section aria-label="In the bank" className="flex flex-col gap-3">
              <h2 className={h2}>Deposited · awaiting result</h2>
              <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-2">{bank.map(card)}</ul>
            </section>
          ) : null}
          {returned.length > 0 ? (
            <section aria-label="Unresolved cheques" className="flex flex-col gap-3"><h2 className={h2}>Unresolved · bounced or unrealised</h2><p className="text-sm text-muted-foreground">Keep these until settled. Add the bank’s return CRN when available.</p><ul className="grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-2">{returned.map(card)}</ul></section>
          ) : null}
          {done.length > 0 ? (
            <details>
              <summary className={`flex min-h-11 cursor-pointer items-center ${h2}`}>Completed archive ({done.length})</summary>
              <ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-2">{done.map(card)}</ul>
            </details>
          ) : null}
          {cancelled.length > 0 ? <details><summary className={`flex min-h-11 cursor-pointer items-center ${h2}`}>Cancelled ({cancelled.length})</summary><ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-2">{cancelled.map(card)}</ul></details> : null}
          {closedBlanks.length > 0 ? <details><summary className={`flex min-h-11 cursor-pointer items-center ${h2}`}>Closed blank cheques ({closedBlanks.length})</summary><ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-2">{closedBlanks.map(card)}</ul></details> : null}
        </>
          }
          blank={
            <div className="flex flex-col gap-4">
              {blank.length ? <section aria-label="Blank security cheques" className="flex flex-col gap-3"><h2 className={h2}>Held as security · {blank.length}</h2><ul className="grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-2">{blank.map(card)}</ul></section> : <p className="rounded-2xl border border-dashed p-5 text-sm text-muted-foreground">No blank security cheques are waiting.</p>}
              {closedBlanks.length ? <details><summary className={`flex min-h-11 cursor-pointer items-center ${h2}`}>Returned or discarded ({closedBlanks.length})</summary><ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-2">{closedBlanks.map(card)}</ul></details> : null}
            </div>
          }
        />
      )}
    </>
  );
}
