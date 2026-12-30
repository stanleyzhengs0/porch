// Who may sign in, and where they land. Auth.js's config lives here, not in src/auth.ts, so node --test can run it through
// @auth/core (next-auth itself won't load outside Next); src/auth.ts hands the same config to NextAuth.
import { createHash, randomBytes } from "node:crypto";
import { isIPv6 } from "node:net";
import GitHub from "@auth/core/providers/github";
import type { EmailConfig } from "@auth/core/providers";
import type { AuthConfig } from "@auth/core";
import { authAdapter, profileOfUser, signInLinkLive, tieFirstProfile } from "../db/index.ts";
import { brand } from "./brand.ts";
import { porchUrl } from "./env.ts";
import { cleanName, firstLetter } from "./first-letter.ts";
import { handleProblem } from "./handle.ts";
import { footer, sendEmail } from "./mail.ts";

// ACC-8: closed unless PORCH_OPEN is 1. Closed, only the owner gets in, and no user row is made for anyone else.
export const signUpOpen = () => process.env.PORCH_OPEN?.trim() === "1";

// The owner is GitHub's numeric id, never the login or email, which the account holder can change. Unset means nobody.
export function isOwner(provider: string | undefined, githubId: unknown, owner = process.env.OWNER_GITHUB_ID?.trim()) {
  return !!owner && provider === "github" && (typeof githubId === "number" || typeof githubId === "string") && String(githubId) === owner;
}

// `next` from /login's query: a path under /admin on this site, or S7 with the name brought to S3, else the stats page. It goes in the
// emailed link, so a longer one than any of ours is refused too.
export function landing(next: string | undefined) {
  const base = "http://porch.invalid";
  try {
    const u = new URL(next ?? "", base);
    if (next?.startsWith("/") && next.length <= 1000 && u.origin === base && /^\/(admin(\/|$)|welcome$)/.test(u.pathname)) return u.pathname + u.search;
  } catch {}
  return "/admin/stats";
}

// A typed address as it is stored, counted and sent to; undefined when it isn't one. NFKC first, so a look-alike @ can't split it later.
export function emailAddress(typed: string | undefined) {
  const email = typed?.normalize("NFKC").trim().toLowerCase() ?? "";
  return email.length <= 254 && /^[^\s@"(),:;<>[\]\\\p{C}]+@[\p{L}\p{N}-]+(\.[\p{L}\p{N}-]+)+$/u.test(email) ? email : undefined;
}

// Who the limiter counts as one network: the visitor's address from the header Vercel sets itself (a visitor's own copy is replaced), an IPv6
// one cut to its /64, which is one customer's. Off Vercel nothing vouches for the header, so everyone is one network.
export function network(headers: Headers, onVercel = !!process.env.VERCEL) {
  const ip = (onVercel && headers.get("x-vercel-forwarded-for")?.split(",")[0].trim()) || "unknown";
  const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip)?.[1];
  if (v4 || !isIPv6(ip)) return v4 ?? ip;
  const [head, tail] = new URL(`http://[${ip.split("%")[0]}]`).hostname.slice(1, -1).split("::").map((s) => s.split(":").filter(Boolean));
  const groups = tail ? [...head, ...Array(8 - head.length - tail.length).fill("0"), ...tail] : head;
  return `${groups.slice(0, 4).join(":")}::/64`;
}

// E1. The emailed link opens S6 (/login/confirm), never Auth.js's callback, which would use it up: mail scanners open every link (ACC-2).
// Its host is PORCH_URL's, not the request's, which a visitor can write.
const emailLinks = (): EmailConfig => ({
  id: "email", type: "email", name: "Email", maxAge: 60 * 60, secret: process.env.AUTH_SECRET,
  normalizeIdentifier: (typed) => { const to = emailAddress(typed); if (!to) throw new Error("not an email address"); return to; },
  async sendVerificationRequest({ identifier, token, url }) {
    const back = new URL(new URL(url).searchParams.get("callbackUrl") ?? url);
    const link = new URL(`/login/confirm?${new URLSearchParams({ token, email: identifier, next: landing(back.pathname + back.search) })}`, porchUrl());
    await sendEmail({ to: identifier, kind: "signin", subject: `Sign in to ${brand.name}`,
      text: `Open this to sign in: ${link}. It works for one hour, once. Didn't ask? Ignore this; nobody gets in without it.\n\n${footer()}` });
  },
});

// Hashed as Auth.js hashes a sign-in link's, with the provider's secret above. An E2 link's hash ends differently, so neither kind works as the other.
const hashed = (token: string, kind = "") => createHash("sha256").update(`${token}${process.env.AUTH_SECRET}${kind}`).digest("hex");

// S6: whether the link's button would sign in.
export const linkLive = (email: string, token: string) => signInLinkLive(email, hashed(token));

