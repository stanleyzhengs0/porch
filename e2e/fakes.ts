// The stand-ins for every outside service (docs/app/local-proof.md): `PORCH_FAKES` points the app's service files here; Playwright starts it.
// It keeps, in memory, every request it is sent, which a test reads back: GET /_sent (all) or /_sent?path=/emails (one service's), DELETE /_sent to clear.
// Each service's answers are added here with the story that first calls it; until then every call is kept and answered 404.
import { createServer } from "node:http";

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
  sent.push({ method: req.method ?? "GET", path: url.pathname, body, at: new Date().toISOString() });
  json(404, { error: `no stand-in answers ${req.method} ${url.pathname} yet` });
}).listen(port, "127.0.0.1", () => console.log(`fakes on http://127.0.0.1:${port}`));
