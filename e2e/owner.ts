// The owner's session, written to the database as Auth.js writes it after GitHub's round trip, which CI can't make (#21).
// The round trip itself is src/db/auth.test.ts's.
import { randomUUID } from "node:crypto";
import { authAdapter } from "../src/db/index.ts";

export const ownerGitHubId = "4242"; // the test servers' OWNER_GITHUB_ID (playwright.config.ts, tools/lighthouse.mjs)

// A session for the user holding GitHub account `githubId`: the owner's by default, anyone's for the refusals.
export async function ownerSession(token: string = randomUUID(), githubId = ownerGitHubId) {
  const adapter = authAdapter();
  let user = await adapter.getUserByAccount!({ provider: "github", providerAccountId: githubId });
  if (!user) {
    user = await adapter.createUser!({ id: randomUUID(), email: `${githubId}@e2e.test`, emailVerified: null });
    await adapter.linkAccount!({ userId: user.id, type: "oauth", provider: "github", providerAccountId: githubId });
  }
  await adapter.createSession!({ sessionToken: token, userId: user.id, expires: new Date(Date.now() + 86_400_000) });
  return token;
}

// The run's shared session, made once per database by fresh.setup.ts (and edit.spec.ts for its own); a test that signs out makes its own.
export const shared = "e2e-owner-session";
export const cookie = (value: string) => ({ name: "authjs.session-token", value, domain: "localhost", path: "/", expires: -1, httpOnly: true, secure: false, sameSite: "Lax" as const });
export const signedIn = { storageState: { cookies: [cookie(shared)], origins: [] } };