// GitHub, asked for the account and its list of addresses. The account itself names an address without saying whether it is verified, so that one
// is never used: only the list's primary, and only marked verified (ACC-4). None, or no list: no address, and S7 asks for one.
// An address on a user is therefore always a confirmed one, by GitHub or by a link; Auth.js leaves `email_verified` empty for GitHub's.
const gitHub = () => GitHub({
  account: () => ({}), // keep none of GitHub's tokens: we read GitHub only at sign-in, and they never expire
  enterprise: { baseUrl: process.env.PORCH_FAKES?.trim() || undefined }, // the stand-in (docs/app/local-proof.md)
  userinfo: {
    async request({ tokens, provider }: { tokens: { access_token?: string }; provider: { userinfo?: { url?: URL } } }) {
      const ask = async (url: string) => {
        const res = await fetch(url, { headers: { authorization: `Bearer ${tokens.access_token}`, "user-agent": "authjs" }, signal: AbortSignal.timeout(10_000) });
        if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
        return res.json();
      };
      const url = String(provider.userinfo?.url);
      const profile = await ask(url);
      const list: { email: string; primary: boolean; verified: boolean }[] = await ask(`${url}/emails`).catch(() => []);
      const given = list.find((e) => e.primary && e.verified === true)?.email;
      let email = emailAddress(given) ?? null;
      if (email !== given?.toLowerCase()) email = null; // tidying made it another address, which GitHub didn't verify
      // The owner is let in by id even when their address already has an account (they signed up by email first): they get a user of their own,
      // without the address, so nothing is joined (ACC-5) and /ops is never out of reach.
      if (email && isOwner("github", profile.id) && (await authAdapter().getUserByEmail!(email))) email = null;
      return { ...profile, name: profile.name ?? "", email }; // "", or Auth.js would call them by their login
    },
  },
});

// S7's email step (ACC-6): the page asked for travels in `next`, from the form to S5. Undefined for any other `next`.
export function pageAsked(next: string) {
  const { pathname, searchParams: q } = new URL(next, "http://porch.invalid");
  const handle = q.get("handle") ?? "", name = cleanName(q.get("name") ?? "");
  return pathname === "/welcome" && firstLetter(name) && !handleProblem(handle) ? { handle: handle.toLowerCase(), name } : undefined; // E2 says the handle: only a real one
}

// An address waiting to be a user's: verification_tokens' identifier (docs/app/data.md).
const change = (userId: string, email: string) => `change:${userId}:${email}`;

// E2. An address that has an account gets no link, and the form says the same (ACC-7).
export async function sendConfirm(userId: string, email: string, page: { handle: string; name: string }) {
  let text = `Someone tried to use this address for another ${brand.name} page. Nothing changed.`;
  if (!(await authAdapter().getUserByEmail!(email))) {
    const token = randomBytes(32).toString("hex");
    await authAdapter().createVerificationToken!({ identifier: change(userId, email), token: hashed(token, "change"), expires: new Date(Date.now() + 60 * 60 * 1000) });
    const link = new URL(`/login/confirm?${new URLSearchParams({ user: userId, email, ...page, token })}`, porchUrl());
    text = `Open this to use ${email} for ${brand.address}/${page.handle}: ${link}. Didn't ask? Ignore this.`;
  }
  await sendEmail({ to: email, kind: "change", subject: `Confirm your new email for ${brand.name}`, text: `${text}\n\n${footer()}` });
}

// Whether E2's button would confirm the address.
export const confirmLive = (userId: string, email: string, token: string) => signInLinkLive(change(userId, email), hashed(token, "change"));

// E2's button: the address becomes the user's, once, if it is still nobody's and they still have none. It signs nobody in.
export async function confirmEmail(userId: string, email: string, token: string) {
  const db = authAdapter();
  const used = await db.useVerificationToken!({ identifier: change(userId, email), token: hashed(token, "change") });
  if (!used || used.expires < new Date()) return false;
  const user = await db.getUser!(userId);
  if (!user || user.email || (await db.getUserByEmail!(email))) return false;
  try { await db.updateUser!({ id: userId, email, emailVerified: new Date() }); }
  catch (error) { if (await db.getUserByEmail!(email)) return false; throw error; } // the column is unique: another account took the address at this moment
  return true;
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
  providers: [emailLinks(), gitHub()],
  session: { strategy: "database" },
  basePath: "/api/auth",
  pages: { signIn: "/login", error: "/login", verifyRequest: "/login/sent" },
  callbacks: {
    // An email link, both when it is asked for and when it is used: anyone's while open, else the owner's, else S3's closed words.
    // GitHub: anyone's while open, else the owner's. false: no user, account or session row, and ?error=AccessDenied
    signIn: async ({ user, account, profile }) => account?.type === "email"
      ? signUpOpen() || (await holdsOwnerAccount(user.id!)) || "/signup"
      : signUpOpen() || isOwner(account?.provider, profile?.id),
    // no session token, user id or email in /api/auth/session's answer; the page a user owns is src/auth.ts's owner(), from the session row (R2.1)
    session: async ({ session, user }: { session: { expires: Date }; user: { id: string } }) => {
      const owner = await holdsOwnerAccount(user.id);
      if (owner && !(await profileOfUser(user.id))) await tieFirstProfile(user.id); // R1's seeded page becomes the operator's, once
      return { expires: session.expires.toISOString(), owner };
    },
  },
}) satisfies AuthConfig;
