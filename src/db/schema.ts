// The tables. Every table but profiles carries profile_id, so a second profile is rows, not a migration (plan §3).
import { sql } from "drizzle-orm";
import { boolean, index, integer, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export const profiles = pgTable("profiles", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  handle: text().notNull(),
  name: text().notNull(),
  bio: text().notNull(),
  portrait: text().notNull(),
  portraitAlt: text("portrait_alt").notNull(),
  signature: text().notNull(),
  timeZone: text("time_zone").notNull(),
  theme: text().notNull().default("default"),
}, (t) => [uniqueIndex("profiles_handle_lower").on(sql`lower(${t.handle})`)]);

const profileId = () => integer("profile_id").notNull().references(() => profiles.id);

export const links = pgTable("links", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  profileId: profileId(),
  platform: text().notNull(),
  label: text().notNull(),
  handle: text().notNull(),
  line: text().notNull(),
  url: text().notNull(),
  position: integer().notNull(),
  visible: boolean().notNull().default(true),
});

export const hits = pgTable("hits", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  profileId: profileId(),
  ts: timestamp({ withTimezone: true }).notNull(),
  kind: text({ enum: ["view", "click"] }).notNull(),
  // shortcut: the link's id as text, no foreign key; make it an integer link_id referencing links when links can be deleted.
  link: text(), // the clicked link's id, as the beacon sends it from data-link
  source: text(), // the referring host; null is Direct
  device: text({ enum: ["phone", "tablet", "desktop"] }).notNull(),
}, (t) => [index("hits_profile_ts").on(t.profileId, t.ts)]);
