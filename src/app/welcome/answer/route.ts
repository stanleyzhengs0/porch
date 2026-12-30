import { signedIn } from "@/auth";
import { handleFree } from "@/db";
import { handleProblem, takenWords } from "@/lib/handle";
import { signUpOpen } from "@/lib/signin";

// S7's live answer, as a request of its own: a slow server action would hold up "Make my page" (Next sends actions one at a time).
// The same words for a taken, reserved or retired name, so nobody learns who had it. The proxy marks it no-store.
export async function GET(req: Request) {
  const typed = new URL(req.url).searchParams.get("handle");
  if (!typed || !signUpOpen() || !(await signedIn())) return Response.json({});
  const problem = handleProblem(typed), handle = typed.toLowerCase();
  if (problem) return Response.json({ bad: problem });
  return Response.json((await handleFree(handle)) ? { free: `${handle} is free` } : { bad: takenWords(handle) });
}
