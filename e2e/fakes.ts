// The stand-ins for every outside service (docs/app/local-proof.md): `PORCH_FAKES` points the app's service files here; Playwright starts it.
// It keeps, in memory, every request it is sent, which a test reads back: GET /_sent (all) or /_sent?path=/emails (one service's), DELETE /_sent to clear.
// Each service's answers are added here with the story that first calls it; until then every call is kept and answered 404.
import { createHmac, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { standInSecret } from "../src/lib/mail.ts";

const sent: { method: string; path: string; body: unknown; at: string }[] = [];
const port = Number(process.argv[2] ?? 3190);

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://fakes");
  const json = (status: number, body: unknown) => res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
  if (url.pathname === "/_sent") {
    if (req.method === "DELETE") return json(200, sent.splice(0).length);
    const path = url.searchParams.get("path");
    return json(200, path ? sent.filter((s) => s.path.startsWith(path)) : sent);
  }
  let text = "";
  for await (const chunk of req) text += chunk;
  let body: unknown = text || undefined;
  try { body = text ? JSON.parse(text) : undefined; } catch {}
  // Email (Resend): POST /_bounce { to, url } posts a Resend `email.bounced` event for `to` to `url`, signed the Svix way with RESEND_WEBHOOK_SECRET, or the stand-in key the app also falls back to.
  if (req.method === "POST" && url.pathname === "/_bounce") {
    const { to, url: target } = body as { to: string; url: string };
    const event = JSON.stringify({ type: "email.bounced", created_at: new Date().toISOString(), data: { email_id: randomUUID(), to: [to], bounce: { type: "Permanent", message: "mailbox does not exist" } } });
    const id = `msg_${randomUUID()}`, ts = String(Math.floor(Date.now() / 1000));
    const key = Buffer.from((process.env.RESEND_WEBHOOK_SECRET?.trim() || standInSecret).replace(/^whsec_/, ""), "base64");
    const sig = createHmac("sha256", key).update(`${id}.${ts}.${event}`).digest("base64");
    const res = await fetch(target, { method: "POST", body: event, headers: { "content-type": "application/json", "svix-id": id, "svix-timestamp": ts, "svix-signature": `v1,${sig}` } });
    return json(res.ok ? 200 : 502, { status: res.status });
  }
  // GitHub's own screen: handed on to GitHub's address, which the browser test answers (signin.spec.ts); github.spec.ts has a stand-in of its own for the round trip.
  if (url.pathname === "/login/oauth/authorize")
    return res.writeHead(200, { "content-type": "text/html" }).end(`<script>location.replace("https://github.com" + location.pathname + location.search)</script>`);
  sent.push({ method: req.method ?? "GET", path: url.pathname, body, at: new Date().toISOString() });
  if (req.method === "POST" && url.pathname === "/emails") return json(200, { id: `email_${randomUUID()}` });
  json(404, { error: `no stand-in answers ${req.method} ${url.pathname} yet` });
}).listen(port, "127.0.0.1", () => console.log(`fakes on http://127.0.0.1:${port}`));
