import { NextResponse, type NextRequest } from "next/server";
import { hasSession } from "@/lib/session-cookie";

// SYS-5: every page's content policy: only this site and, once a video is tapped, its player. Next puts the nonce it finds in it on its
// own scripts. Styles stay 'unsafe-inline': the stats' bars and next/image use style attributes, which no nonce covers.
const policy = (nonce: string, login: boolean, closed: boolean) => [
  "default-src 'self'",
  `script-src 'self' 'nonce-${nonce}'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`, // React's dev build uses eval
  "style-src 'self' 'unsafe-inline'",
  "frame-src https://www.youtube-nocookie.com",
  "object-src 'none'",
  "base-uri 'none'",
  `form-action 'self'${login ? " https://github.com" : ""}`, // before its script loads, the GitHub form is redirected there
  ...(closed ? ["frame-ancestors 'none'"] : []),
].join("; ");

// Every /admin path without a session cookie goes to /login. Only the cookie's presence is looked at here (no database in the proxy):
// each page checks the session itself with owner(), so a forged cookie, or another route to the page, still fails closed.
function gate(req: NextRequest, path: string) {
  if (!/^\/admin(\/|\.|$)/.test(path)) return; // "/admin.json" too: Next answers a path with its data suffix
  if (hasSession(req.cookies))
    // /admin itself, until the Page screen (S8) lands: the only admin screen is the stats
    return path === "/admin" ? NextResponse.redirect(new URL("/admin/stats", req.url)) : undefined;
  const login = new URL("/login", req.url);
  login.searchParams.set("next", req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.redirect(login);
}

// The path as Next's router reads it: "/%61dmin" is "/admin".
const decoded = (path: string) => { try { return decodeURIComponent(path); } catch { return path; } };

export function proxy(req: NextRequest) {
  const path = decoded(req.nextUrl.pathname);
  const closed = /^\/(admin|login|signup|welcome|ops|api\/auth)(\/|\.|$)/.test(path); // admin, sign-in (Auth.js's own sign-out page too), sign-up, S7 and the desk
  const nonce = btoa(crypto.randomUUID());
  const csp = policy(nonce, path === "/login" || path === "/signup", closed);
  const headers = new Headers(req.headers);
  headers.set("content-security-policy", csp); // where Next looks for the nonce
  headers.set("x-nonce", nonce); // for page.tsx's own inline script
  headers.set("x-path", req.nextUrl.pathname); // for not-found.tsx, which Next gives no params
  const res = gate(req, path) ?? NextResponse.next({ request: { headers } });
  res.headers.set("Content-Security-Policy", csp);
  if (closed) {
    res.headers.set("Cache-Control", "private, no-store");
    res.headers.set("X-Robots-Tag", "noindex");
  }
  return res;
}

// Every page, 404s included; not Next's own files or the three endpoints only machines call (/api/health never waits on the proxy).
export const config = { matcher: ["/((?!_next/static/|_next/image$|api/(?:hit|health|email/events)$).*)"] };
