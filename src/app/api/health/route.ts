import { health } from "@/lib/health";
import { ping } from "@/db";

export const dynamic = "force-dynamic";

// Public, for the checks after a deploy (docs/deploy.md): is the database up, and which commit is live. No cookie, no env, no error text.
export async function GET() {
  const { status, body } = await health(ping, process.env.VERCEL_GIT_COMMIT_SHA || "dev");
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
