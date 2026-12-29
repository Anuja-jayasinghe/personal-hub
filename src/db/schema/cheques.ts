import { sql } from "drizzle-orm";
import { check, date, index, jsonb, numeric, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, updatedAt } from "./_columns";

export const CHEQUE_KINDS = ["regular", "blank"] as const;
export type ChequeKind = (typeof CHEQUE_KINDS)[number];
export const CHEQUE_STATUSES = ["waiting", "deposited", "cleared", "bounced", "unrealised", "settled", "cancelled", "returned_to_issuer", "discarded"] as const;
export type ChequeStatus = (typeof CHEQUE_STATUSES)[number];
export type ChequeStatusEvent = { from: ChequeStatus; to: ChequeStatus; at: string; depositedOn: string | null; completedOn: string | null; settlementNote?: string | null; discardReason?: "damaged" | "lost"; kindFrom?: ChequeKind; kindTo?: ChequeKind; /** This entry took back the move before it. */ undo?: true };

/**
 * Cheques the owner has received (issue #178, DECISIONS C158). `cheque_date` is the earliest day the
 * cheque can be deposited (the date written on it); it goes stale six months after that date. `amount` is
 * LKR (C21). `from_party` is who gave it. The
 * photos of the cheque are attachments with owner type `cheque` (private bucket). Owners only: there is
 * no access area for it. Row-level security on (C27).
 */
export const cheques = pgTable(
  "cheques",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: text("kind").$type<ChequeKind>().notNull().default("regular"),
    fromParty: text("from_party"),
    amount: numeric("amount", { precision: 14, scale: 2 }),
    bank: text("bank"),
    chequeDate: date("cheque_date", { mode: "string" }),
    note: text("note"),
    status: text("status").$type<ChequeStatus>().notNull().default("waiting"),
    depositedOn: date("deposited_on", { mode: "string" }),
    completedOn: date("completed_on", { mode: "string" }),
    settlementNote: text("settlement_note"),
    statusHistory: jsonb("status_history").$type<ChequeStatusEvent[]>().notNull().default([]),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("cheques_status_date_idx").on(t.status, t.chequeDate),
    check("cheques_kind_check", sql`${t.kind} in ('regular', 'blank')`),
    check("cheques_status_check", sql`${t.status} in ('waiting', 'deposited', 'cleared', 'bounced', 'unrealised', 'settled', 'cancelled', 'returned_to_issuer', 'discarded')`),
    check("cheques_blank_outcome_check", sql`${t.status} not in ('returned_to_issuer', 'discarded') or ${t.kind} = 'blank'`),
    check("cheques_amount_check", sql`${t.amount} > 0`),
    check("cheques_from_check", sql`char_length(${t.fromParty}) between 1 and 80`),
    check("cheques_blank_fields_check", sql`${t.kind} <> 'blank' or (${t.amount} is null and ${t.chequeDate} is null)`),
    check("cheques_deposit_requires_date_check", sql`${t.depositedOn} is null or (${t.kind} = 'regular' and ${t.chequeDate} is not null)`),
    // A waiting cheque has not been deposited; a deposited or cleared one has a deposit date.
    check("cheques_deposit_date_check", sql`${t.status} <> 'waiting' or ${t.depositedOn} is null`),
    check("cheques_deposited_has_date_check", sql`${t.status} not in ('deposited', 'cleared') or ${t.depositedOn} is not null`),
    check("cheques_deposit_not_before_date_check", sql`${t.depositedOn} is null or ${t.depositedOn} >= ${t.chequeDate}`),
    check("cheques_completed_date_check", sql`(${t.status} in ('cleared', 'settled') and ${t.completedOn} is not null) or (${t.status} not in ('cleared', 'settled') and ${t.completedOn} is null)`),
    check("cheques_settled_has_deposit_check", sql`${t.status} <> 'settled' or ${t.depositedOn} is not null`),
    check("cheques_completion_after_deposit_check", sql`${t.completedOn} is null or ${t.depositedOn} is null or ${t.completedOn} >= ${t.depositedOn}`),
  ],
).enableRLS();

export type Cheque = typeof cheques.$inferSelect;
export type NewCheque = typeof cheques.$inferInsert;
