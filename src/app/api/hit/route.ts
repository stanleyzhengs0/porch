import { porch } from "@/config/porch";
import { deviceOf, isBot, parseHit, refHost } from "@/lib/stats";
import { addHit } from "@/lib/store";

const ids = porch.links.map((l) => l.platform);

// One view or click from the page's beacon. No cookies, no IP kept: only the time, what, which link, the sender's host, the device kind.
export async function POST(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  if (Number(req.headers.get("content-length")) > 2048) return new Response(null, { status: 413 });
  // shortcut: a chunked body (no Content-Length) is read whole before this check; Vercel caps it at 4.5 MB. Stream and stop at 2 KB if self-hosted.
  const body = await req.text();
  if (body.length > 2048) return new Response(null, { status: 413 }); // a real hit is under 600 bytes
  // shortcut: no rate limit, so a script can fill the table with fake views; add a per-IP counter in memory if that starts.
  const hit = parseHit(safeJSON(body), ids);
  if (!hit) return new Response(null, { status: 400 });
  if (!isBot(ua)) addHit({ ts: Date.now(), kind: hit.kind, link: hit.link, ref: refHost(hit.ref, new URL(req.url).hostname), device: deviceOf(ua, hit.touch) });
  return new Response(null, { status: 204 });
}

function safeJSON(s: string): unknown {
  try { return JSON.parse(s); } catch { return null; }
}
