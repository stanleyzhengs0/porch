"use server";
import { redirect } from "next/navigation";
import { signedIn } from "@/auth";
import { handleFree, makePage } from "@/db";
import { handleProblem, takenWords } from "@/lib/handle";
import { landing, signUpOpen } from "@/lib/signin";

export type Answer = { free?: string; bad?: string };
// What the form says back: what was typed, and what is wrong with either field.
export type Said = Answer & { handle?: string; name?: string; noName?: string };

// S7's live answer. The same words for a taken, reserved or retired name, so nobody learns who had it.
export async function answer(typed: string): Promise<Answer> {
  if (typeof typed !== "string" || !(await signedIn())) return {};
  const problem = handleProblem(typed), handle = typed.toLowerCase();
  if (problem) return { bad: problem };
  return (await handleFree(handle)) ? { free: `${handle} is free` } : { bad: takenWords(handle) };
}

// "Make my page". Someone who has one by now (a second press, another tab) lands on it, unchanged.
export async function make(_: Said, form: FormData): Promise<Said> {
  if (!signUpOpen()) redirect("/welcome"); // the closed words
  const user = await signedIn();
  if (!user) redirect("/login?next=/welcome");
  const handle = String(form.get("handle") ?? ""), name = String(form.get("name") ?? "").trim().slice(0, 60);
  if (!name) return { handle, noName: "Your page needs a name." };
  const problem = await makePage(user, handle, name);
  if (problem) return { handle, name, bad: problem };
  redirect(landing(undefined));
}
