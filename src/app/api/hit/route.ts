import { deviceOf, fromQr, isBot, parseHit, qrSource, refHost } from "@/lib/stats";
import { addHit, firstProfileId, profileByHandle, readLinks } from "@/db";
import { linkAddress } from "@/lib/link-address";

// One view or click from the page's beacon. No cookies, no IP kept: only the time, what, which link, the sender's host, the device kind.
export async function POST(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  if (Number(req.headers.get("content-length")) > 2048) return new Response(null, { status: 413 });
  // shortcut: a chunked body (no Content-Length) is read whole before this check; Vercel caps it at 4.5 MB. Stream and stop at 2 KB if self-hosted.
  const body = await req.text();
  if (body.length > 2048) return new Response(null, { status: 413 }); // a real hit is under 600 bytes
  // shortcut: no rate limit, so a script can fill the table with fake views; add a per-IP counter in memory if that starts.
  if (isBot(ua)) return new Response(null, { status: 204 });
  // The cheap checks first: a bot or a junk body never reaches the database.
  const raw = safeJSON(body);
  const { kind, link, page } = (raw ?? {}) as { kind?: unknown; link?: unknown; page?: unknown };
  const click = kind === "click" && typeof link === "string" && /^\d+$/.test(link); // a link id, or it never reaches the database
  let hit = parseHit(raw, []); // a view needs no link ids
  if ((!hit && !click) || (page !== undefined && typeof page !== "string")) return new Response(null, { status: 400 });
  try {
    const id = page === undefined ? await firstProfileId() : (await profileByHandle(page))?.id; // STAT-1: the page the beacon names; none is the operator's
    // A click counts only for a link the page shows: the id of a hidden link, of one whose address is refused (PAGE-4), or another profile's, is refused.
    if (id && click) hit = parseHit(raw, (await readLinks(id)).filter((l) => linkAddress(l.url)).map((l) => String(l.id)));
    if (!id || !hit) return new Response(null, { status: 400 });
    await addHit(id, { ts: Date.now(), kind: hit.kind, link: hit.link, ref: fromQr(raw) ? qrSource : refHost(hit.ref, new URL(req.url).hostname), device: deviceOf(ua, hit.touch) });
  } catch (e) {
    console.error("hit not stored:", e);
    return new Response(null, { status: 503 }); // the database is down
  }
  return new Response(null, { status: 204 });
}

function safeJSON(s: string): unknown {
  try { return JSON.parse(s); } catch { return null; }
}
