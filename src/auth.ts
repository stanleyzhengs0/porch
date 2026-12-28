import NextAuth from "next-auth";
import { cookies } from "next/headers";
import { cache } from "react";
import { authAdapter, profileOfUser } from "@/db";
import { authConfig } from "@/lib/signin";

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);

// The check every /admin page makes first, and the page it may change: the id of the page the live session's user owns,
// undefined signed out or with no page. Never an id from the request (R2.1, SYS-2). auth() first, so an expired or deleted
// session opens nothing; then the session row's user, as the payload carries no user id. cache: one look per request.
export const owner = cache(async () => {
  if (!(await auth())) return undefined;
  const jar = await cookies();
  const token = jar.get("__Secure-authjs.session-token")?.value || jar.get("authjs.session-token")?.value;
  const user = token ? (await authAdapter().getSessionAndUser!(token))?.user : undefined;
  return user ? profileOfUser(user.id) : undefined;
});
