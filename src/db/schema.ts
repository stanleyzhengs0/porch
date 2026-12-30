// The tables. Every table but profiles carries profile_id, so a second profile is rows, not a migration (plan §3).
import { sql } from "drizzle-orm";
import { boolean, date, index, integer, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export const profiles = pgTable("profiles", {
  // by default, not always (R2.1): a page and its first name (handles) go in one transaction, so the id can be taken from the sequence first
  id: integer().primaryKey().generatedByDefaultAsIdentity(),
  handle: text().notNull(),
  name: text().notNull(),
  bio: text().notNull(),
  portrait: text().notNull(),
  portraitAlt: text("portrait_alt").notNull(),
  timeZone: text("time_zone").notNull(),
  theme: text().notNull().default("default"),
  // the user who owns the page (R2.1); null only for R1's seeded page until the owner's next session read ties it (src/lib/signin.ts)
  userId: text("user_id").unique().references(() => users.id),
}, (t) => [uniqueIndex("profiles_handle_lower").on(sql`lower(${t.handle})`)]);

const profileId = () => integer("profile_id").notNull().references(() => profiles.id);

// Every name a page has or had, its current one (profiles.handle) included; lowercase. Its foreign key is DEFERRABLE (drizzle/0004),
// so a page and its first name can go in, or out, in one transaction in either order.
export const handles = pgTable("handles", {
  name: text().primaryKey(),
  profileId: profileId(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Names of deleted accounts, which nobody can claim again: only an HMAC of each, with HANDLE_HASH_KEY, so no page and no profile_id.
// Deleting an account writes them (R2.21); claimHandle looks here.
export const retiredHandles = pgTable("retired_handles", {
  hash: text().primaryKey(),
  retiredAt: timestamp("retired_at", { withTimezone: true }).notNull().defaultNow(),
});

export const links = pgTable("links", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  profileId: profileId(),
  platform: text().notNull(),
  label: text().notNull(),
  handle: text().notNull(),
  url: text().notNull(),
  position: integer().notNull(),
  visible: boolean().notNull().default(true),
});

export const hits = pgTable("hits", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  profileId: profileId(),
  ts: timestamp({ withTimezone: true }).notNull(),
  kind: text({ enum: ["view", "click"] }).notNull(),
  linkId: integer("link_id").references(() => links.id), // the clicked link, one of this profile's (addHit); null for a view
  source: text(), // the referring host; null is Direct
  device: text({ enum: ["phone", "tablet", "desktop"] }).notNull(),
}, (t) => [index("hits_profile_ts").on(t.profileId, t.ts)]);

// Each email about a page, once per key (what it was about, such as `renewal:{period end}:30`): a retried send finds the row and sends nothing.
// No body: sign-in links must not sit in a table, so sign-in emails, which have no page, leave no row (src/lib/mail.ts).
export const sentEmails = pgTable("sent_emails", {
  profileId: profileId(),
  key: text().notNull(),
  kind: text().notNull(),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  failedAt: timestamp("failed_at", { withTimezone: true }), // refused, or in the future while it is being sent (claimEmail); null once it went
}, (t) => [primaryKey({ columns: [t.profileId, t.key] })]);

// How often each address or network used a form anyone can send, by the day (UTC). No page, so no profile_id. `key` holds only a hash, salted
// with the day's random salt, which is the row keyed "salt"; all of them go the next day (underLimit in index.ts).
export const rateLimits = pgTable("rate_limits", {
  day: date().notNull(),
  key: text().notNull(),
  count: integer().notNull().default(0),
  salt: text(), // the "salt" row's only
}, (t) => [primaryKey({ columns: [t.day, t.key] })]);

// Auth.js's tables (its Drizzle adapter's default shape). A user is a login, not a profile, so these carry no profile_id;
// R1 lets one GitHub account in (src/lib/signin.ts), R2 ties a user to the profile they claim.
export const users = pgTable("users", {
  id: text().primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text(),
  email: text().unique(),
  emailVerified: timestamp("email_verified", { mode: "date" }),
  image: text(),
  emailBouncedAt: timestamp("email_bounced_at", { withTimezone: true }), // set by a signed bounce (src/lib/mail.ts): the banner on /admin, a row on /ops
});

export const accounts = pgTable("accounts", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text().$type<"oauth" | "oidc" | "email" | "webauthn">().notNull(),
  provider: text().notNull(),
  providerAccountId: text("provider_account_id").notNull(), // GitHub's numeric user id, as text
  refresh_token: text(),
  access_token: text(),
  expires_at: integer(),
  token_type: text(),
  scope: text(),
  id_token: text(),
  session_state: text(),
}, (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })]);

// Sign-in links waiting to be used: the address and a hash of the link's token, for one hour, once.
export const verificationTokens = pgTable("verification_tokens", {
  identifier: text().notNull(),
  token: text().notNull(),
  expires: timestamp({ mode: "date" }).notNull(),
}, (t) => [primaryKey({ columns: [t.identifier, t.token] })]);

export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp({ mode: "date" }).notNull(),
});
