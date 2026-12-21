import { NextResponse, type NextRequest } from "next/server";

// Every /admin path without a session cookie goes to /login. Only the cookie's presence is looked at here (no database in the proxy):
// each page checks the session itself with owner(), so a forged cookie, or another route to the page, still fails closed.
export function proxy(req: NextRequest) {
  if (req.cookies.get("authjs.session-token")?.value || req.cookies.get("__Secure-authjs.session-token")?.value) return NextResponse.next(); // Auth.js's names on http and https
  const login = new URL("/login", req.url);
  login.searchParams.set("next", req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.redirect(login);
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
