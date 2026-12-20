import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.ts";

// Opened on first query, not on import, so `next build` needs no database.
let client: ReturnType<typeof open> | undefined;
const open = () => {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  // prepare: false: Neon's pooled URL goes through PgBouncer in transaction mode; plain queries work on both it and a local Postgres.
  return drizzle(postgres(process.env.DATABASE_URL, { prepare: false, connect_timeout: 5, idle_timeout: 20, onnotice: () => {} }), { schema });
};
export const db = () => (client ??= open());
export const close = async () => { await client?.$client.end(); client = undefined; };
