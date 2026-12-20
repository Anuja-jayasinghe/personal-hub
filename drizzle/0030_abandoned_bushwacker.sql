CREATE TABLE "warranty_claims" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"item_id" uuid NOT NULL,
	"claimed_on" date NOT NULL,
	"problem" text NOT NULL,
	"contact" text,
	"reference" text,
	"outcome" text DEFAULT 'open' NOT NULL,
	"cost" numeric(14, 2),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "warranty_claims_outcome_check" CHECK ("warranty_claims"."outcome" in ('open', 'repaired', 'replaced', 'refunded', 'rejected'))
);
--> statement-breakpoint
ALTER TABLE "warranty_claims" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "warranty_covers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"item_id" uuid NOT NULL,
	"label" text NOT NULL,
	"provider" text,
	"starts_on" date,
	"months" integer,
	"ends_on" date,
	"conditions" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "warranty_covers_months_check" CHECK ("warranty_covers"."months" between 1 and 600)
);
--> statement-breakpoint
ALTER TABLE "warranty_covers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "warranty_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"category" text,
	"room" text,
	"brand" text,
	"model" text,
	"serial_number" text,
	"purchased_on" date,
	"seller" text,
	"seller_phone" text,
	"price" numeric(14, 2),
	"paper_location" text,
	"notes" text,
	"visibility" text DEFAULT 'private' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "warranty_items_name_check" CHECK (char_length("warranty_items"."name") between 1 and 120),
	CONSTRAINT "warranty_items_visibility_check" CHECK ("warranty_items"."visibility" in ('private', 'shared')),
	CONSTRAINT "warranty_items_status_check" CHECK ("warranty_items"."status" in ('active', 'replaced', 'sold', 'discarded'))
);
--> statement-breakpoint
ALTER TABLE "warranty_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "warranty_claims" ADD CONSTRAINT "warranty_claims_item_id_warranty_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."warranty_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "warranty_covers" ADD CONSTRAINT "warranty_covers_item_id_warranty_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."warranty_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "warranty_claims_item_idx" ON "warranty_claims" USING btree ("item_id");--> statement-breakpoint
CREATE INDEX "warranty_covers_item_idx" ON "warranty_covers" USING btree ("item_id");--> statement-breakpoint
CREATE INDEX "warranty_items_visibility_idx" ON "warranty_items" USING btree ("visibility");