// The running mock: one world (db), one screen's typed words (ui), the address, and what every button does.
let db = world(), route = { id: "S1", q: {} }, ui = blank(), prev = null, here = 0, carry = null, saidT, drag = null, dropped = -1e3, count = 0;
const uis = {}, trail = {}, prefs = { plan: "", mode: "", still: "" };
function blank() { return { f: {}, err: {} }; }
const wide = (w = 768) => innerWidth >= w;
const still = () => document.documentElement.hasAttribute("data-still");
const parse = () => {
  const m = decodeURI(location.hash).match(/^#(\w+)(?:\/([\w-]+))?(?:\?(.*))?$/) ?? [];
  return { id: m[1] ?? "S1", state: m[2], q: Object.fromEntries(new URLSearchParams(location.hash.split("?")[1] ?? "")) };
};
function go(hash, replace) {
  if (hash.startsWith("#")) hash = hash.slice(1);
  if (uis[here]) uis[here].scroll = scrollY;
  if (!replace) here++;
  uis[here] = blank();
  try { history[replace ? "replaceState" : "pushState"]({ here }, "", `#${hash}`); } catch { location.hash = hash; }
  open(true);
}
function open(fresh) {
  prev = route; route = parse(); ui = uis[here] ??= blank(); trail[here] = route.id;
  if (route.id === "creators" || route.id === "index") return void (hideReview(route.id === "creators"), go("S1/default", true));
  if (carry) { Object.assign(ui, carry); carry = null; }
  if (fresh && (route.state || !db.ready)) setup(route);
  if (route.id === "confirmEmail") return void confirmEmail();
  if (fresh) arrive();
  render();
  if (!(fresh && SHEETS[route.id] && ["S8", ...Object.keys(SHEETS)].includes(prev.id))) scrollTo(0, fresh ? 0 : ui.scroll ?? 0); // a sheet opens over the list where it was
  if (route.id === "S29" && !wide(1100)) $("#posts")?.scrollIntoView();
  if (ui.added && ui.addSeen !== ui.added) { ui.addSeen = ui.added; $(".row.new")?.scrollIntoView({ block: "center" }); }
  if (route.q.to) $(`#${CSS.escape(route.q.to)}`)?.scrollIntoView();
  const head = fresh && (SHEETS[route.id] ? wide() && $("#app #sheet-h") : $("#app h1[tabindex]"));
  if (head) { head.focus({ preventScroll: true }); if (SHEETS[route.id]) head.closest(".panel").scrollIntoView({ block: "nearest" }); }
}
// A visit counts, a tap counts, and both land in the stats
function arrive() {
  const L = db.live, bump = (o, k) => (o[k] = (o[k] ?? 0) + 1), post = (slug) => (L.posts[slug] ??= { v: 0, c: 0 });
  if (route.id === "S2") {
    const p = pageOf(route.q.h ?? "noor");
    if (p && p === db.me && db.notice?.kind !== "paused") {
      if (p.handle !== (route.q.h ?? "noor")) { route.q.h = p.handle; history.replaceState({ here }, "", `#S2?${new URLSearchParams(route.q)}`); }
      L.views++; bump(L.src, route.q.via ?? "Direct"); bump(L.dev, wide() ? "Computer" : "Phone");
      if (p.posts.some((x) => x.slug === route.q.p)) post(route.q.p).v++;
    }
  }
  if (route.id === "out" && prev?.id === "S2" && db.me?.links.some((l) => l.id === route.q.l)) { bump(L.clicks, route.q.l); if (db.me.posts.some((x) => x.slug === prev.q.p)) post(prev.q.p).c++; }
  if (EMAILS[route.id]) db.buzz = null;
}
const ADMIN = ["S8", "S9", "S10", "S11", "S12", "S13", "S14", "S15", "S16", "S17", "S18", "S26", "S27", "S28", "S29", "S30", "S31", "S32", "S33", "S34"];
function view() {
  const id = route.id, home = db.signedIn && db.me?.handle;
  if (ui.crash) return "S24";
  if (ADMIN.includes(id) || id === "S7") { if (!db.signedIn) { db.next = location.hash.replace(/\/[\w-]+/, ""); return "S4"; } if (!home) return "S7"; }
  if (id === "S7" && home) return "S8";
  if (["S3", "S4"].includes(id) && db.signedIn) return home ? "S8" : "S7";
  if (id === "S5" && !db.sentTo) return "S4";
  return SCREENS[id] ? id : "S25";
}
const NAMES = { S1: "Porch", S3: "Make your page", S4: "Sign in", S5: "Check your email", S6: "Sign in to Porch", S7: "Pick your name", S8: "Page", S11: "Share", S13: "Stats", S14: "Settings", S31: "Look" };
function render() {
  const id = view(), root = $("#app");
  draw(root, SCREENS[id]());
  if (id === "S1") watchHome();
  document.title = NAMES[id] ?? ($("h1", root)?.textContent || "Porch");
  // The sheet, on a phone
  const sheet = $("#sheet"), dim = $(".dim"), on = !wide() && !!SHEETS[id];
  if (on) { draw($(".panel", sheet), SHEETS[id]()); sheet.offsetWidth; }
  if (on !== sheet.classList.contains("on")) {
    sheet.classList.toggle("on", on); dim.classList.toggle("on", on);
    if (on) { sheet.scrollTop = 0; sheet.style.translate = ""; $("h2", sheet)?.focus({ preventScroll: true }); }
  }
  const seen = id === "S9" && $(`.phone [data-key="${route.q.id ?? "new"}"]`); if (seen) $(".phone").scrollTop = seen.offsetTop - 120; // the preview follows the link being changed
  sheet.inert = !on; root.inert = on;
  if (ui.peek) $$("#app > :not(.full)").forEach((e) => (e.inert = true));
  if (ui.entered === undefined) { ui.entered = true; requestAnimationFrame(() => requestAnimationFrame(() => $(".enter.pre")?.classList.remove("pre"))); }
  // The phone's own notification: a letter arrived
  draw($("#buzz"), db.buzz ? h`<div class="buzz" role="status"><span class="ic">${I.mail}</span><a href="#${db.buzz.id}${db.buzz.x ? `?x=${db.buzz.x}` : ""}"><b>${raw(db.buzz.subject)}</b><small>Mail, now. Tap to open</small></a><button type="button" data-do="hush" aria-label="Dismiss">×</button></div>` : "");
  review?.();
}
function flip(change) {
  const rows = () => $$("[data-flip]"), was = new Map(rows().map((e) => [e.dataset.key, e.getBoundingClientRect().top]));
  change();
  if (still()) return;
  for (const e of rows()) {
    if (!was.has(e.dataset.key)) continue;
    e.style.transition = "none"; e.style.translate = "none";
    const d = was.get(e.dataset.key) - e.getBoundingClientRect().top;
    e.style.translate = `0 ${d}px`; e.offsetWidth; e.style.transition = ""; e.style.translate = "";
  }
}
function toast(text, { label, act: undo, top } = {}) {
  const el = $("#said");
  el.className = `said on ${top ? "top" : ""}`; draw(el, h`<span>${text}</span>${label ? h`<button type="button" data-do="undo">${label}</button>` : ""}`);
  toast.undo = undo; clearTimeout(saidT); saidT = setTimeout(() => el.classList.remove("on"), label ? 6000 : 2000);
  review?.();
}
const copy = async (text) => {
  try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement("textarea"); t.value = text; document.body.append(t); t.select(); document.execCommand("copy"); t.remove(); }
  toast("Copied", { top: route.id === "S2" });
};
// A button works for a moment: 60%, its word after 300 ms, then the result
function run(key, fn) {
  if (ui.busy) return;
  const u = ui, el = key === "submit" ? document.activeElement?.closest("form")?.querySelector("[type=submit]") ?? $("[type=submit]") : $(`[data-do="${CSS.escape(key)}"]`);
  u.busyW = el?.offsetWidth ?? 0; u.busy = key; render();
  setTimeout(() => { if (u.busy && u === ui) { u.busyWord = true; render(); } }, 300);
  setTimeout(() => { u.busy = null; u.busyWord = false; if (u === ui) fn(); }, 600);
}
function saved() { const u = ui; clearTimeout(saved.t); u.saving = "busy"; if (!db.offline) saved.t = setTimeout(() => { u.saving = ""; if (u === ui) render(); }, 500); }
const fail = (name, words) => { ui.err = { [name]: words }; render(); $(`#f-${name}`)?.focus(); return false; };
const closeSheet = (more = {}) => { carry = more; if (trail[here - 1] === "S8") history.back(); else go("S8", true); };
const dangerous = (url) => h`Google lists that address as dangerous, so Porch can’t link to it. Think it’s a mistake? <a href="#S18?refused=${encodeURIComponent(url)}">Tell us.</a>`;
const EMAIL_BAD = "That doesn’t look like an email address.", unsaved = "That didn’t save. Try again.";
const nextOf = () => { const n = db.next; db.next = null; return n?.slice(1) || "S8"; };

