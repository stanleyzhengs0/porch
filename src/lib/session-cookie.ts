// Imports nothing, so the proxy's bundle stays free of the database code and Auth.js.
// The proxy's look at the request: a non-empty session cookie under either of Auth.js's names (http's, https's). Only its presence;
// whether it's the owner's is the page's owner() check, against the database.
export function hasSession(cookies: { get(name: string): { value: string } | undefined }) {
  return !!(cookies.get("authjs.session-token")?.value || cookies.get("__Secure-authjs.session-token")?.value);
}
