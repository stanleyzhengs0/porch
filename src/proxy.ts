import { NextResponse, type NextRequest } from "next/server";
import { hasSession } from "@/lib/session-cookie";

// Every /admin path without a session cookie goes to /login. Only the cookie's presence is looked at here (no database in the proxy):
// each page checks the session itself with owner(), so a forged cookie, or another route to the page, still fails closed.
export function proxy(req: NextRequest) {
  if (hasSession(req.cookies)) return NextResponse.next();
  const login = new URL("/login", req.url);
  login.searchParams.set("next", req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.redirect(login);
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
