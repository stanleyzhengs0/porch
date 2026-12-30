// Names no handle can take: a handle is served at /<handle>, so each of these is, or may become, one of the app's own paths.
// The plan's list, the common ones, and every name src/app serves at its top level, by its served name and its stem (reserved.test.ts walks it),
// what Next serves beside them, every file in public/, and every route planned in docs/app/requirements.md §2 (handle-reserved.test.ts).
const reserved = new Set([
  "admin", "api", "login", "logout", "signup", "signin", "stats", "settings", "help", "about", "pricing", "terms", "privacy",
  "account", "dashboard", "www", "static", "assets", "qr", "ops", "welcome", "report", "signups", "me.jpg",
  "_next", "favicon", "favicon.ico", "icon", "icon.svg", "opengraph-image", "twitter-image", "page", "layout", "error", "not-found", "globals",
  "robots", "robots.txt", "sitemap", "sitemap.xml", "manifest", "manifest.webmanifest", "default", "loading", "template", "route",
]);

// `Admin`, `ADMIN` and `admin.` are all /admin to a visitor's eye.
export const isReserved = (handle: string) => reserved.has(handle.toLowerCase().replace(/^[.-]+|[.-]+$/g, ""));
