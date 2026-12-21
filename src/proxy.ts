import { NextResponse, type NextRequest } from "next/server";
import { isOwner } from "@/lib/owner";

// Every /admin path asks for the password; the page checks it again, so another route to it still fails closed.
export function proxy(req: NextRequest) {
  if (!process.env.PORCH_STATS_PASSWORD) return new NextResponse(null, { status: 404 });
  if (isOwner(req.headers.get("authorization"), process.env.PORCH_STATS_PASSWORD)) return NextResponse.next();
  return new NextResponse("Password needed", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Porch stats", charset="UTF-8"' } });
}

export const config = { matcher: ["/admin", "/admin/:path*", "/admin.:ext"] };
