ALTER TABLE "cheques" DROP CONSTRAINT "cheques_status_check";--> statement-breakpoint
ALTER TABLE "cheques" ALTER COLUMN "from_party" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "cheques" ALTER COLUMN "amount" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "cheques" ALTER COLUMN "cheque_date" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "cheques" ADD COLUMN "kind" text DEFAULT 'regular' NOT NULL;--> statement-breakpoint
ALTER TABLE "cheques" ADD COLUMN "completed_on" date;--> statement-breakpoint
ALTER TABLE "cheques" ADD COLUMN "settlement_note" text;--> statement-breakpoint
UPDATE "cheques" SET "completed_on" = COALESCE("deposited_on", "updated_at"::date) WHERE "status" = 'cleared';--> statement-breakpoint
ALTER TABLE "cheques" ADD CONSTRAINT "cheques_kind_check" CHECK ("cheques"."kind" in ('regular', 'blank'));--> statement-breakpoint
ALTER TABLE "cheques" ADD CONSTRAINT "cheques_blank_fields_check" CHECK ("cheques"."kind" <> 'blank' or ("cheques"."amount" is null and "cheques"."cheque_date" is null));--> statement-breakpoint
ALTER TABLE "cheques" ADD CONSTRAINT "cheques_deposit_requires_date_check" CHECK ("cheques"."deposited_on" is null or ("cheques"."kind" = 'regular' and "cheques"."cheque_date" is not null));--> statement-breakpoint
ALTER TABLE "cheques" ADD CONSTRAINT "cheques_completed_date_check" CHECK (("cheques"."status" in ('cleared', 'settled') and "cheques"."completed_on" is not null) or ("cheques"."status" not in ('cleared', 'settled') and "cheques"."completed_on" is null));--> statement-breakpoint
ALTER TABLE "cheques" ADD CONSTRAINT "cheques_settled_has_deposit_check" CHECK ("cheques"."status" <> 'settled' or "cheques"."deposited_on" is not null);--> statement-breakpoint
ALTER TABLE "cheques" ADD CONSTRAINT "cheques_status_check" CHECK ("cheques"."status" in ('waiting', 'deposited', 'cleared', 'bounced', 'unrealised', 'settled', 'cancelled'));