const act = {
  back: () => (here > 0 && uis[here - 1] ? history.back() : go("S1")), retry: () => { ui.crash = false; if (route.id === "S24") go("S8"); else { db.offline = false; route = parse(); render(); } }, hush: () => { db.buzz = null; render(); },
  undo: () => { $("#said").classList.remove("on"); toast.undo?.(); }, sharePage: () => { const p = pageOf(route.q.h ?? (db.open ? "noor" : "stanleyzheng")); copy(`https://${at(p.handle)}`); $("#said").firstChild.textContent = "Link copied"; },
  play: () => { ui.playing = true; render(); },
  // Home, signing in and up
  claim: () => { db.claim = val("handle", db.claim).trim().toLowerCase(); go("S3"); },
  claim2: () => { db.claim = val("claim2").trim().toLowerCase(); go("S3"); },
  post: (i) => { ui.post = i; render(); },
  claimThis: (h_) => { db.claim = h_; go(db.signedIn ? "S7" : "S3"); },
  emailLink: () => { const e = val("email").trim(), from = view(); if (!isEmail(e)) return fail("email", EMAIL_BAD); run("submit", () => { db.sentTo = e; db.sentFrom = from; db.linkUsed = false; send("E1", { to: e }); go("S5"); ui.again = 60; }); },
  again: () => { ui.sentAgain = true; ui.again = 60; send("E1", { to: db.sentTo }); render(); },
  newLink: () => run("newLink", () => { db.linkUsed = false; db.sentTo ??= "noor@example.com"; send("E1", { to: db.sentTo }); go("S5"); }),
  enter: () => run("enter", () => { db.linkUsed = true; db.buzz = null; signIn(db.sentTo ?? "noor@example.com"); }),
  github: (how) => {
    if (how === "no") { carry = { err: { top: "Sign-in didn’t finish. Try again." } }; return go("S4"); }
    if (how === "clash") { carry = { err: { top: "That email already has a Porch account. Sign in with an email link instead." } }; return go("S4"); }
    db.ghName = "Maya Ruiz"; db.me = newcomer(how === "hidden" ? "" : "maya@example.com"); db.me.confirmed = how !== "hidden"; db.signedIn = true; go("S7");
  },
  makePage: () => {
    const c = checkHandle(val("handle", db.claim)), name = val("name", db.ghName).trim(), e = val("email").trim();
    if (db.me.confirmed === false && !isEmail(e)) return fail("email", EMAIL_BAD);
    if (c.empty || c.err) return fail("handle", c.err ?? "Use 3 to 30 characters.");
    if (!name) return fail("name", "Your page needs a name.");
    run("submit", () => {
      if (db.me.confirmed === false) { db.pending = { handle: c.handle, name }; db.sentTo = db.newEmail = e; db.sentFrom = "S7"; db.me.handle = ""; send2(e, c.handle); return go("S5"); }
      Object.assign(db.me, { handle: c.handle, name }); db.claim = ""; go("S8");
    });
  },
  signOut: () => { db.signedIn = false; db.next = null; go("S4"); },
  // The editor
  copyPage: () => copy(`https://${at(db.me.handle)}`), copyPost: (s) => copy(`https://${at(db.me.handle)}/${s}`), copyText: (t) => copy(t),
  newLink9: () => go("S9"), editLink: (id) => { const l = db.me.links.find((x) => x.id === id); go(l.held && l.held.words ? "S18" : `S9?id=${id}`); }, video: () => go("S33"),
  peek: () => { ui.peek = true; render(); $(".full .shut").focus(); }, unpeek: () => { ui.peek = false; render(); $(".peek")?.focus(); },
  resave: () => { ui.saving = ""; ui.err = {}; saved(); render(); },
  showLink: (id) => { const l = db.me.links.find((x) => x.id === id); l.on = !l.on; saved(); render(); }, newOn: () => { ui.f.on = !(ui.f.on ?? true); render(); },
  move: (v) => { const [id, d] = v.split(","); flip(() => { shift(id, +d); render(); }); $(`[data-key="${id}"] .moves .pill:not(:disabled)`)?.focus(); },
  saveLink: () => {
    const l = db.me.links.find((x) => x.id === route.q.id), typed = val("url", l?.url), c = checkUrl(typed), from = val("from", isoTime(l?.from)), till = val("to", isoTime(l?.to));
    if (!l && !typed.trim() && !val("lname").trim()) return fail("url", "Paste an address first.");
    if (c.flagged) return fail("url", dangerous(typed));
    if (c.err) return fail("url", c.err);
    if (from && till && till <= from) return fail("to", "It ends before it starts. Pick a later end.");
    if (ui.saving === "fail") return fail("form", unsaved);
    run("submit", () => {
      const now = { url: c.url, name: val("lname", l?.name).trim() || nameFor(c.url), line: val("line", l?.line).trim(), from: from ? new Date(from) : null, to: till ? new Date(till) : null };
      if (l) { if (now.url !== l.url) { now.broken = null; if (l.held?.how === "machine") { now.held = null; db.notice = null; } } Object.assign(l, now); return closeSheet({ saving: "" }); }
      const id = `n${++count}`; db.me.links.push(link(id, now.name, now.line, now.url, [0, 0, 0], { ...now, on: ui.f.on ?? true })); closeSheet({ added: [id] });
    });
  },
  deleteLink: (id) => {
    const me = db.me, i = me.links.findIndex((l) => l.id === id), l = me.links[i], was = me.goneClicks;
    const drop = () => { const k = me.links.indexOf(l); if (k < 0) return; flip(() => { me.links.splice(k, 1); me.goneClicks = (was ?? [0, 0, 0]).map((n, j) => n + (l.clicks?.[j] ?? 0) + (db.live.clicks[id] ?? 0)); ui.leaving = null; render(); }); };
    const undo = () => { clearTimeout(t); flip(() => { if (!me.links.includes(l)) me.links.splice(i, 0, l); me.goneClicks = was; ui.leaving = null; if (route.id === "S8") render(); else go("S8"); }); };
    let t; carry = { leaving: id }; closeSheet({ leaving: id }); t = setTimeout(drop, still() ? 0 : 360); // the sheet closes (.2s), then the row fades (.15s)
    toast(`${l.name} deleted`, { label: "Undo", act: undo });
  },
  fine: (id) => { db.me.links.find((l) => l.id === id).broken.fine = true; saved(); render(); },
  closeSheet: () => { if (route.id === "S10" && !val("pname", db.me.name).trim()) return fail("pname", "Your page needs a name."); closeSheet(); },
  about: () => { db.me.about = !db.me.about; saved(); render(); }, noPhoto: () => { const me = db.me, was = [me.photo, me.alt]; me.photo = ""; me.alt = ""; delete ui.f.alt; render(); toast("Photo removed", { label: "Undo", act: () => { [me.photo, me.alt] = was; render(); } }); },
  videoOn: () => { const v = db.me.video; if (v) v.on = !v.on; else ui.f.von = !(ui.f.von ?? true); if (v) saved(); render(); },
  saveVideo: () => {
    const typed = val("vurl", db.me.video?.url).trim(), c = checkUrl(typed), on = ui.f.von ?? db.me.video?.on ?? true;
    if (platformOf(c.url ?? "") !== "youtube") return fail("vurl", c.err && !typed ? c.err : "Porch can show YouTube videos. For anything else, add a link.");
    if (/youtube\.com\/@/.test(c.url)) return fail("vurl", "We need your channel’s long address. In YouTube, open Settings, then Advanced settings, and copy your Channel ID.");
    run("submit", () => { db.me.video = { url: c.url, title: val("vtitle", db.me.video?.title ?? "Watch").trim() || "Watch", on }; closeSheet(); });
  },
  noVideo: () => { db.me.video = null; closeSheet(); },
  // Bringing links over
  importStart: () => { const m = val("tree").trim().match(/^(?:https?:\/\/)?(?:www\.)?linktr\.ee\/([\w.-]+)/i); db.tree = m?.[1]; carry = { notTree: !m }; go("S32?step=2"); },
  copyTree: () => { db.clip = TREE.map(([n, u]) => `${n}\t${u}`).join("\n"); copy(db.clip); },
  importRead: () => { const r = readPaste(val("paste")); if (!r.rows.length) return fail("paste", "We didn’t find any links in that. Try copying the whole page, or paste one address per line."); db.imp = r; go("S32?step=3"); },
  tick: (i) => { const r = (ui.imp ?? db.imp).rows[i]; r.on = !r.on; render(); },
  importAdd: () => run("submit", () => { const rows = (ui.imp ?? db.imp).rows.filter((r) => r.on), ids = rows.map((r) => { const id = `n${++count}`; db.me.links.push(link(id, r.name, r.line, r.url, [0, 0, 0])); return id; }); carry = { added: ids }; go("S8"); toast(`Added ${say(rows.length, "link")}. They’re at the bottom of your page.`); }),
  look: (k) => { const was = db.me.theme; db.me.theme = k; ui.err = {}; if (ui.breaks) { render(); return setTimeout(() => { db.me.theme = was; ui.breaks = false; fail("form", unsaved); }, 500); } saved(); render(); },
  // Share and stats
  png: () => { const i = new Image(), c = document.createElement("canvas"); c.width = c.height = 1024; i.onload = () => { const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.drawImage(i, 0, 0, 1024, 1024); c.toBlob((b) => save(`porch-${db.me.handle}-qr.png`, b)); }; i.src = `data:image/svg+xml,${encodeURIComponent(qrSvg(`https://${at(db.me.handle)}/qr`, "").replace("<svg ", '<svg width="1024" height="1024" '))}`; },
  svg: () => save(`porch-${db.me.handle}-qr.svg`, qrSvg(`https://${at(db.me.handle)}/qr`, at(db.me.handle)), "image/svg+xml"),
  makePost: () => {
    const name = val("post").trim(); if (!name) return fail("post", "Give it a name, like the video’s title.");
    const base = name.toLowerCase().normalize("NFD").replace(/[^a-z\d]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "post"; let slug = base;
    for (let n = 2; db.me.posts.some((p) => p.slug === slug) || RESERVED.includes(slug); n++) slug = `${base}-${n}`;
    db.me.posts.unshift({ slug, name, views: [0, 0, 0], clicks: [0, 0, 0] }); ui.f.post = ""; ui.added = [slug]; flip(render); copy(`https://${at(db.me.handle)}/${slug}`);
  },
  deletePost: (slug) => leaveRow(db.me.posts, db.me.posts.findIndex((p) => p.slug === slug), slug, "Deleted. The link still opens your page."),
  range: (d) => { ui.range = +d; ui.bar = undefined; render(); },
  // Settings
  download: () => run("download", () => { if (ui.dlFails) return fail("download", "The download didn’t finish. Try again."); download(); ui.downloaded = true; render(); }),
  rename: () => {
    const c = checkHandle(val("handle2"), db.me.old); if (!c.handle) return fail("handle2", c.err ?? "Use 3 to 30 characters.");
    run("submit", () => { if (ui.lost) return fail("handle2", `Someone just took ${c.handle}. Try another.`); const me = db.me; me.old = [...me.old.filter((o) => o !== c.handle), me.handle]; me.handle = c.handle; me.changed = NOW; ui.done = true; render(); });
  },
  newEmail: () => { const e = val("email2").trim(); if (!isEmail(e)) return fail("email2", EMAIL_BAD); if (e === db.me.email) return fail("email2", "That’s already your email."); run("submit", () => { db.newEmail = e; send2(e); render(); }); },
  emailAgain: () => { ui.sentAgain = true; send2(db.newEmail); render(); }, emailNever: () => { db.newEmail = null; ui.sentAgain = false; render(); },
  deletePage: () => run("submit", () => {
    const me = db.me; if (ui.breaks) { ui.failed = true; return render(); }
    const v = { handle: me.handle, paid: isPaid(me) }; send("E17", v); db.retired.push(me.handle, ...me.old); Object.assign(db, { me: null, other: null, signedIn: false, notice: null }); carry = { deleted: true }; go("S1");
  }),
  fixed: () => { db.fix = true; db.desk.push({ list: "Fixes to check", handle: db.me.handle, what: "Says it’s fixed", when: NOW }); render(); },
  appeal: () => { const t = val("appeal").trim(); if (!t) return fail("appeal", "Tell us why first."); run("submit", () => { db.appeal = { sent: NOW, text: t, address: route.q.refused }; db.desk.push({ list: "Appeals", handle: db.me.handle, what: t.slice(0, 80), when: NOW }); render(); }); },
  // Money
  pay: () => run("pay", () => { if (ui.breaks) return fail("form", "We couldn’t reach our payment company. You haven’t been charged. Try again in a minute."); go("stripe"); }),
  stripe: (how) => {
    if (how === "back") { carry = { note: isPaid(db.me) ? "" : "You weren’t charged." }; return go("S26"); }
    run(`stripe:${how}`, () => {
      if (how === "card") { if (db.me.plan.state === "failed") { db.me.plan = paid(NOW); send("E9"); } return go("S26"); }
      go("S27"); const u = ui;
      setTimeout(() => { if (db.me.plan.state !== "free") return; db.me.plan = paid(NOW); if (db.me.domain.state === "sends") db.me.domain.state = "working"; send("E9"); if (u === ui) { carry = { started: true }; go("S26", true); } }, 900);
    });
  },
  cancelPlan: () => run("cancelPlan", () => { if (ui.breaks) return fail("form", "We couldn’t reach our payment company. Your plan isn’t cancelled yet. Try again in a minute."); db.me.plan.state = "cancelled"; send("E10"); render(); }),
  keepPlan: () => run("keepPlan", () => { db.me.plan.state = "paid"; render(); }),
  withdraw: () => run("withdraw", () => { if (ui.breaks) return fail("form", "The refund didn’t go through. Nothing has changed; we’ve been told and will email you."); db.me.plan = { state: "free" }; endDomain(); send("E13"); ui.done = true; render(); }),
  connect: () => {
    const d = val("domain").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
    if (!/^([a-z\d]([a-z\d-]*[a-z\d])?\.)+[a-z]{2,}$/.test(d)) return fail("domain", "That isn’t a domain. It should look like example.com.");
    if (/(^|\.)(porch\.link|vercel\.app|github\.io)$/.test(d) || /^(co|com|org)\.[a-z]{2}$/.test(d)) return fail("domain", "You can only connect a domain you own.");
    run("submit", () => { db.me.domain = { state: d.startsWith("taken.") ? "used" : "waiting", name: d, found: [] }; render(); });
  },
  checkDomain: () => run("checkDomain", () => { const d = db.me.domain; if (d.state === "waiting" && !d.found.length) { d.found = ["txt"]; return render(); } d.found = ["a", "txt"]; d.state = "securing"; render(); setTimeout(() => { if (d.state !== "securing") return; d.state = "working"; send("E15"); render(); }, 900); }),
  disconnect: () => { db.me.domain.state = "leaving"; render(); }, disconnected: () => run("disconnected", () => { send("E15", {}, "gone"); db.me.domain = { state: "none" }; render(); }),
  // Email sign-ups
  collect: () => { const s = db.me.signups; s.on = !s.on; s.text ||= `News from ${db.me.name}`; saved(); render(); },
  join: () => { const e = val("join").trim(); if (!isEmail(e)) return fail("join", EMAIL_BAD); run("submit", () => { db.joining = e; send("E16", { to: e }); ui.joined = true; render(); }); },
  confirmJoin: () => { const p = db.me ?? db.other; if (!p.signups.people.some((x) => x.email === (db.joining ?? "june@example.org"))) p.signups.people.unshift({ email: db.joining ?? "june@example.org", date: NOW }); ui.done = true; render(); },
  leave: () => { const p = db.me ?? db.other; p.signups.people = p.signups.people.filter((x) => x.email !== (db.joining ?? "june@example.org")); ui.done = true; render(); },
  removePerson: (e) => { const l = db.me.signups.people; leaveRow(l, l.findIndex((x) => x.email === e), e, `${e} removed`); },
  csv: () => { ui.csv = true; render(); save("signups.csv", csv([["email", "signed up", "confirmed", "words agreed", "leave link"], ...db.me.signups.people.map((x) => [x.email, iso(x.date), iso(x.date), db.me.signups.text, `https://${DOMAIN}/signups/leave?t=…`])]), "text/csv"); },
  // Reports and the desk
  report: () => {
    const h_ = val("page", route.q.page).trim().toLowerCase(), why = val("why"), more = val("more").trim(), reply = val("reply").trim();
    if (!pageOf(h_)) return fail("page", "We can’t find that page. Check the name.");
    if (!why) return fail("why", "Pick what’s wrong.");
    if (why !== "scam" && !more) return fail("more", "Tell us a little more.");
    if (reply && !isEmail(reply)) return fail("reply", EMAIL_BAD);
    run("submit", () => { const words = WRONG.find(([k]) => k === why)[1]; (db.reports ??= []).unshift({ why, more }); db.desk.push({ list: "Reports", handle: h_, what: words, when: NOW }); db.reply = reply; if (reply) send("E18", { page: h_, to: reply }); ui.done = true; render(); });
  },
  desk: (k) => { ui.act = ui.act === k ? null : k; ui.failed = false; render(); },
  deskSend: () => run("submit", () => {
    if (ui.breaks) { ui.failed = true; return render(); }
    const p = pageOf(route.q.h ?? "noor"), k = ui.act, note = val("note").trim(), n = noticeFrom(p, k), clear = (list) => (db.desk = db.desk.filter((x) => !(x.handle === p.handle && list.includes(x.list))));
    db.me ??= p; // whoever is looked at is the one the letters go to
    if (["hold", "warn", "pause"].includes(k)) { if (n.link) p.links.find((l) => l.id === n.link).held = { date: NOW, reason: n.reason, how: "us" }; db.notice = n; db.fix = false; db.appeal = k === "pause" ? null : db.appeal; clear(["Reports"]); send({ hold: "E4", warn: "E5", pause: "E6" }[k]); }
    if (k === "lift") { const was = db.notice; if (was.link) p.links.find((l) => l.id === was.link).held = null; if (was.kind === "paused") send("E6", {}, "back"); db.notice = null; db.fix = false; clear(["Reports", "Fixes to check", "Appeals"]); }
    if (k === "answer") { Object.assign(db.appeal, { answer: note || "You were right, and we were wrong. Your page is back.", answered: NOW, next: "Your page is up again, as it was." }); clear(["Appeals"]); send("E7"); if (db.notice?.link) p.links.find((l) => l.id === db.notice.link).held = null; db.notice = null; }
    if (k === "give") p.plan = { state: "given", until: plus(365) };
    if (k === "name") { const to_ = val("held", "youtube").trim().toLowerCase(); p.old.push(p.handle); p.handle = to_; route.q.h = to_; }
    db.history.unshift({ what: DESK.find(([x]) => x === k)[1], note: `${REASONS.find(([x]) => x === val("reason", "scam"))[1]}${note ? `: ${note}` : ""}`, at: NOW }); ui.act = null; ui.f = {}; render();
  }),
};
function noticeFrom(p, k) {
  const [rule, words] = REASONS.find(([x]) => x === val("reason", "scam")), part = val("part", p.links[0]?.id), l = p.links.find((x) => x.id === part), base = { rule, ruleName: words, reason: `it breaks our rule on ${words}`, how: "visitor", date: NOW, note: val("note").trim() };
  if (k === "hold") return { ...base, kind: "held", part: l ? "link" : part, link: l?.id, what: l?.name ?? { photo: "Your photo", words: "Your name and bio", video: "Your video", form: "Your email form" }[part] };
  if (k === "warn") return { ...base, kind: "warn", what: "Your page", by: plus(7) };
  return { ...base, kind: "paused", what: "Your page", warned: db.notice?.date ?? plus(-7) };
}
function deskMail(p, k) {
  const id = { hold: "E4", warn: "E5", pause: "E6", lift: "E6", answer: "E7" }[k]; if (!id || (k === "lift" && db.notice?.kind !== "paused")) return null;
  if (k === "answer") return { subject: "Our answer to your appeal", body: [val("note").trim() || "You were right, and we were wrong. Your page is back.", "Your page is up again, as it was."] };
  const [subject, body] = EMAILS[id].make({}, k === "lift" ? "back" : "", noticeFrom(p, k)); return { subject, body };
}
function leaveRow(list, i, key, words) {
  const item = list[i]; ui.leaving = key; render();
  const t = setTimeout(() => { const k = list.indexOf(item); if (k >= 0) flip(() => { list.splice(k, 1); ui.leaving = null; render(); }); }, still() ? 0 : 150);
  toast(words, { label: "Undo", act: () => { clearTimeout(t); flip(() => { if (!list.includes(item)) list.splice(i, 0, item); ui.leaving = null; render(); }); } });
}
const send2 = (e, handle) => { const me_ = db.me, was = me_.handle; if (handle) me_.handle = handle; send("E2", { to: e }, e === "stanley@example.com" ? "taken" : ""); me_.handle = was; };
function confirmEmail() {
  const me_ = db.me; db.buzz = null;
  if (db.pending) { Object.assign(me_, db.pending, { email: db.newEmail, confirmed: true }); db.pending = db.newEmail = null; db.claim = ""; return go("S8", true); }
  if (!db.newEmail) return go("S16", true);
  const old = me_.email; me_.email = db.newEmail; db.newEmail = null; db.bounced = false; send("E3", { to: old }); carry = { done: true }; go("S16", true);
}
function signIn(email) {
  if (db.me?.email !== email) db.me = db.other?.email === email ? db.other : Object.assign(newcomer(email));
  db.signedIn = true; go(db.me.handle ? nextOf() : "S7");
}
function endDomain() { if (["working", "problem", "waiting", "securing"].includes(db.me.domain.state)) db.me.domain.state = db.me.domain.state === "working" || db.me.domain.state === "problem" ? "sends" : "none"; }
function endPlan() { db.me.plan = { state: "free", endedOn: NOW }; endDomain(); send("E12"); }
function shift(id, d) { const l = db.me.links, i = l.findIndex((x) => x.id === id), j = Math.max(0, Math.min(l.length - 1, i + d)); l.splice(j, 0, l.splice(i, 1)[0]); saved(); }
function readPaste(text) {
  const rows = [], out = { rows, refused: 0, flagged: 0 }; let name = "";
  for (const line of text.split(/\n/)) {
    const m = line.match(/(?:https?:\/\/|mailto:|tel:|javascript:|data:)\S+|\b[\w-]+(?:\.[\w-]+)+\/?\S*/i);
    if (!m) { name = line.trim() || name; continue; }
    const c = checkUrl(m[0]), n = (line.replace(m[0], "").trim() || name).slice(0, 60); name = "";
    if (/linktr\.ee/.test(m[0])) continue;
    if (c.flagged) { out.flagged++; continue; } if (c.err) { out.refused++; continue; }
    if (rows.some((r) => r.url === c.url)) continue;
    const have = db.me.links.some((l) => l.url.replace(/\/$/, "") === c.url.replace(/\/$/, ""));
    rows.push({ url: c.url, name: n || nameFor(c.url), line: handleIn(c.url), have, on: !have });
  }
  return out;
}
function download() {
  const me_ = db.me, page = put(pageBody(me_, { preview: true })).replace(/href="#out\?u=([^"&]+)[^"]*"/g, (_, u) => `href="${esc(decodeURIComponent(u))}"`).replace(/<nav class="foot[\s\S]*?<\/nav>/, "");
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(me_.name)}</title><style>${$("#css").textContent}</style><body>${page}</body></html>`;
  save(`porch-${me_.handle}-${iso(NOW)}.zip`, zip([["index.html", html], ["links.csv", csv([["name", "small line", "address", "shown", "clicks"], ...me_.links.map((l) => [l.name, l.line, l.url, l.on ? "yes" : "no", l.clicks?.[2] ?? 0])])], ["visits.csv", csv([["day", "views"], ...stats(30).days.map((d) => [iso(d.d), d.n])])], ["posts.csv", csv([["name", "address", "views", "clicks"], ...me_.posts.map((p) => [p.name, at(`${me_.handle}/${p.slug}`), p.views[2], p.clicks[2]])])], ["signups.csv", csv([["email", "date"], ...me_.signups.people.map((x) => [x.email, iso(x.date)])])], ["profile.json", JSON.stringify({ handle: me_.handle, name: me_.name, bio: me_.bio, timeZone: me_.tz, theme: me_.theme }, null, 2)], ["README.txt", "This is your whole page. Open index.html in a browser, or put it on any web host.\r\nThe .csv files open in any spreadsheet.\r\n"]]));
}

// Fields that change the page as you type (EDIT-5); an address waits until it's a good one
const typing = {
  url: (v) => { const l = editing(), c = checkUrl(v); if (l) { if (c.url) { if (c.url !== l.url) saved(); if (!l.held) { if (c.url !== l.url) l.broken = null; l.url = c.url; } } } else if (c.url) { if (!ui.named) ui.f.lname = nameFor(c.url); if (!ui.lined) ui.f.line = handleIn(c.url); } },
  lname: (v) => { ui.named = true; const l = editing(); if (l && v.trim()) { l.name = v; saved(); } }, line: (v) => { ui.lined = true; const l = editing(); if (l) { l.line = v; saved(); } },
  alt: (v) => { db.me.alt = v; saved(); }, pname: (v) => { if (v.trim()) db.me.name = v; else ui.err.pname = "Your page needs a name."; saved(); }, bio: (v) => { db.me.bio = v; saved(); }, tz: (v) => { db.me.tz = v; saved(); },
  signText: (v) => { db.me.signups.text = v; saved(); }, handle: (v) => { db.claim = v.trim().toLowerCase(); },
};
const editing = () => db.me?.links.find((l) => l.id === route.q.id);
function typed(e) {
  const t = e.target, name = t.dataset.in; if (!name) return;
  ui.f[name] = t.type === "checkbox" ? t.checked : t.value; delete ui.err[name];
  typing[name]?.(t.value); render();
}
async function photo(file) {
  const bad = (w) => { ui.uploading = false; ui.err = { photo: w }; render(); };
  if (!file) return;
  if (!/^image\/(jpeg|png|webp|heic)$/.test(file.type)) return bad("Use a JPEG, PNG, WebP or HEIC photo.");
  if (file.size > 10e6) return bad("That photo is over 10 MB. Pick a smaller one.");
  ui.err = {}; ui.uploading = true; render();
  try {
    const b = await createImageBitmap(file), c = document.createElement("canvas"), s = Math.min(b.width, b.height); c.width = c.height = 640;
    c.getContext("2d").drawImage(b, (b.width - s) / 2, (b.height - s) / 2, s, s, 0, 0, 640, 640); // redrawn, so its location and camera data are gone
    db.me.photo = c.toDataURL("image/jpeg", .82); db.me.alt = ""; ui.f.alt = ""; ui.uploading = false; saved(); render();
  } catch { bad("We couldn’t open that photo. Try another."); }
}

/* One listener each, for the whole page */
document.addEventListener("click", (e) => {
  const l = e.target.closest('a[href^="#"]');
  if (l) { e.preventDefault(); if (l.getAttribute("aria-disabled")) return; go(l.getAttribute("href")); return; }
  const g = e.target.closest("[data-grab]");
  if (g) { if (performance.now() - dropped > 60) { ui.moving = ui.moving === g.dataset.grab ? null : g.dataset.grab; render(); } return; }
  const b = e.target.closest("[data-do]"); if (b?.matches(".grip") && performance.now() - dropped < 60) return;
  if (!b || b.matches("form, input")) return;
  const [name, ...rest] = b.dataset.do.split(":"); act[name]?.(rest.join(":"), b);
});
document.addEventListener("change", (e) => { const t = e.target; if (t.dataset.file) { photo(t.files[0]); t.value = ""; } else if (t.matches("input[data-do]")) { const [n, ...r] = t.dataset.do.split(":"); act[n](r.join(":")); } });
document.addEventListener("submit", (e) => { e.preventDefault(); act[e.target.dataset.do]?.(); });
document.addEventListener("input", typed);
document.addEventListener("paste", (e) => {
  if (!e.target.matches("[data-paste]")) return;
  const html = e.clipboardData?.getData("text/html"); if (!html || !/href/i.test(html)) return;
  e.preventDefault(); // read, never shown: a page's links become lines
  const doc = new DOMParser().parseFromString(html, "text/html"), lines = $$("a[href]", doc).map((x) => `${x.textContent.replace(/\s+/g, " ").trim()}\t${x.getAttribute("href")}`);
  ui.f.paste = [ui.f.paste, ...lines].filter(Boolean).join("\n"); render();
});
document.addEventListener("keydown", (e) => {
  const g = e.target.closest?.("[data-grab]"), bar = e.target.closest?.("[data-bar]");
  if (g && /^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); const id = g.dataset.grab; flip(() => { shift(id, e.key === "ArrowUp" ? -1 : 1); render(); }); $(`[data-grab="${id}"]`).focus(); const i = db.me.links.findIndex((l) => l.id === id); $("#tell").textContent = `${db.me.links[i].name}, ${i + 1} of ${db.me.links.length}`; }
  if (bar && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); ui.bar = Math.max(0, Math.min($$("[data-bar]").length - 1, +bar.dataset.bar + (e.key === "ArrowLeft" ? -1 : 1))); render(); $(`[data-bar="${ui.bar}"]`).focus(); }
  if (e.key === "Escape") { if (ui.peek) act.unpeek(); else if (SHEETS[route.id]) closeSheet(); }
});
for (const on of ["pointerover", "focusin"]) document.addEventListener(on, (e) => { const b = e.target.closest?.("[data-bar]"); if (b && ui.bar !== +b.dataset.bar) { ui.bar = +b.dataset.bar; render(); } });

/* M5, M6: a row by its handle; M9: the sheet by its grip */
document.addEventListener("pointerdown", (e) => {
  const g = e.target.closest("[data-grab]"), grip = e.target.closest(".grip");
  if (grip) { drag = { sheet: $("#sheet"), y: e.clientY, h: $("#sheet").offsetHeight }; grip.setPointerCapture(e.pointerId); return; }
  if (!g || g.disabled || e.button) return;
  const rows = $$(".list > .row"), row = g.closest(".row"); g.setPointerCapture(e.pointerId);
  drag = { g, row, rows, i: rows.indexOf(row), y: e.clientY, scroll: scrollY, tops: rows.map((r) => r.offsetTop), step: row.offsetHeight + 10 };
});
document.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const d = e.clientY - drag.y;
  if (drag.sheet) { drag.d = Math.max(0, d); drag.sheet.classList.add("drag"); drag.sheet.style.translate = `0 ${drag.d}px`; return; }
  if (!drag.on) { if (Math.abs(d) < 5) return; drag.on = true; drag.row.classList.add("up"); drag.row.parentElement.classList.add("sorting"); }
  if (e.clientY < 90) scrollBy(0, -10); else if (e.clientY > innerHeight - 110) scrollBy(0, 10);
  const move = d + scrollY - drag.scroll, mid = drag.tops[drag.i] + move + drag.row.offsetHeight / 2;
  drag.row.style.translate = `0 ${move}px`;
  drag.to = drag.rows.filter((r, i) => i !== drag.i && drag.tops[i] + r.offsetHeight / 2 < mid).length;
  drag.rows.forEach((r, i) => { if (i !== drag.i) r.style.translate = `0 ${i > drag.i && i <= drag.to ? -drag.step : i < drag.i && i >= drag.to ? drag.step : 0}px`; });
});
for (const end of ["pointerup", "pointercancel"]) document.addEventListener(end, () => {
  const d = drag; drag = null; if (!d) return;
  if (d.sheet) { if (d.d > 5) dropped = performance.now(); d.sheet.classList.remove("drag"); if (d.d > d.h / 3) { closeSheet(); d.sheet.style.translate = ""; } else { d.sheet.offsetWidth; d.sheet.style.translate = ""; } return; }
  if (!d.on) return;
  dropped = performance.now(); // letting go is also a click on the handle
  const id = d.row.dataset.key;
  flip(() => { d.rows.forEach((r) => (r.style.translate = "")); d.row.classList.remove("up"); d.row.parentElement.classList.remove("sorting"); shift(id, (d.to ?? d.i) - d.i); render(); });
});

history.scrollRestoration = "manual";
addEventListener("popstate", (e) => {
  if (uis[here]) Object.assign(uis[here], { busy: null, scroll: scrollY });
  const known = e.state && uis[e.state.here];
  if (known) here = e.state.here; else { here++; uis[here] = blank(); try { history.replaceState({ here }, "", location.hash || "#S1"); } catch {} }
  open(!known);
});
addEventListener("resize", () => render());
addEventListener("online", () => { db.offline = false; saved(); render(); }); addEventListener("offline", () => { db.offline = true; render(); });
addEventListener("beforeunload", (e) => { if (ui.saving === "fail") e.preventDefault(); });
setInterval(() => { if (route.id === "S5" && (ui.again ?? 60) > 0 && !ui.held) { ui.again = (ui.again ?? 60) - 1; render(); } }, 1000);
