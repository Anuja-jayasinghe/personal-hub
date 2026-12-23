import { sql } from "drizzle-orm";
import { check, date, index, integer, numeric, pgTable, text, uuid } from "drizzle-orm/pg-core";
import type { ClaimOutcome, ItemStatus, Visibility } from "@/features/warranties/validate";
import { createdAt, updatedAt } from "./_columns";

/**
 * Things in the house that carry a warranty (docs/warranties-spec.md). `visibility` hides one record
 * from shared people: `private` is for the owners alone (WARR-003). Files are attachments with owner
 * type `warranty`. Row-level security on every table (C27).
 */
export const warrantyItems = pgTable(
  "warranty_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    category: text("category"),
    /** Which drawing stands for it (C285). Null on items saved before: shown as "other". */
    kind: text("kind"),
    room: text("room"),
    brand: text("brand"),
    model: text("model"),
    serialNumber: text("serial_number"),
    purchasedOn: date("purchased_on", { mode: "string" }),
    seller: text("seller"),
    sellerPhone: text("seller_phone"),
    price: numeric("price", { precision: 14, scale: 2 }),
    paperLocation: text("paper_location"),
    notes: text("notes"),
    visibility: text("visibility").$type<Visibility>().notNull().default("private"),
    status: text("status").$type<ItemStatus>().notNull().default("active"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("warranty_items_visibility_idx").on(t.visibility),
    check("warranty_items_kind_check", sql`${t.kind} in ('fridge', 'washer', 'tv', 'laptop', 'phone', 'pump', 'other')`),
    check("warranty_items_name_check", sql`char_length(${t.name}) between 1 and 120`),
    check("warranty_items_visibility_check", sql`${t.visibility} in ('private', 'shared')`),
    check("warranty_items_status_check", sql`${t.status} in ('active', 'replaced', 'sold', 'discarded')`),
  ],
).enableRLS();

/** What is covered, by whom and until when. An item can have several (a compressor often outlasts the rest). */
export const warrantyCovers = pgTable(
  "warranty_covers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    itemId: uuid("item_id").notNull().references(() => warrantyItems.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    provider: text("provider"),
    startsOn: date("starts_on", { mode: "string" }),
    months: integer("months"),
    /** The last day covered, stored when saved. Null when unknown. */
    endsOn: date("ends_on", { mode: "string" }),
    conditions: text("conditions"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("warranty_covers_item_idx").on(t.itemId),
    check("warranty_covers_months_check", sql`${t.months} between 1 and 600`),
  ],
).enableRLS();

export const warrantyClaims = pgTable(
  "warranty_claims",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    itemId: uuid("item_id").notNull().references(() => warrantyItems.id, { onDelete: "cascade" }),
    claimedOn: date("claimed_on", { mode: "string" }).notNull(),
    problem: text("problem").notNull(),
    contact: text("contact"),
    reference: text("reference"),
    outcome: text("outcome").$type<ClaimOutcome>().notNull().default("open"),
    cost: numeric("cost", { precision: 14, scale: 2 }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("warranty_claims_item_idx").on(t.itemId),
    check("warranty_claims_outcome_check", sql`${t.outcome} in ('open', 'repaired', 'replaced', 'refunded', 'rejected')`),
  ],
).enableRLS();

export type WarrantyItem = typeof warrantyItems.$inferSelect;
export type WarrantyCover = typeof warrantyCovers.$inferSelect;
export type WarrantyClaim = typeof warrantyClaims.$inferSelect;
