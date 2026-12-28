// Runs once when the server starts (`next start`, `next dev`, each Vercel instance); `next build` doesn't call it (#22 criterion 4, a CI step).
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") (await import("./lib/env")).exitOnBadEnv();
}
