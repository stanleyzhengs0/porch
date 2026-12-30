import { handleFree } from "@/db";
import { handleProblem, takenWords } from "@/lib/handle";

// What S7 says about a handle, live and before the form is sent. The same words for a taken, reserved or retired name, so nobody learns who had it.
export async function check(typed: string): Promise<{ free?: string; bad?: string }> {
  const bad = handleProblem(typed), handle = typed.toLowerCase();
  if (bad) return { bad };
  return (await handleFree(handle)) ? { free: `${handle} is free` } : { bad: takenWords(handle) };
}
