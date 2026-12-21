import NextAuth from "next-auth";
import { authConfig } from "@/lib/signin";

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);

// The check every /admin page makes first. Only the owner can hold a session: signin.ts refuses every other account before a row is written.
// shortcut: a session is trusted until it expires (30 days), so changing OWNER_GITHUB_ID needs `DELETE FROM sessions`; compare the session's account id when R2 has users.
export async function owner() {
  return !!(await auth())?.user;
}
