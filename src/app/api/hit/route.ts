import { porch } from "@/config/porch";
import { deviceOf, isBot, parseHit, refHost } from "@/lib/stats";
import { addHit } from "@/lib/store";

const ids = porch.links.map((l) => l.platform);

// One view or click from the page's beacon. No cookies, no IP kept: only the time, what, which link, the sender's host, the device kind.
export async function POST(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  const hit = parseHit(await req.json().catch(() => null), ids);
  if (!hit) return new Response(null, { status: 400 });
  if (!isBot(ua)) addHit({ ts: Date.now(), kind: hit.kind, link: hit.link, ref: refHost(hit.ref, new URL(req.url).hostname), device: deviceOf(ua) });
  return new Response(null, { status: 204 });
}
