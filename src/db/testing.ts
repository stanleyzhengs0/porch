// Test-only raw SQL for e2e/accounts.spec.ts (#60): rows written as the schema holds them, and a byte-exact snapshot.
// Not exported from index.ts, so app code can't reach it; e2e imports it from ../src/db/testing.ts.
import postgres from "postgres";

const open = () => postgres(process.env.DATABASE_URL!, { onnotice: () => {} }); // connects on its first query
let sql = open();

// profiles.handle and handles.name point at each other, so the two rows go in one transaction with the constraints deferred.
// The portrait columns are filled only where the schema has them.
export async function makePage(values: Record<string, unknown>) {
  const cols = new Set((await sql`SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles'`).map((c) => c.column_name as string));
  const row = { ...values };
  if (cols.has("portrait")) row.portrait = "/me.jpg";
  if (cols.has("portrait_alt")) row.portrait_alt = `${values.name} portrait`;
  return sql.begin(async (tx) => {
    await tx`SET CONSTRAINTS ALL DEFERRED`;
    const [{ id }] = await tx`SELECT nextval(pg_get_serial_sequence('profiles', 'id'))::int AS id`;
    await tx`INSERT INTO handles (name, profile_id) VALUES (${row.handle as string}, ${id})`;
    await tx`INSERT INTO profiles ${tx({ id, ...row })}`;
    return id as number;
  });
}

export const insertLinks = async (rows: Record<string, unknown>[]) =>
  (await sql`INSERT INTO links ${sql(rows as Record<string, postgres.ParameterOrJSON<never>>[])} RETURNING id`).map((r) => r.id as number);

export const insertClick = (profileId: number, linkId: number, source: string) =>
  sql`INSERT INTO hits (profile_id, ts, kind, link_id, source, device) VALUES (${profileId}, now(), 'click', ${linkId}, ${source}, 'phone')`;

// Every row of the page's, in every table with a profile_id, the profile itself, and its user's login, to the byte.
export async function snapshot(profileId: number, userId: string) {
  const owned = (await sql`SELECT DISTINCT table_name FROM information_schema.columns WHERE table_schema = 'public' AND column_name = 'profile_id' ORDER BY 1`).map((r) => r.table_name as string);
  return JSON.stringify({
    profile: await sql`SELECT x::text FROM profiles x WHERE id = ${profileId}`,
    rows: await Promise.all(owned.map((t) => sql`SELECT string_agg(x::text, E'\n' ORDER BY x::text) FROM ${sql(t)} x WHERE profile_id = ${profileId}`)),
    user: await sql`SELECT x::text FROM users x WHERE id = ${userId}`,
    sessions: await sql`SELECT x::text FROM sessions x WHERE user_id = ${userId} ORDER BY 1`,
  });
}

export async function removePage(profileId: number) {
  await sql`DELETE FROM hits WHERE profile_id = ${profileId}`;
  await sql`DELETE FROM links WHERE profile_id = ${profileId}`;
  await sql.begin(async (tx) => {
    await tx`SET CONSTRAINTS ALL DEFERRED`;
    await tx`DELETE FROM profiles WHERE id = ${profileId}`;
    await tx`DELETE FROM handles WHERE profile_id = ${profileId}`;
  });
}

// One Playwright worker runs several spec files on this module: the next file gets a fresh client, as after close() in client.ts.
export const end = () => { const used = sql; sql = open(); return used.end(); };
