// Who may sign in, and where they land. Auth.js's config lives here, not in src/auth.ts, so node --test can run it through
// @auth/core (next-auth itself won't load outside Next); src/auth.ts hands the same config to NextAuth.
import GitHub from "@auth/core/providers/github";
import type { AuthConfig } from "@auth/core";
import { authAdapter, profileOfUser, tieFirstProfile } from "../db/index.ts";

// The owner is GitHub's numeric id, never the login or email, which the account holder can change. Unset means nobody.
export function isOwner(provider: string | undefined, githubId: unknown, owner = process.env.OWNER_GITHUB_ID?.trim()) {
  return !!owner && provider === "github" && (typeof githubId === "number" || typeof githubId === "string") && String(githubId) === owner;
}

// `next` from /login's query: a path under /admin on this site, else the stats page.
export function landing(next: string | undefined) {
  const base = "http://porch.invalid";
  try {
    const u = new URL(next ?? "", base);
    if (next?.startsWith("/") && u.origin === base && /^\/admin(\/|$)/.test(u.pathname)) return u.pathname + u.search;
  } catch {}
  return "/admin/stats";
}

// Whether a session's user holds the GitHub account OWNER_GITHUB_ID names, read on every session read: a session row for anyone else
// (a database write, or the owner id changed since) opens nothing.
async function holdsOwnerAccount(userId: string) {
  const owner = process.env.OWNER_GITHUB_ID?.trim();
  return !!owner && (await authAdapter().getUserByAccount!({ provider: "github", providerAccountId: owner }))?.id === userId;
}

// A function, so the database client opens on the first request, not when `next build` imports this.
// Reads AUTH_SECRET, AUTH_GITHUB_ID, AUTH_GITHUB_SECRET (Auth.js's own names) and OWNER_GITHUB_ID from the environment.
export const authConfig = () => ({
  adapter: authAdapter(),
  providers: [GitHub({ account: () => ({}) })], // keep none of GitHub's tokens: Porch reads GitHub only at sign-in, and they never expire
  session: { strategy: "database" },
  basePath: "/api/auth",
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    signIn: ({ account, profile }) => isOwner(account?.provider, profile?.id), // false: no user, account or session row, and ?error=AccessDenied
    // no session token, user id or email in /api/auth/session's answer; the page a user owns is src/auth.ts's owner(), from the session row (R2.1)
    session: async ({ session, user }: { session: { expires: Date }; user: { id: string } }) => {
      const owner = await holdsOwnerAccount(user.id);
      if (owner && !(await profileOfUser(user.id))) await tieFirstProfile(user.id); // R1's seeded page becomes the operator's, once
      return { expires: session.expires.toISOString(), owner };
    },
  },
}) satisfies AuthConfig;
