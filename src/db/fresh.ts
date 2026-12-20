// `node src/db/fresh.ts`: drops and recreates DATABASE_URL's database, migrates and seeds it, so a gate starts on no earlier run's hits.
import { execFileSync } from "node:child_process";
import postgres from "postgres";

export const withDatabase = (url: string, name: string) => Object.assign(new URL(url), { pathname: `/${name}` }).href;
const nameOf = (url: string) => new URL(url).pathname.slice(1);

// Through the server's own `postgres` database, since a database can't drop itself.
async function admin(url: string, run: (sql: postgres.Sql) => Promise<unknown>) {
  // Every drop goes through here: a production URL in the shell must never lose its database to a test run.
  if (!["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname)) throw new Error(`fresh.ts runs only on localhost, not ${new URL(url).hostname}`);
  const sql = postgres(withDatabase(url, "postgres"), { onnotice: () => {} });
  try { await run(sql); } finally { await sql.end(); }
}
export const drop = (url: string) => admin(url, (sql) => sql`DROP DATABASE IF EXISTS ${sql(nameOf(url))} WITH (FORCE)`);
export const recreate = (url: string) => admin(url, async (sql) => {
  await sql`DROP DATABASE IF EXISTS ${sql(nameOf(url))} WITH (FORCE)`;
  await sql`CREATE DATABASE ${sql(nameOf(url))}`;
});
export const migrate = (url: string) => execFileSync("npx", ["drizzle-kit", "migrate"], { stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, DATABASE_URL: url } });

if (import.meta.main) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  await recreate(url);
  migrate(url);
  const { seed } = await import("./seed.ts");
  const { close } = await import("./client.ts");
  await seed();
  await close();
}
