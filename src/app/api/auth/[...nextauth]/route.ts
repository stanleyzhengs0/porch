import type { NextRequest } from "next/server";
import { handlers } from "@/auth";

export const { GET } = handlers;
// A link is asked for only through the form's action (login/actions.ts), which counts the tries: Auth.js's own address for it would skip the limit.
export const POST = (req: NextRequest) =>
  /\/signin\/(?!github$)/.test(req.nextUrl.pathname) ? new Response(null, { status: 404 }) : handlers.POST(req);
