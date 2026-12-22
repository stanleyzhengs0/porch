import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  // shortcut: migrations go over DATABASE_URL, Neon's pooled URL on Vercel; switch to Neon's direct DATABASE_URL_UNPOOLED here if a
  // migration fails through the pooler (#23). Not read by default: fresh.ts and the tests point DATABASE_URL at throwaway databases.
  dbCredentials: { url: process.env.DATABASE_URL! },
});
