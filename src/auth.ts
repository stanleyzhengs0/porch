import NextAuth from "next-auth";
import { authConfig } from "@/lib/signin";

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);

// The check every /admin page makes first: a live session whose user holds the GitHub account OWNER_GITHUB_ID names (signin.ts's session callback).
export async function owner() {
  return ((await auth()) as { owner?: boolean } | null)?.owner === true;
}
