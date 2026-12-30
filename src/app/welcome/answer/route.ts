import { signedIn } from "@/auth";
import { signUpOpen } from "@/lib/signin";
import { check } from "../check";

// S7's live answer, as a request of its own: a slow server action would hold up "Make my page" (Next sends actions one at a time).
// The proxy marks it no-store.
export async function GET(req: Request) {
  const typed = new URL(req.url).searchParams.get("handle");
  return Response.json(typed && signUpOpen() && (await signedIn()) ? await check(typed) : {});
}
