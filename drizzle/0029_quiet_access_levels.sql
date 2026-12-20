CREATE TABLE "access_grant_add_rollback" (
	"person_id" uuid NOT NULL,
	"area" text NOT NULL,
	"migrated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "access_grant_add_rollback_person_id_area_pk" PRIMARY KEY("person_id", "area")
);
--> statement-breakpoint
ALTER TABLE "access_grant_add_rollback" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "access_grant_add_rollback" ADD CONSTRAINT "access_grant_add_rollback_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.access_grant_add_to_edit()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF NEW.level = 'add' THEN
    INSERT INTO public.access_grant_add_rollback (person_id, area)
    VALUES (NEW.person_id, NEW.area)
    ON CONFLICT (person_id, area) DO NOTHING;
    NEW.level := 'edit';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER access_grants_add_to_edit
BEFORE INSERT OR UPDATE OF level ON public.access_grants
FOR EACH ROW EXECUTE FUNCTION public.access_grant_add_to_edit();
--> statement-breakpoint
INSERT INTO "access_grant_add_rollback" ("person_id", "area")
SELECT "person_id", "area" FROM "access_grants" WHERE "level" = 'add'
ON CONFLICT ("person_id", "area") DO NOTHING;
--> statement-breakpoint
UPDATE "access_grants" SET "level" = 'edit', "updated_at" = now() WHERE "level" = 'add';
