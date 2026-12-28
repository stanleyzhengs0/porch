-- R2.1 (#60), by hand (drizzle-kit generate --custom): what drizzle-kit can't write, between 0003 adding the columns and 0005 dropping hits.link.
-- A page and its first name go in one transaction in either order, so the name's foreign key is checked at commit when asked.
ALTER TABLE "handles" ALTER CONSTRAINT "handles_profile_id_profiles_id_fk" DEFERRABLE;--> statement-breakpoint
-- every page's current name
INSERT INTO "handles" ("name", "profile_id") SELECT lower("handle"), "id" FROM "profiles" ON CONFLICT DO NOTHING;--> statement-breakpoint
-- a click's link id, kept only where it names one of the hit's own profile's links (as addHit always has)
UPDATE "hits" SET "link_id" = "links"."id" FROM "links"
  WHERE "links"."id"::text = "hits"."link" AND "links"."profile_id" = "hits"."profile_id";
