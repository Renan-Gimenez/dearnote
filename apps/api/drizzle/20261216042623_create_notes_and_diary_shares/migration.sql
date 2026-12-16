CREATE TABLE "diary_shares" (
	"owner_id" uuid,
	"reader_id" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "diary_shares_pkey" PRIMARY KEY("owner_id","reader_id"),
	CONSTRAINT "diary_shares_no_self_share" CHECK ("owner_id" <> "reader_id")
);
--> statement-breakpoint
CREATE TABLE "notes" (
	"id" uuid PRIMARY KEY,
	"title" text,
	"content" text NOT NULL,
	"is_private" boolean DEFAULT false NOT NULL,
	"energy_level" smallint,
	"author_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "notes_energy_level_range" CHECK ("energy_level" IS NULL OR ("energy_level" >= 1 AND "energy_level" <= 4))
);
--> statement-breakpoint
CREATE INDEX "diary_shares_reader_id_idx" ON "diary_shares" ("reader_id");--> statement-breakpoint
CREATE INDEX "notes_author_id_created_at_idx" ON "notes" ("author_id","created_at");--> statement-breakpoint
ALTER TABLE "diary_shares" ADD CONSTRAINT "diary_shares_owner_id_users_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "diary_shares" ADD CONSTRAINT "diary_shares_reader_id_users_id_fkey" FOREIGN KEY ("reader_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_author_id_users_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE;
--> statement-breakpoint
CREATE TRIGGER notes_updated_at
BEFORE UPDATE ON notes
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();