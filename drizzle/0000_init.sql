CREATE TABLE "hits" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "hits_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"profile_id" integer NOT NULL,
	"ts" timestamp with time zone NOT NULL,
	"kind" text NOT NULL,
	"link" text,
	"source" text,
	"device" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "links" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "links_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"profile_id" integer NOT NULL,
	"platform" text NOT NULL,
	"label" text NOT NULL,
	"handle" text NOT NULL,
	"line" text NOT NULL,
	"url" text NOT NULL,
	"position" integer NOT NULL,
	"visible" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "profiles_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"handle" text NOT NULL,
	"name" text NOT NULL,
	"bio" text NOT NULL,
	"portrait" text NOT NULL,
	"portrait_alt" text NOT NULL,
	"signature" text NOT NULL,
	"time_zone" text NOT NULL,
	"theme" text DEFAULT 'default' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "hits" ADD CONSTRAINT "hits_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "links" ADD CONSTRAINT "links_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "hits_profile_ts" ON "hits" USING btree ("profile_id","ts");--> statement-breakpoint
CREATE UNIQUE INDEX "profiles_handle_lower" ON "profiles" USING btree (lower("handle"));