// The one check for a link's address (URL-1), used when saving and when showing, and the platform an address belongs to (EDIT-7).
// No Node imports, so the editor can run it in the browser too.

// The address to save and to show, or undefined for one no link may have. The URL parser does the undisguising: it drops tabs and
// newlines, decodes hosts and writes every IPv4 notation as four numbers, so only what it returns is checked, and only that is kept.
export function linkAddress(typed: string): string | undefined {
  let bare = false, s = typed.replace(/[\u200b\u200e\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g, "").trim(); // unseen characters that chats and contact apps add
  if (/^[/\\@]/.test(s)) return; // "//host", "/page", "@maya"
  if (/^[^\s@:/\\?#]+@[^\s@:/\\?#]+$/.test(s)) s = `mailto:${s.replace(/\.$/, "")}`;
  else if (/^tel:/i.test(s)) s = s.replace(/[\s/]/g, "").replace(/[\u2010-\u2015]/g, "-");
  // No kind, so a website; "example.com:8443" is a host and its port, "tel:911" isn't.
  else if (!/^[a-z][a-z\d+-]*:|^[a-z][a-z\d+.-]*:(?!\d)/i.test(s)) bare = true, s = `https://${s}`;
  if (!URL.canParse(s) || /^(https?:[/\\]*[^/\\?#]*|mailto:[^?]*)[“”‘’„«»‹›「」『』《》•]/i.test(s)) return; // quotes copied with the address would become part of it
  const u = new URL(s);
  // at most 15 digits before an extension, as E.164 has it: more is two numbers run together
  if (u.protocol === "tel:") return u.pathname.split(/[;,x]/i)[0].replace(/\D/g, "").length <= 15 && /^[+(]*\d[\d().,;=a-z-]*$/i.test(u.pathname) ? u.href : undefined;
  if (u.protocol === "mailto:") {
    const host = /^[^\s@]+@([^\s@:/\\?#]+)$/.exec(u.pathname)?.[1];
    return host && URL.canParse(`https://${host}`) && isPublic(new URL(`https://${host}`).hostname) ? u.href : undefined;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return;
  if (u.hostname.endsWith("..")) return;
  if (bare && /^[\d.]+$/.test(u.hostname) && !s.startsWith(`https://${u.hostname}`)) return; // "2125551234" is a phone number, not 126.177.86.130
  u.hostname = u.hostname.replace(/\.$/, "");
  return !u.username && !u.password && isPublic(u.hostname) ? u.href : undefined;
}

// `host` as the URL parser writes it. shortcut: a public name that resolves to a private address passes; the server's own fetches (CHK-1) must check what it resolves to.
function isPublic(host: string) {
  // IPv6: only the public range (2000::/3), without the parts that wrap an IPv4 address (2002:, 2001:0:) or are kept for protocols and examples
  if (host.startsWith("[")) return /^\[[23][\da-f]{3}:/.test(host) && !/^\[(2002:|2001:(:|[\da-f]{1,2}:|1[\da-f]{2}:|db8:)|3fff:(:|[\da-f]{1,3}:))/.test(host);
  // IPv4: this network, private, carrier, loopback, link-local, protocols and examples, multicast and reserved
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host))
    return !/^(0|10|127|22[4-9]|2[3-5]\d|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])|169\.254|172\.(1[6-9]|2\d|3[01])|192\.168|192\.0\.[02]|198\.1[89]|198\.51\.100|203\.0\.113)\./.test(host);
  const name = host.replace(/\.$/, "");
  // the characters too: Chrome accepts "my shop.com" as my%20shop.com, which Node refuses
  return /^[a-z\d._-]*[a-z\d_-]\.[a-z][a-z\d-]+$/.test(name) && !/\.(localhost|local|localdomain|internal|intranet|private|lan|home|corp|home\.arpa)$/.test(name);
}

// The mock's twelve (mocks/app/src/data.js), by host, with the short ones their Share buttons give; the dot or the start before each name keeps look-alikes out.
const platforms: [key: string, host: RegExp][] = [
  ["youtube", /(^|\.)(youtube\.com|youtu\.be)$/],
  ["tiktok", /(^|\.)tiktok\.com$/],
  ["instagram", /(^|\.)instagram\.com$/],
  ["x", /(^|\.)(x|twitter)\.com$/],
  ["threads", /(^|\.)threads\.(net|com)$/],
  ["facebook", /(^|\.)(facebook\.com|fb\.me|fb\.watch)$/],
  ["linkedin", /(^|\.)(linkedin\.com|lnkd\.in)$/],
  ["pinterest", /(^|\.)(pinterest\.com|pin\.it)$/],
  ["spotify", /(^|\.)(spotify\.com|spotify\.link)$/],
  ["twitch", /(^|\.)twitch\.tv$/],
  ["github", /(^|\.)github\.com$/],
  ["patreon", /(^|\.)patreon\.com$/],
];

// Takes what linkAddress returned; undefined is the plain mark.
export function platformOf(address: string) {
  const { hostname } = new URL(address);
  return platforms.find(([, host]) => host.test(hostname))?.[0];
}
