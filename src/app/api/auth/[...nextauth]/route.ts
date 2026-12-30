import { NextRequest } from "next/server";
import { handlers } from "@/auth";
import { landing } from "@/lib/signin";

const usesLink = (req: NextRequest) => /\/callback\/+email\/*$/.test(req.nextUrl.pathname);
const to = (location: string) => new Response(null, { status: 303, headers: { location } });

// Auth.js joins a GitHub account to whoever is signed in when it comes back, such as in another tab since: without the session cookie it opens
// GitHub's own account (ACC-5).
function signedOut(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.set("cookie", req.cookies.getAll().filter((c) => !/^(__Secure-)?authjs\.session-token/.test(c.name)).map((c) => `${c.name}=${encodeURIComponent(c.value)}`).join("; "));
  return new NextRequest(req.url, { headers });
}

// An address that used a link up by being opened would let anyone send you one that signs you in as them: it shows S6, which names the account.
export const GET = (req: NextRequest) => {
  if (/\/callback\/+github\/*$/.test(req.nextUrl.pathname)) return handlers.GET(signedOut(req));
  if (!usesLink(req)) return handlers.GET(req);
  const q = req.nextUrl.searchParams;
  return to(`/login/confirm?${new URLSearchParams({ email: q.get("email") ?? "", token: q.get("token") ?? "", next: landing(q.get("callbackUrl") ?? undefined) })}`);
};

export async function POST(req: NextRequest) {
  const { pathname, origin } = req.nextUrl;
  // A link is asked for only through the form's action (login/actions.ts), which counts the tries: Auth.js's own address for it would skip the limit.
  if (/\/signin\/(?!github$)/.test(pathname)) return new Response(null, { status: 404 });
  if (/\/callback\/+github\/*$/.test(pathname)) return new Response(null, { status: 404 }); // GitHub comes back by GET, where signedOut() is
  if (!usesLink(req)) return handlers.POST(req);
  // S6's button, and only from our own page. Browsers too old to send Sec-Fetch-Site send Origin.
  const site = req.headers.get("sec-fetch-site"), from = req.headers.get("origin");
  const ours = site ? site === "same-origin" : !!from && URL.canParse(from) && new URL(from).host === req.headers.get("host");
  if (!ours) return to("/login");
  const form = await req.formData().catch(() => new FormData()), said = (name: string) => String(form.get(name) ?? "");
  const headers = new Headers(req.headers);
  for (const name of ["content-type", "content-length"]) headers.delete(name);
  // Auth.js reads a link from the address, so it is handed one here, inside the server.
  return handlers.GET(new NextRequest(`${origin}/api/auth/callback/email?${new URLSearchParams({ email: said("email"), token: said("token"), callbackUrl: landing(said("next")) })}`, { headers }));
}
