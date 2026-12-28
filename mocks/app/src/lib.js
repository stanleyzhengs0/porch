// Small tools: a template that escapes, a morph that keeps focus and lets CSS transitions run, dates, a QR encoder, a zip writer.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const raw = (s) => ({ raw: String(s) });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt()};`);
const put = (v) => (v == null || v === false || v === true ? "" : Array.isArray(v) ? v.map(put).join("") : v.raw ?? esc(v));
const h = (s, ...v) => raw(s.reduce((a, x, i) => a + put(v[i - 1]) + x));
const say = (n, one, many = one + "s") => `${num(n)} ${n === 1 ? one : many}`;
const num = (n) => n.toLocaleString("en-US");
const pct = (a, b) => `${b ? Math.round((a / b) * 100) : 0}%`;

// `live` becomes `next` in place: same key (or same place and tag) keeps its node, so a typed word, focus and a moving switch survive.
function morph(live, next) {
  if (live.nodeType !== 1) { if (live.data !== next.data) live.data = next.data; return; }
  for (const { name, value } of [...next.attributes]) if (live.getAttribute(name) !== value) live.setAttribute(name, value);
  for (const { name } of [...live.attributes]) if (!next.hasAttribute(name)) live.removeAttribute(name);
  if (live.matches("textarea")) { if (live.value !== next.value) live.value = next.value; return; }
  if (live.matches("input") && live.type !== "file") { if (live.value !== next.value) live.value = next.value; live.checked = next.checked; }
  const keyed = new Map([...live.children].filter((c) => c.dataset.key).map((c) => [c.dataset.key, c]));
  let at = live.firstChild;
  for (const n of [...next.childNodes]) {
    const key = n.dataset?.key, m = key ? keyed.get(key) : at?.dataset?.key ? null : at;
    if (!m || m.nodeName !== n.nodeName) { live.insertBefore(n, at); continue; }
    if (m === at) at = at.nextSibling; else live.insertBefore(m, at);
    morph(m, n);
  }
  while (at) { const x = at.nextSibling; at.remove(); at = x; }
  if (live.matches("select")) live.value = next.value;
}
const draw = (el, html) => { const t = el.cloneNode(false); t.innerHTML = put(html); morph(el, t); };

// The mock's clock stands still: Monday 21 December 2026, 2 pm, until a journey moves it.
const START = new Date(2026, 11, 21, 14, 0);
let NOW = START;
const DAY = 864e5, MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" "), WD = "Sun Mon Tue Wed Thu Fri Sat".split(" ");
const MONTH = "January February March April May June July August September October November December".split(" ");
const plus = (days, from = NOW) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + days, from.getHours(), from.getMinutes());
const nextYear = (d) => new Date(d.getFullYear() + 1, d.getMonth(), d.getDate(), 14);
const dLong = (d) => `${d.getDate()} ${MONTH[d.getMonth()]}`, dYear = (d) => `${dLong(d)} ${d.getFullYear()}`;
const dShort = (d) => `${d.getDate()} ${MON[d.getMonth()]}`, dWeek = (d) => `${WD[d.getDay()]} ${dShort(d)}`, dSet = (d) => `${dShort(d)} ${d.getFullYear()}`;
const clock = (d) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")} ${d.getHours() < 12 ? "am" : "pm"}`;
const dWhen = (d) => `${dWeek(d)}, ${clock(d)}`;
const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const isoTime = (d) => (d ? `${iso(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}` : "");

