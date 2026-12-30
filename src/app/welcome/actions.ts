"use server";
import { redirect } from "next/navigation";
import { emailLink } from "@/app/login/actions";
import { owner, sessionUser } from "@/auth";
import { makePage } from "@/db";
import { cleanName, firstLetter } from "@/lib/first-letter";
import { confirmEmail, landing, signUpOpen } from "@/lib/signin";
import { check } from "./check";

// What the form says back: what was typed, and what is wrong with a field or, `failed`, with the send.
export type Said = { handle?: string; name?: string; email?: string; badEmail?: string; free?: string; bad?: string; noName?: string; failed?: string };

// "Make my page". Someone who has one by now (a second press, another tab) lands on it, unchanged.
export async function make(_: Said, form: FormData): Promise<Said> {
  if (!signUpOpen()) redirect("/welcome"); // the closed words
  const user = await sessionUser();
  if (!user) redirect("/login?next=/welcome");
  const handle = String(form.get("handle") ?? "");
  const name = cleanName(String(form.get("name") ?? ""));
  const email = String(form.get("email") ?? "").slice(0, 300);
  if (!firstLetter(name)) return { handle, email, noName: "Your page needs a name." }; // empty, or only characters nobody sees
  // ACC-6: no confirmed address, no page yet. It is made when E2's link is used, so the handle is checked now.
  if (!user.email) {
    if (await owner()) redirect(landing(undefined));
    const { bad } = await check(handle);
    if (bad) return { handle, name, email, bad };
    const step = new FormData();
    step.set("email", email);
    step.set("next", `/welcome?${new URLSearchParams({ handle, name })}`);
    const { bad: badEmail, failed } = await emailLink({}, step); // sent: on to S5
    return { handle, name, email, badEmail, failed };
  }
  const problem = await makePage(user.id, handle, name);
  if (problem) return { handle, name, bad: problem };
  redirect(landing(undefined));
}

// E2's button (/login/confirm): the address is the account's from now on, and the page asked for with it is made. Only for the
// account that asked, signed in here: anyone else's press would give their own address to a stranger's account.
export async function confirm(form: FormData) {
  if (!signUpOpen()) redirect("/welcome"); // the closed words
  const [user, email, token, handle, typed] = ["user", "email", "token", "handle", "name"].map((field) => String(form.get(field) ?? ""));
  if ((await sessionUser())?.id !== user) redirect(`/login/confirm?${new URLSearchParams({ user, email, handle, name: typed, token })}`); // which says so
  // a second press lands on the page the first one made; any other dead link says it has expired
  if (!(await confirmEmail(user, email, token))) redirect((await owner()) ? landing(undefined) : `/login/confirm?${new URLSearchParams({ user, email, handle, name: typed, token })}`);
  const name = cleanName(typed);
  if (!firstLetter(name) || (await makePage(user, handle, name))) redirect(`/welcome?${new URLSearchParams({ handle, name })}`); // someone took the handle: S7 says so
  redirect(landing(undefined));
}
