import { createHash, timingSafeEqual } from "node:crypto";

const digest = (s: string) => createHash("sha256").update(s).digest();

// shortcut: one Basic-auth password (PORCH_STATS_PASSWORD) until P-3's GitHub login. Unset means nobody gets in.
export function isOwner(authorization: string | null, password: string | undefined) {
  if (!password || !authorization?.startsWith("Basic ")) return false;
  const raw = Buffer.from(authorization.slice(6), "base64").toString("utf8"); // never throws, unlike atob
  const colon = raw.indexOf(":");
  return colon >= 0 && timingSafeEqual(digest(raw.slice(colon + 1)), digest(password));
}