// A QR code, byte mode, level M, versions 1 to 5 (84 bytes; the longest Porch address needs 52).
// shortcut: always mask 0; score all eight if a scanner ever struggles.
function qr(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const sizes = [[16, 10, 1], [28, 16, 1], [44, 26, 1], [64, 18, 2], [86, 24, 2]];
  const v = sizes.findIndex(([d]) => bytes.length <= d - 2), [D, E, B] = sizes[v], n = 21 + 4 * v;
  let bits = "0100" + bytes.length.toString(2).padStart(8, "0") + bytes.map((b) => b.toString(2).padStart(8, "0")).join("") + "0000";
  bits = bits.padEnd(Math.ceil(bits.length / 8) * 8, "0").slice(0, D * 8);
  const data = bits.match(/.{8}/g).map((b) => parseInt(b, 2));
  for (let i = 0; data.length < D; i++) data.push(i % 2 ? 17 : 236);
  const mul = (a, b) => { let r = 0; for (; b; b >>= 1) { if (b & 1) r ^= a; a = (a << 1) ^ (a & 128 ? 285 : 0); } return r; };
  let gen = [1];
  for (let i = 0, root = 1; i < E; i++, root = mul(root, 2)) gen = [...gen, 0].map((c, j) => c ^ (j ? mul(gen[j - 1], root) : 0));
  const blocks = Array.from({ length: B }, (_, i) => data.slice((i * D) / B, ((i + 1) * D) / B));
  const ec = blocks.map((b) => { const r = [...b, ...Array(E).fill(0)]; for (let i = 0; i < b.length; i++) { const f = r[i]; gen.forEach((g, j) => (r[i + j] ^= mul(g, f))); } return r.slice(b.length); });
  const mix = (bs) => bs[0].flatMap((_, i) => bs.map((b) => b[i]));
  const stream = [...mix(blocks), ...mix(ec)].map((b) => b.toString(2).padStart(8, "0")).join("");
  const m = Array.from({ length: n }, () => Array(n)), set = (x, y, on) => { if (x >= 0 && y >= 0 && x < n && y < n) m[y][x] = on ? 1 : 0; };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const ring = (cx, cy, r) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const k = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, k !== 4 && (r === 2 ? k !== 1 : k !== 2)); } };
  ring(3, 3, 4); ring(n - 4, 3, 4); ring(3, n - 4, 4); if (v) ring(n - 7, n - 7, 2);
  const f = (i) => (0x5412 >> i) & 1; // level M, mask 0
  for (let i = 0; i < 6; i++) set(8, i, f(i));
  set(8, 7, f(6)); set(8, 8, f(7)); set(7, 8, f(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, f(i));
  for (let i = 0; i < 8; i++) set(n - 1 - i, 8, f(i));
  for (let i = 8; i < 15; i++) set(8, n - 15 + i, f(i));
  set(8, n - 8, 1);
  let k = 0;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
      const x = right - j, y = ((right + 1) & 2) === 0 ? n - 1 - i : i;
      if (m[y][x] === undefined) m[y][x] = +(stream[k++] || 0) ^ ((x + y) % 2 === 0 ? 1 : 0);
    }
  }
  return m;
}
const qrSvg = (text, label) => {
  const m = qr(text), n = m.length;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="${esc(label)}" shape-rendering="crispEdges"><path fill="#fff" d="M-2-2h${n + 4}v${n + 4}h-${n + 4}z"/><path fill="#161616" d="${m.flatMap((r, y) => r.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : ""))).join("")}"/></svg>`;
};

const save = (name, body, type) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(body instanceof Blob ? body : new Blob([body], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
};
// A zip with nothing compressed: enough to open the download and see the promise kept.
function zip(files) {
  const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; };
  const le = (n, size) => Array.from({ length: size }, (_, i) => (n >>> (8 * i)) & 255), out = [], dir = [];
  let at = 0, dirSize = 0;
  for (const [name, text] of files) {
    const nm = new TextEncoder().encode(name), body = typeof text === "string" ? new TextEncoder().encode(text) : text;
    const head = [20, 0, 0, 8, 0, 0, 0, 0, 0x95, 0x5d, ...le(crc(body), 4), ...le(body.length, 4), ...le(body.length, 4), ...le(nm.length, 2), 0, 0];
    const local = new Uint8Array([80, 75, 3, 4, ...head, ...nm]), entry = new Uint8Array([80, 75, 1, 2, 20, 0, ...head, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...le(at, 4), ...nm]);
    out.push(local, body); dir.push(entry); at += local.length + body.length; dirSize += entry.length;
  }
  return new Blob([...out, ...dir, new Uint8Array([80, 75, 5, 6, 0, 0, 0, 0, ...le(files.length, 2), ...le(files.length, 2), ...le(dirSize, 4), ...le(at, 4), 0, 0])], { type: "application/zip" });
}
const cell = (v) => { const s = String(v ?? ""), t = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; return /[",\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t; };
const csv = (rows) => rows.map((r) => r.map(cell).join(",")).join("\r\n");
