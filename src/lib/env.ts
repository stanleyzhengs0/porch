// #22: the env the server needs, checked once at start (src/instrumentation.ts). Names only: a value is never printed.
export const envNames = ["DATABASE_URL", "AUTH_SECRET", "AUTH_GITHUB_ID", "AUTH_GITHUB_SECRET", "OWNER_GITHUB_ID", "PORCH_URL"] as const;

const url = (v: string) => { try { return new URL(v); } catch { return undefined; } };

// Each variable that's missing or malformed, in envNames' order, then PORCH_FAKES if it is set in production. PORCH_URL may be unset off production (layout.tsx falls back to localhost).
export function envProblems(env: Record<string, string | undefined>): string[] {
  const prod = env.VERCEL_ENV === "production";
  const ok: Record<(typeof envNames)[number], (v: string) => boolean> = {
    DATABASE_URL: (v) => /^postgres(ql)?:\/\/\S/.test(v) && !!url(v),
    AUTH_SECRET: (v) => v.length >= 32,
    AUTH_GITHUB_ID: () => true,
    AUTH_GITHUB_SECRET: () => true,
    OWNER_GITHUB_ID: (v) => /^\d+$/.test(v),
    PORCH_URL: (v) => (prod ? url(v)?.protocol === "https:" && !!url(v)?.hostname : !!url(v)),
  };
  const bad: string[] = envNames.filter((name) => {
    const v = env[name]?.trim();
    if (!v) return name !== "PORCH_URL" || prod;
    return !ok[name](v);
  });
  // SYS-9: the stand-ins (e2e/fakes.ts, docs/app/local-proof.md) are never on in production.
  if (prod && env.PORCH_FAKES?.trim()) bad.push("PORCH_FAKES");
  return bad;
}

export function exitOnBadEnv() {
  const bad = envProblems(process.env);
  if (!bad.length) return;
  console.error(`Missing or invalid env: ${bad.join(", ")} (see .env.example and docs/deploy.md)`);
  process.exit(1);
}

// The public page's address: PORCH_URL, or the local server (metadata, the share card, /qr's code).
export const porchUrl = () => process.env.PORCH_URL || "http://localhost:3000";
