// /api/health's answer: the database is up when its ping answers within the limit. The error itself never reaches the body.
export async function health(ping: () => Promise<unknown>, commit: string, ms = 2000) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const up = await Promise.race([ping().then(() => true, () => false), new Promise<false>((r) => (timer = setTimeout(r, ms, false)))]);
  clearTimeout(timer);
  return { status: up ? 200 : 503, body: { ok: up, db: up ? "up" : "down", commit } };
}
