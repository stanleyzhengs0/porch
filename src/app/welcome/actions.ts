"use server";
import { redirect } from "next/navigation";
import { signedIn } from "@/auth";
import { makePage } from "@/db";
import { firstLetter } from "@/lib/first-letter";
import { landing, signUpOpen } from "@/lib/signin";

// What the form says back: what was typed, and what is wrong with either field or, `failed`, with the send.
export type Said = { handle?: string; name?: string; free?: string; bad?: string; noName?: string; failed?: string };

// "Make my page". Someone who has one by now (a second press, another tab) lands on it, unchanged.
export async function make(_: Said, form: FormData): Promise<Said> {
  if (!signUpOpen()) redirect("/welcome"); // the closed words
  const user = await signedIn();
  if (!user) redirect("/login?next=/welcome");
  const handle = String(form.get("handle") ?? "");
  const name = String(form.get("name") ?? "").replace(/\p{Cc}/gu, " ").trim().slice(0, 60).replace(/[\ud800-\udbff]$/, ""); // never half an emoji
  if (!firstLetter(name)) return { handle, noName: "Your page needs a name." }; // empty, or only characters nobody sees
  const problem = await makePage(user, handle, name);
  if (problem) return { handle, name, bad: problem };
  redirect(landing(undefined));
}
