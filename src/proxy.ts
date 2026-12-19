import { NextResponse, type NextRequest } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";

const digest = (s: string) => createHash("sha256").update(s).digest();

// shortcut: one password for /stats until P-3's GitHub login replaces it. No password set: /stats doesn't exist.
export function proxy(req: NextRequest) {
  const password = process.env.PORCH_STATS_PASSWORD;
  if (!password) return new NextResponse(null, { status: 404 });
  const [, given = ""] = atob(req.headers.get("authorization")?.replace(/^Basic /, "") ?? "").split(":");
  if (timingSafeEqual(digest(given), digest(password))) return NextResponse.next();
  return new NextResponse("Password needed", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Porch stats"' } });
}

export const config = { matcher: "/stats" };
