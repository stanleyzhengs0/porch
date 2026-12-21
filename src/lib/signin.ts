// Who may sign in, and where they land. Auth.js's config lives here, not in src/auth.ts, so node --test can run it through
// @auth/core (next-auth itself won't load outside Next); src/auth.ts hands the same config to NextAuth.
import GitHub from "@auth/core/providers/github";
import type { AuthConfig } from "@auth/core";
import { authAdapter } from "../db/index.ts";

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

// A function, so the database client opens on the first request, not when `next build` imports this.
// Reads AUTH_SECRET, AUTH_GITHUB_ID, AUTH_GITHUB_SECRET (Auth.js's own names) and OWNER_GITHUB_ID from the environment.
export const authConfig = () => ({
  adapter: authAdapter(),
  providers: [GitHub],
  session: { strategy: "database" },
  basePath: "/api/auth",
  pages: { signIn: "/login", error: "/login" },
  callbacks: { signIn: ({ account, profile }) => isOwner(account?.provider, profile?.id) }, // false: no user, account or session row, and ?error=AccessDenied
}) satisfies AuthConfig;
