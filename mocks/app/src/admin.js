// The admin: the frame, then S8 to S11, S13 to S18, S26 to S34, and the operator's S20 and S21.
const isPaid = (p) => ["paid", "cancelled", "failed", "disputed", "given"].includes(p?.plan?.state);
const paused = () => db.notice?.kind === "paused";
const NAV = [["S8", "Page"], ["S31", "Look"], ["S13", "Stats"], ["S11", "Share"], ["S14", "Settings"]];
const UNDER = { S9: "S8", S10: "S8", S33: "S8", S32: "S8", S29: "S11", S11: "S11", S13: "S13", S31: "S31", S8: "S8" };
const bar5 = () => h`<nav class="bar5" aria-label="Your page"><a class="word" href="#S1">Porch</a><ul>${NAV.map(([s, t]) => h`<li><a href="#${s}" ${raw((UNDER[view()] ?? "S14") === s ? 'aria-current="page"' : "")}>${t}</a></li>`)}</ul></nav>`;
// One banner at a time, the most serious first (§1)
function banner() {
  const n = db.notice, me = db.me, broken = me.links.filter((l) => l.broken && !l.broken.fine);
  const b = (body, grave) => h`<div class="banner ${grave ? "grave" : ""}" role="status">${body}</div>`;
  if (n?.kind === "paused") return route.id === "S18" ? "" : b(h`Your page is paused. <a href="#S18">See why and appeal.</a>`, true);
  if (n?.kind === "warn" && route.id !== "S18") return b(h`<a href="#S18">Fix this by ${dLong(n.by)}</a>`, true);
  if (n?.kind === "held" && route.id !== "S18") return b(h`<a href="#S18">We turned off one part of your page</a>`);
  if (me.plan.state === "failed" && route.id !== "S26") return b(h`<a href="#S26">We couldn’t take your $29</a>`);
  if (db.bounced && route.id !== "S16") return b(h`We can’t reach you at ${me.email}. <a href="#S16">Update it so you don’t miss a warning.</a>`);
  if (me.domain.state === "problem" && route.id !== "S30") return b(h`<a href="#S30">${me.domain.name} stopped pointing to Porch on ${dLong(me.domain.since)}.</a>`);
  if (broken.length && !["S8", "S9"].includes(route.id)) return b(h`<a href="#S8">${broken.length} ${broken.length === 1 ? "link on your page looks" : "links on your page look"} broken</a>`);
  if (db.offline) return b("You’re offline. Changes will save when you’re back.");
  return "";
}
const adm = (cls, body, after = "") => h`${bar5()}<main class="adm ${cls}">${body}</main>${after}`;
const under = (title, body, saves) => adm("", h`${banner()}<p class="back">${to("S14", "Settings")}</p>${saves ? h`<header><h1 tabindex="-1">${title}</h1>${saving()}</header>` : h`<h1 tabindex="-1">${title}</h1>`}<div class="read stack">${body}</div>`);
const saving = () => { const s = db.offline && ui.saving ? "off" : ui.saving; return s === "fail" ? btn("Not saved. Try again", "resave", { cls: "txt" }) : h`<span class="saving" role="status">${{ off: "Not saved", busy: "Saving" }[s] ?? "Saved"}</span>`; };
const preview = () => h`<div class="phone" role="region" aria-label="Preview" tabindex="0"><div inert>${pageBody(db.me, { preview: true, links: previewLinks() })}</div></div>`;
const sideView = () => h`<div class="side">${preview()}</div>`;
// The preview follows a link that isn't made yet, letter by letter
function previewLinks() {
  if (route.id !== "S9" || route.q.id) return db.me.links;
  const c = checkUrl(val("url"));
  return c.url ? [...db.me.links, { id: "new", url: c.url, name: val("lname") || nameFor(c.url), line: val("line"), on: ui.f.on ?? true }] : db.me.links;
}
const nameFor = (url) => P[platformOf(url)]?.[0] ?? (/^mailto:/.test(url) ? "Email me" : /^tel:/.test(url) ? "Call me" : hostOf(url).replace(/^www\./, ""));

/* S8 */
function status(l) {
  if (l.held) return h`<span class="st bad">Held. See why</span>`;
  if (l.broken && !l.broken.fine) return h`<span class="st bad">Looks broken: ${l.broken.reason}</span>`;
  if (!l.on) return h`<span class="st">Hidden</span>`;
  if (l.to && l.to <= NOW) return h`<span class="st">Ended ${dShort(l.to)}</span>`;
  if (l.from && l.from > NOW) return h`<span class="st">Shows ${dWhen(l.from)}</span>`;
  return "";
}
const linkRow = (l, i, all) => h`<li class="row ${live(l) ? "" : "off"} ${ui.added?.includes(l.id) ? "new" : ""} ${ui.leaving === l.id ? "gone" : ""}" data-key="${l.id}" data-flip>
  <button class="grab" type="button" aria-label="Move ${l.name}, ${i + 1} of ${all.length}" aria-expanded="${ui.moving === l.id ? "true" : "false"}" data-grab="${l.id}" ${raw(paused() ? "disabled" : "")}>${I.grab}</button>
  ${mark(l.url)}<button class="open" type="button" data-do="editLink:${l.id}"><b>${l.name}</b><span class="ad">${shown(l.url)}</span>${status(l)}</button>
  ${toggle(`Show ${l.name}`, l.on, `showLink:${l.id}`, { inline: true, off: !!l.held || paused() })}
  ${ui.moving === l.id ? h`<div class="moves">${btn("Move up", `move:${l.id},-1`, { cls: "pill", off: i === 0 })}${btn("Move down", `move:${l.id},1`, { cls: "pill", off: i === all.length - 1 })}</div>` : ""}
</li>`;
SCREENS.S8 = SCREENS.S9 = SCREENS.S10 = SCREENS.S33 = () => {
  const me = db.me, full = me.links.length >= 100, inCol = wide() && SHEETS[route.id], stop = paused();
  const panel = inCol ? h`<div class="panel on-raised" role="region" aria-labelledby="sheet-h">${SHEETS[route.id]()}</div>` : "";
  const col = h`${banner()}<header><h1 tabindex="-1">Page</h1>${saving()}</header>
    <div class="where"><p class="adr"><span>${DOMAIN}/</span><b>${me.handle}</b></p>${btn("Copy", "copyPage", { cls: "txt" })}<a class="txt" href="#S2?h=${me.handle}">Open</a></div>
    ${inCol && route.id === "S10" ? panel : h`<div class="prof">${pin(me)}<div class="wrap"><b>${me.name}</b><p>${me.bio}</p></div><a class="txt" href="#S10" aria-label="Edit your photo, name and bio" ${raw(stop ? 'aria-disabled="true"' : "")}>Edit</a></div>`}
    <div class="add">${btn("Add a link", "newLink9", { cls: "btn wide", off: full || stop })}
      ${full ? h`<p>That’s 100 links, the most a page can have. Delete one to add another.</p>` : ""}
      ${ui.r2 ? "" : me.video ? "" : btn("Add a video", "video", { cls: "txt", off: stop, attrs: 'style="justify-self:center"' })}</div>
    ${me.video && !ui.r2 ? h`<div class="row video-row ${me.video.on ? "" : "off"}">${mark(me.video.url)}<button class="open" type="button" data-do="video"><b>${me.video.title}</b><span class="ad">${shown(me.video.url)}</span>${db.notice?.part === "video" ? h`<span class="st bad">Held. See why</span>` : me.video.on ? "" : h`<span class="st">Hidden</span>`}</button>${toggle(`Show ${me.video.title}`, me.video.on, "videoOn", { inline: true, off: stop })}</div>` : ""}
    ${inCol && (route.id === "S33" || (route.id === "S9" && !route.q.id)) ? panel : ""}
    ${me.links.length ? h`${me.links.some(live) ? "" : me.links.every((l) => !l.on) ? h`<p style="margin-top:18px">All your links are hidden, so visitors see only your photo and bio.</p>` : ""}
      <ul class="list" aria-label="Your links">${me.links.map((l, i, all) => h`${linkRow(l, i, all)}${inCol && route.id === "S9" && route.q.id === l.id ? h`<li data-key="panel">${panel}</li>` : ""}`)}</ul>`
      : h`<div class="emptylist"><b>Add your first link.</b><p>Paste any address: a channel, a shop, a song.</p>${ui.r2 ? "" : to("S32", "Coming from Linktree? Bring your links")}</div>`}`;
  return adm("two", h`<div>${col}</div>${wide(1100) ? sideView() : ""}`, h`${btn("Preview", "peek", { cls: "pill peek" })}${ui.peek ? h`<div class="full" role="dialog" aria-modal="true" aria-label="Preview">${btn("Close", "unpeek", { cls: "pill shut" })}<div class="site" inert>${pageBody(me, { preview: true })}</div></div>` : ""}`);
};

/* S9 */
SHEETS.S9 = () => {
  const l = db.me.links.find((x) => x.id === route.q.id), me = db.me, stop = paused() || (l?.held && l.held.words);
  const from = val("from", isoTime(l?.from)), till = val("to", isoTime(l?.to));
  return h`<h2 id="sheet-h" tabindex="-1">${l ? l.name : "New link"}</h2>
  ${l?.held ? h`<div class="banner">We turned this link off on ${dLong(l.held.date)}: ${l.held.reason}. Change the address or <a href="#S18">appeal</a>.</div>` : ""}
  ${l?.broken && !l.broken.fine ? h`<div class="banner">This link looked broken on ${dWeek(l.broken.date)}: ${l.broken.reason}. Check it, or say it’s fine.<br>${btn("It’s fine", `fine:${l.id}`, { cls: "" })}</div>` : ""}
  <form class="stack" data-do="saveLink" novalidate>
    ${field("url", "Address", { value: l?.url ?? "", off: stop, attrs: 'inputmode="url" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="off" placeholder="example.com/page"' })}
    ${field("lname", "Name", { value: l?.name ?? "", off: stop, attrs: 'maxlength="60"' })}
    ${field("line", "Small line under it", { value: l?.line ?? "", off: stop, attrs: 'maxlength="60"' })}
    ${toggle("Show on my page", l ? l.on : ui.f.on ?? true, l ? `showLink:${l.id}` : "newOn", { off: stop || l?.held })}
    ${ui.r2 ? "" : h`<div class="dates">${field("from", "Show from", { type: "datetime-local", value: from, off: stop })}${field("to", "Hide after", { type: "datetime-local", value: till, off: stop })}</div><p class="help">Times are in ${city(me.tz)} time.</p>`}
    ${err("form")}<div class="end">${btn("Done", "", { type: "submit", busy: "Saving" })}${l ? btn("Delete link", `deleteLink:${l.id}`, { cls: "txt", off: stop }) : ""}</div>
  </form>`;
};
const ZONES = ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Europe/London", "Europe/Paris", "Asia/Kolkata", "Asia/Tokyo", "Australia/Sydney"];
const city = (tz) => tz.split("/")[1].replaceAll("_", " ");
/* S10 */
SHEETS.S10 = () => {
  const me = db.me, bio = val("bio", me.bio), stop = paused();
  return h`<h2 id="sheet-h" tabindex="-1">Your photo, name and bio</h2><form class="stack" data-do="closeSheet" novalidate>
    <div class="photo"><div class="${ui.uploading ? "busy" : ""}">${pin(me)}</div><div class="acts">
      <label class="pill" style="position:relative">${me.photo ? "Change photo" : "Add a photo"}<input type="file" accept="image/jpeg,image/png,image/webp,image/heic" data-file="photo" ${raw(stop ? "disabled" : "")} style="position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer;font-size:0" aria-label="${me.photo ? "Change photo" : "Add a photo"}"></label>
      ${me.photo ? btn("Remove", "noPhoto", { cls: "txt", off: stop }) : ""}</div></div>${err("photo")}
    ${me.photo ? field("alt", "Describe the photo", { value: me.alt, help: "Read aloud to people who can’t see it.", off: stop }) : ""}
    ${field("pname", "Name", { value: me.name, off: stop, attrs: 'maxlength="60" autocomplete="name"' })}
    ${field("bio", "Bio", { value: me.bio, area: true, off: stop, attrs: 'maxlength="160"', after: bio.length >= 140 ? h`<p class="count" aria-live="polite">${say(160 - bio.length, "letter")} left</p>` : "" })}
    ${toggle("Show “About me” by the photo", me.about, "about", { off: stop })}
    ${field("tz", "Time zone", { value: me.tz, off: stop, options: ZONES.map((z) => [z, city(z)]) })}
    <div class="end">${btn("Done", "", { type: "submit" })}</div></form>`;
};
/* S33 */
SHEETS.S33 = () => {
  const v = db.me.video;
  return h`<h2 id="sheet-h" tabindex="-1">${v ? v.title : "Add a video"}</h2><form class="stack" data-do="saveVideo" novalidate>
    ${field("vurl", "YouTube address", { value: v?.url ?? "", help: "A video, or your channel’s address to always show your newest.", attrs: 'inputmode="url" autocapitalize="none" autocomplete="off" spellcheck="false"' })}
    ${field("vtitle", "Title", { value: v?.title ?? "Watch", attrs: 'maxlength="60"' })}
    ${toggle("Show on my page", ui.f.von ?? v?.on ?? true, "videoOn")}
    ${err("form")}<div class="end">${btn("Done", "", { type: "submit", busy: "Saving" })}${v ? btn("Remove", "noVideo", { cls: "txt" }) : ""}</div></form>`;
};
/* S32 */
SCREENS.S32 = () => {
  const step = +(route.q.step ?? 1), I3 = ui.imp ?? db.imp, found = I3?.rows ?? [], ticked = found.filter((r) => r.on).length, room = 100 - db.me.links.length;
  const head = h`${banner()}<p class="back">${to("S8", "Page")}</p>`;
  if (step === 3 && I3) return adm("", h`${head}<h1 tabindex="-1">We found ${say(found.length, "link")}</h1><form class="read stack" data-do="importAdd" novalidate>
    ${found.length > room ? h`<p class="err">Your page has room for ${room}. Pick which.</p>` : ""}
    <ul class="checks">${found.map((r, i) => h`<li><label class="check" style="grid-template-columns:24px 44px 1fr"><input type="checkbox" data-do="tick:${i}" ${raw(r.on ? "checked" : "")}>${mark(r.url)}<span class="name"><b>${r.name}</b><span>${r.have ? "Already on your page" : shown(r.url)}</span></span></label></li>`)}</ul>
    ${I3.refused ? h`<p>Left out ${I3.refused}: ${I3.refused === 1 ? "it isn’t a" : "they aren’t"} web, email or phone link${I3.refused === 1 ? "" : "s"}.</p>` : ""}${I3.flagged ? h`<p>Left out ${I3.flagged}: Google lists ${I3.flagged === 1 ? "it" : "them"} as dangerous.</p>` : ""}
    <label class="check"><input type="checkbox" data-in="mine" ${raw(ui.f.mine ? "checked" : "")}><span>These are my links, or I’m allowed to use them.</span></label>
    ${btn(`Add ${say(ticked, "link")}`, "", { type: "submit", busy: "Adding", off: !ui.f.mine || !ticked || ticked > room })}</form>`);
  if (step === 2) return adm("", h`${head}<h1 tabindex="-1">Bring your links from Linktree</h1><form class="read stack" data-do="importRead" novalidate>
    ${ui.notTree ? h`<p class="err" role="alert">That isn’t a Linktree address. It looks like linktr.ee/yourname. You can also paste your links below.</p>` : h`<p>Linktree doesn’t let other sites read its pages, so you do the copying. It takes a minute.</p>
    <ol class="plainlist"><li>1. <a class="txt" href="#out?u=${encodeURIComponent(`https://linktr.ee/${db.tree ?? "noor"}`)}">Open linktr.ee/${db.tree ?? "noor"}</a></li><li>2. Select the whole page and copy it.</li><li><label for="f-paste">3. Paste it here.</label></li></ol>`}
    <textarea class="in" id="f-paste" data-in="paste" data-paste rows="8" aria-label="Paste it here" ${raw(ui.err.paste ? 'aria-invalid="true" aria-describedby="e-paste"' : "")}>${val("paste")}</textarea>${err("paste")}
    <p class="help">On a phone, it can be easier to paste one address per line.</p>${btn("Next", "", { type: "submit" })}</form>`);
  return adm("", h`${head}<h1 tabindex="-1">Bring your links from Linktree</h1><form class="read stack" data-do="importStart" novalidate>${field("tree", "Your Linktree address", { attrs: 'inputmode="url" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="linktr.ee/yourname"' })}${btn("Next", "", { type: "submit" })}</form>`);
};
/* S31 */
const LOOKS = [["paper", "Paper", "Light by day, dark by night."], ["cream", "Cream"], ["sage", "Sage"], ["sky", "Sky"], ["night", "Night"]];
SCREENS.S31 = () => { const me = db.me; return adm("two", h`<div>${banner()}<header><h1 tabindex="-1">Look</h1>${saving()}</header>${err("form")}
  <fieldset ${raw(paused() ? "disabled" : "")}><legend class="vh">Look</legend><div class="looks">${LOOKS.map(([k, t, s]) => h`<label class="look"><input type="radio" name="look" value="${k}" data-do="look:${k}" ${raw(me.theme === k ? "checked" : "")} aria-label="${t}">
    <span class="mini" aria-hidden="true"><span class="ground ${k === "paper" ? "" : `t-${k}`}">${pin(me)}<i class="nm">${me.name}</i>${me.links.filter(live).slice(0, 2).map((l) => h`<i class="ln">${mark(l.url)}${l.name}</i>`)}</span></span><span>${t}</span>${s ? h`<small>${s}</small>` : ""}</label>`)}</div></fieldset></div>
  <div class="side below">${preview()}</div>`); };

/* S11 and S29 */
SCREENS.S11 = SCREENS.S29 = () => {
  const me = db.me, a = `https://${at(me.handle)}/qr`, stop = paused();
  return adm("two", h`<div>${banner()}<h1 tabindex="-1">Share</h1>
    <p class="big" style="margin-top:22px"><span>${DOMAIN}/</span>${me.handle}</p><div class="acts">${btn("Copy", "copyPage", { cls: "btn", attrs: 'style="margin-top:14px"' })}</div>
    <section class="qrs" aria-label="QR code"><div class="code">${raw(qrSvg(a, `QR code for ${at(me.handle)}`))}</div><div class="stack" style="gap:8px;justify-items:start">${to("S12", "Show full screen", "pill")}<div class="acts">${btn("Download PNG", "png", { cls: "txt" })}${btn("Download SVG", "svg", { cls: "txt" })}</div><p class="help">Works even if you change your name on Porch.</p></div></section></div>
    ${ui.r2 ? "" : postsPart(me, stop)}`);
};
function postsPart(me, stop) {
  const on = isPaid(me), ended = !on && me.plan.endedOn && me.posts.length, s = stats(30).posts, n = (p) => s.find((x) => x.p === p)?.v ?? 0;
  return h`<section id="posts" class="stack" aria-labelledby="posts-h"><div><h2 id="posts-h" tabindex="-1">A link for each post</h2><p class="soft">Put a different one in each video or post and see which sent people.</p></div>
    ${ended ? h`<p>These still open your page. Counts come back with the $29 plan.</p>${to("S26", "See the plan", "pill")}` : ""}
    ${!on && !ended ? h`<a class="sell" href="#S26"><b>Part of the $29 plan</b><span>See the plan</span></a>` : ""}
    ${on ? (me.posts.length >= 500 ? h`<p>That’s 500 post links, the most a page can have. Delete one to add another.</p>` : h`<form class="stack" style="gap:12px" data-do="makePost" novalidate>${field("post", "What’s it for?", { off: stop, attrs: 'maxlength="60"' })}${btn("Make link", "", { type: "submit", cls: "pill", off: stop, busy: "Making it" })}${err("form")}</form>`) : ""}
    ${on && !me.posts.length ? h`<p>No post links yet. Make one for your next video.</p>` : ""}
    ${on || ended ? h`<ul class="stack" style="gap:10px" aria-label="Post links">${me.posts.slice(0, 40).map((p) => h`<li class="post on-raised row-like ${ui.added?.includes(p.slug) ? "row new" : ""} ${ui.leaving === p.slug ? "gone" : ""}" data-key="${p.slug}" data-flip><b>${p.name}</b>${ended ? h`<span class="num"></span>` : h`<span class="num">${say(n(p), "visit")}</span>`}<span class="ad">${at(me.handle)}/${p.slug}</span><span class="acts">${btn("Copy", `copyPost:${p.slug}`, { cls: "txt" })}${btn("Delete", `deletePost:${p.slug}`, { cls: "txt", off: stop })}</span></li>`)}</ul>` : ""}</section>`;
}

/* S13. The answer first: which post, then what to do */
SCREENS.S13 = () => {
  const me = db.me, full = isPaid(me), range = Math.min(ui.range ?? 30, full ? 365 : 30), s = stats(range), top = s.posts[0];
  const bars = (rows, cls = "") => { const most = Math.max(1, ...rows.map((r) => r[1])); return h`<ul class="bars">${rows.map(([name, n, extra, lead]) => h`<li><b>${name}</b><span class="num">${extra ?? num(n)}</span><span class="bar ${lead ? "lead" : ""}" aria-hidden="true"><i style="width:${(n / most) * 100}%"></i></span></li>`)}</ul>`; };
  const posts = full ? h`<section aria-labelledby="posts-h"><h2 id="posts-h">Posts</h2>${top && top.v ? h`<p class="best"><b>${top.p.name}</b> sent the most people: <span style="white-space:nowrap">${num(top.v)} of ${num(s.views)}.</span></p>
      ${bars(s.posts.slice(0, 5).map((x, i) => [x.p.name, x.v, h`${say(x.v, "view")} <span>· ${say(x.c, "click")}</span>`, i === 0]))}${to("S29", "Make a link for your next one", "btn")}`
      : h`<p>No post links yet. Make one for your next video.</p>${to("S29", "Make link", "btn")}`}</section>` : "";
  const daily = h`<section aria-labelledby="daily"><h2 id="daily">${range === 365 ? "Views by month" : "Views by day"}</h2>${chart(s.days)}</section>`;
  const links = h`<section aria-labelledby="links"><h2 id="links">Links</h2><ul class="bars marked">${s.links.map(({ l, n }) => h`<li>${mark(l.url)}<b>${l.name}</b><span class="num">${say(n, "click")}</span><span class="bar" aria-hidden="true"><i style="width:${(n / Math.max(1, s.links[0].n)) * 100}%"></i></span></li>`)}${s.gone ? h`<li><span class="mark plain" aria-hidden="true"></span><b>Deleted links</b><span class="num">${say(s.gone, "click")}</span><span class="bar" aria-hidden="true"><i style="width:${Math.min(1, s.gone / Math.max(1, s.links[0]?.n ?? 1)) * 100}%"></i></span></li>` : ""}</ul></section>`;
  const from = full ? h`<section aria-labelledby="src"><h2 id="src">Where they came from</h2>${bars(s.src.map(([k, n]) => [k, n, h`${num(n)} <span>· ${pct(n, s.views)}</span>`]))}</section>` : "";
  const dev = h`<section aria-labelledby="dev"><h2 id="dev">Devices</h2>${bars(s.dev.map(([k, n]) => [k, n, h`${num(n)} <span>· ${pct(n, s.views)}</span>`]))}</section>`;
  const sell = full || ui.r2 ? "" : h`<section><a class="sell" href="#S26"><b>See which app and post sent people</b><span>Part of the $29 plan</span></a></section>`;
  return adm("stats", h`${banner()}<header class="stathead"><h1 tabindex="-1">Stats</h1><div class="range" role="group" aria-label="Range">${[[7, "7 days"], [30, "30 days"], ...(full ? [[365, "12 months"]] : [])].map(([d, t]) => h`<button type="button" data-do="range:${d}" aria-pressed="${range === d ? "true" : "false"}">${t}</button>`)}</div></header>
    <dl class="totals"><div><dt>Views</dt><dd>${num(s.views)}</dd></div><div><dt>Clicks</dt><dd>${num(s.clicks)}</dd></div><div><dt>Click rate</dt><dd>${pct(s.clicks, s.views)}</dd></div></dl>
    ${s.views ? h`<div>${posts}${full ? "" : daily}${full ? links : sell}</div><div>${full ? daily : links}${from}${dev}</div>` : h`<p class="none best" style="margin-top:36px">No visits yet. Put ${at(me.handle)} in a bio and they’ll show here.</p>`}`);
};
function chart(days) {
  const most = Math.max(1, ...days.map((d) => d.n)), peak = days.reduce((a, d, i) => (d.n > days[a].n ? i : a), 0), on = Math.min(ui.bar ?? peak, days.length - 1), d = days[on];
  const x = ((on + .5) / days.length) * 100;
  return h`<div class="chart"><ol class="daily">${days.map((v, i) => h`<li><button type="button" data-bar="${i}" tabindex="${i === on ? 0 : -1}" aria-label="${v.name}: ${say(v.n, "view")}"><i class="${v.n ? "" : "zero"}" style="height:${(v.n / most) * 100}%"></i></button></li>`)}</ol>
    <p class="tip" aria-hidden="true" style="left:${x}%;translate:${x < 25 ? `-${x * 2}%` : x > 75 ? `-${100 - (100 - x) * 2}%` : "-50%"}"><b>${num(d.n)}</b> <span>${d.name}</span></p>
    <p class="ticks" aria-hidden="true"><span>${days[0].name}</span><span>${days.at(-1).name}</span></p></div>`;
}

/* S14 to S17 */
const planWords = (p) => ({ paid: `$29 a year, renews ${dSet(p.until ?? NOW)}`, cancelled: `Ends ${dSet(p.until ?? NOW)}`, failed: "We couldn’t take your $29", disputed: "Your plan won’t renew", given: `Paid plan until ${dSet(p.until ?? NOW)}` })[p.state] ?? "Free";
SCREENS.S14 = () => {
  const me = db.me, row = (id, t, s) => h`<li><a href="#${id}"><b>${t}</b><span>${s}</span>${I.next}</a></li>`;
  return adm("", h`${banner()}<h1 tabindex="-1">Settings</h1><ul class="sets">${row("S15", "Name on Porch", at(me.handle))}${row("S16", "Email", me.email)}
    ${ui.r2 ? "" : h`${row("S26", "Plan", planWords(me.plan))}${row("S30", "Own domain", ["working", "problem"].includes(me.domain.state) ? me.domain.name : "Use your own domain")}${row("S34", "Email sign-ups", me.signups.on ? say(me.signups.people.length, "person", "people") : "Off")}`}
    <li><button type="button" data-do="download"><b>${ui.busy === "download" && ui.busyWord ? "Getting it ready" : "Download everything"}</b><span>Your page as a web page you can host anywhere, your links, your stats and your email sign-ups.</span></button>${err("download")}</li>
    <li><button type="button" data-do="signOut"><b>Sign out</b></button></li>${row("S17", "Delete my page", "")}</ul>`);
};
SCREENS.S15 = () => {
  const me = db.me, soon = me.changed && plus(7, me.changed) > NOW, five = me.old.length >= 5;
  return under("Change your name on Porch", ui.done ? h`<p class="ok" role="status">Your page is now ${at(me.handle)}.</p>` : soon ? h`<p>You can change it again on ${dLong(plus(7, me.changed))}.</p>` : five ? h`<p>You’ve changed names 5 times, the most Porch keeps. Write to ${HELP}.</p>`
    : h`<form class="stack" data-do="rename" novalidate>${field("handle2", "Your name on Porch", { prefix: true, value: me.handle, after: val("handle2", me.handle) === me.handle ? "" : answer("handle2", me.old), off: paused() })}<p class="wrap">${at(me.handle)} will keep sending people to your page. Your QR code and post links keep working.</p>${btn("Change it", "", { type: "submit", busy: "Changing it", off: paused() || val("handle2", me.handle) === me.handle || !!checkHandle(val("handle2", me.handle), me.old).err })}${err("form")}</form>`);
};
SCREENS.S16 = () => {
  const me = db.me;
  return under("Change your email", ui.done ? h`<p class="ok" role="status">Your email is now ${me.email}. Other devices have been signed out.</p>` : db.newEmail ? h`<p class="wrap">Open the link we sent to ${db.newEmail}. Until then we’ll keep using ${me.email}.</p>${ui.sentAgain ? h`<p class="ok" role="status">Sent again.</p>` : ""}<div class="acts">${btn("Send it again", "emailAgain", { cls: "pill" })}${btn("Never mind", "emailNever", { cls: "txt" })}</div>`
    : h`<dl class="facts"><dt>Email</dt><dd>${me.email}</dd></dl><form class="stack" data-do="newEmail" novalidate>${field("email2", "New email", { type: "email", attrs: 'autocomplete="email"' })}${btn("Send a link to it", "", { type: "submit", busy: "Sending" })}${err("form")}</form>`);
};
SCREENS.S17 = () => {
  const me = db.me, p = isPaid(me);
  return under("Delete your page", ui.failed ? h`<p class="err" role="alert">We couldn’t finish. Your page is off, and we’ll keep trying to delete the rest. We’ll email you when it’s done.</p>` : h`<p class="wrap">This deletes ${at(me.handle)}, your links, stats and email sign-ups, right away. It can’t be undone.</p>${p ? h`<p>Your plan ends now, and you won’t be charged again.</p>` : ""}
    ${btn("Download everything first", "download", { cls: "pill own", busy: "Getting it ready" })}${err("download")}
    <form class="stack" data-do="deletePage" novalidate>${field("sure", `Type ${me.handle} to delete it`, { attrs: 'autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false"' })}${btn("Delete my page", "", { type: "submit", busy: "Deleting", off: val("sure").trim() !== me.handle })}${err("form")}</form>`);
};
/* S18 */
const FOUND = { visitor: "A visitor reported it.", machine: "An automatic check found it.", us: "We found it." };
SCREENS.S18 = () => {
  const n = route.q.refused ? { kind: "refused", address: route.q.refused } : db.notice, me = db.me, plan = isPaid(me) && me.plan.state !== "given";
  if (!n) return adm("", h`${banner()}<h1 tabindex="-1">Nothing’s wrong with your page.</h1>`);
  const rule = (t, id) => h`<a href="#S22?to=r-${id}">${t}</a>`, found = h`<p>${FOUND[n.how]}</p>`, sentFix = (w) => (db.fix ? h`<p class="ok" role="status">${w}</p>` : btn("I’ve fixed it", "fixed"));
  const [title, body] = {
    held: ["We turned off one part of your page", h`<p>${n.what} is off since ${dLong(n.date ?? NOW)} because ${rule(n.reason, n.rule)}. The rest of your page is up.</p>${found}${n.how === "machine" ? to(n.link ? `S9?id=${n.link}` : "S10", "Change it", "btn") : h`${to(n.link ? `S9?id=${n.link}` : "S10", "Change it", "pill")}${sentFix("Thanks. We’ll look, then turn it back on.")}`}`],
    warn: [`Fix this by ${dLong(n.by ?? NOW)}`, h`<p>${n.what} breaks our rule on ${rule(n.ruleName, n.rule)}. If it isn’t fixed by ${dLong(n.by ?? NOW)}, your page will be paused.</p>${found}${sentFix("Thanks. We’ll look, and your page stays up while we do.")}`],
    paused: ["Your page is paused", h`<p>Since ${dLong(n.date ?? NOW)}, because ${rule(n.reason, n.rule)}. We warned you on ${dLong(n.warned ?? NOW)}.</p>${found}<p>You can still <a href="#S14">download everything</a>, cancel your plan or delete your account.</p>${plan ? h`<p>Your plan won’t renew while your page is paused.</p>` : ""}`],
    refused: [`Tell us why ${shown(n.address ?? "")} is safe`, ""],
  }[n.kind];
  const a = db.appeal;
  const appeal = a?.answer ? h`<section class="stack"><h2>Think we got it wrong?</h2><p>${a.answer}</p><p class="soft">${dYear(a.answered)}</p><p>You can also take this to a court, or, in the EU, a dispute body.</p></section>`
    : a ? h`<section class="stack"><h2>Think we got it wrong?</h2><p class="ok" role="status">Sent ${dLong(a.sent)}. We’ll email you the answer.</p></section>`
    : h`<section class="stack">${n.kind === "refused" ? "" : h`<h2>Think we got it wrong?</h2>`}<form class="stack" data-do="appeal" novalidate>${field("appeal", "Tell us why", { area: true, attrs: 'maxlength="1000"' })}<p>A person reads it and answers within 5 working days.</p>${btn("Send appeal", "", { type: "submit", cls: n.kind === "warn" || n.kind === "held" ? "pill own" : "btn own", busy: "Sending" })}${err("form")}</form></section>`;
  return adm("", h`${banner()}<h1 tabindex="-1" class="wrap">${title}</h1><div class="read stack wrap" style="justify-items:start">${body}</div>${appeal}${n.kind === "refused" ? h`<p style="margin-top:18px">We’ll check it by hand. Until then it can’t go on your page.</p>` : ""}`);
};

/* S26 to S28 */
const day14 = (p) => p.since && NOW <= plus(14, p.since);
SCREENS.S26 = () => {
  const me = db.me, p = me.plan, back = day14(p) && p.state !== "given" ? to("S28", "Withdraw and get $29 back") : "", stop = paused();
  const note = ui.note ? h`<p class="ok" role="status">${ui.note}</p>` : "";
  const cancel = btn("Cancel plan", "cancelPlan", { cls: "txt", busy: "Cancelling" });
  const view = {
    paid: () => [ui.started ? h`You’re on the $29 plan. <a href="#S30">Connect your domain?</a>` : "You’re on the $29 plan", h`<p>${stop ? "Your plan won’t renew while your page is paused." : `Renews ${dYear(p.until)} for $29.`}</p><div class="acts">${cancel}<a class="txt" href="#stripe?card=1">Receipts and card</a>${back}</div>`],
    cancelled: () => [`Your plan ends ${dYear(p.until)}. You won’t be charged again.`, h`${btn("Keep my plan", "keepPlan", { busy: "Saving" })}<div class="acts">${back}</div>`],
    failed: () => ["We couldn’t take your $29", h`<p>Your bank said no on ${dLong(p.failedOn)}. We’ll try again. Everything stays on until ${dLong(plus(21, p.failedOn))}.</p>${to("stripe?card=1", "Update card", "btn")}<div class="acts">${cancel}</div>`],
    disputed: () => ["Your bank is looking at a payment", h`<p>Your plan won’t renew. It stays on until ${dYear(p.until)}, unless the bank returns the money first.</p>`],
    given: () => [`You have the paid plan until ${dYear(p.until)}.`, h`<p>It won’t renew and you won’t be charged.</p>`],
  }[p.state];
  const [title, body] = view?.() ?? [h`<span class="price">$29</span> a year`, h`${note}${p.endedOn ? h`<p>Your plan ended on ${dLong(p.endedOn)}. Your page, links and stats are all still here.</p>` : ""}
    <ul class="plainlist"><li>Your own domain</li><li>No Porch logo</li><li>Which app and post sent people, for the last 12 months</li></ul><p>Everything you have now stays free.</p>
    ${stop ? "" : h`<p>$29 today, then $29 on ${dLong(NOW)} each year until you cancel. We’ll email you 30 days and 7 days before. Cancel any time in one tap. Changed your mind? Your money back within 14 days.</p>${btn("Pay $29", "pay", { busy: "Opening Stripe" })}`}`];
  return under(title, h`${view ? note : ""}${body}${err("form")}`);
};
SCREENS.S27 = () => under("Payment received", ui.slow ? h`<p role="status">This is taking longer than usual. You’ve paid once; don’t pay again. We’ll email you when it’s on.</p>` : h`<p role="status">Turning on your plan</p>`);
SCREENS.S28 = () => {
  const me = db.me, p = me.plan, start = p.since ?? NOW;
  if (ui.done) return under("Get your $29 back", h`<p class="ok" role="status">Done. Your $29 is on its way; banks take 5 to 10 days.</p>`);
  if (!day14(p)) return under("Get your $29 back", h`<p>It’s been more than 14 days. You can still cancel, and your plan runs until ${dYear(p.until ?? NOW)}.</p><div class="acts">${to("S26", "Keep my plan")}</div>`);
  return under("Get your $29 back", h`<dl class="facts"><dt>Name</dt><dd>${me.name}</dd><dt>Email</dt><dd>${me.email}</dd><dt>Plan</dt><dd>$29 a year</dd><dt>Paid</dt><dd>${dYear(start)}</dd></dl>
    <p>Your plan ends now and $29 goes back to the card you used. Your page stays up on the free plan.</p>${err("form")}<div class="acts">${btn("Confirm withdrawal", "withdraw", { busy: "Sending it back" })}${to("S26", "Keep my plan")}</div>`);
};
/* S30 */
SCREENS.S30 = () => {
  const me = db.me, d = me.domain, sub = (d.name ?? "").split(".").length > 2, host = sub ? d.name.split(".")[0] : "@";
  const recs = [sub ? ["CNAME", host, "pages.porch.link", "a"] : ["A", "@", "203.0.113.10", "a"], ["TXT", sub ? `_porch.${host}` : "_porch", `porch-page=${me.handle}-7f3a2c`, "txt"]];
  const table = (rows = recs, state = true) => h`<ul class="recs on-raised">${rows.map(([t, n, v, k]) => h`<li><dl>${[["Type", t], ["Name", n], ["Value", v]].map(([a, b], i) => h`<div><dt>${a}</dt><dd class="v"><span>${b}</span>${i ? btn("Copy", `copyText:${b}`, { cls: "txt", attrs: `aria-label="Copy ${a} ${esc(b)}"` }) : ""}</dd></div>`)}</dl>${state ? h`<p class="state">${d.found?.includes(k) ? "Found" : "Not found yet"}</p>` : ""}</li>`)}</ul>`;
  const form = h`<form class="stack" data-do="connect" novalidate>${field("domain", "Your domain", { help: "like example.com or links.example.com", attrs: 'inputmode="url" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false"' })}${btn("Connect", "", { type: "submit", busy: "Connecting" })}${err("form")}</form>`;
  const v = {
    none: () => (isPaid(me) ? ["Own domain", form] : ["Use your own domain", h`<p>Part of the $29 plan. You bring a domain you’ve bought; we connect it.</p>${to("S26", "See the plan", "btn")}`]),
    used: () => ["Own domain", h`<p class="err">${d.name} is on another Porch page. If it’s yours, add the record below and we’ll move it.</p>${table([recs[1]])}${btn("Check now", "checkDomain", { busy: "Checking" })}`],
    waiting: () => [`Add these at the company you bought ${d.name} from`, h`${table()}${btn("Check now", "checkDomain", { busy: "Checking" })}<p>This can take up to 48 hours. We’ll email you when it works.</p>`],
    securing: () => ["Own domain", h`<p role="status">Found it. Making ${d.name} secure; a few minutes.</p>`],
    working: () => [`${d.name} is your page`, h`<p>${at(me.handle)} works too, always.</p><div class="acts"><a class="txt" href="#S2?h=${me.handle}&own=1">Open</a>${btn("Disconnect", "disconnect", { cls: "txt" })}</div>`],
    problem: () => [`${d.name} stopped pointing to Porch on ${dLong(d.since ?? NOW)}.`, h`${table([recs[0]])}<p>We’ll disconnect it on ${dLong(plus(3, d.since ?? NOW))}. Your page is safe at ${at(me.handle)}.</p>${btn("Check now", "checkDomain", { busy: "Checking" })}`],
    sends: () => [`${d.name} now sends people to ${at(me.handle)}.`, to("S26", "See the plan", "btn")],
    leaving: () => ["Own domain", h`<p>First delete these records where you bought ${d.name}, so nobody else can use them.</p>${table(recs, false)}<div class="acts">${btn("Disconnect", "disconnected", { busy: "Disconnecting" })}</div>`],
  }[d.state]();
  return under(v[0], v[1]);
};
/* S34 */
SCREENS.S34 = () => {
  const me = db.me, s = me.signups, stop = paused(), full = s.people.length >= 5000;
  return under("Email sign-ups", h`${toggle("Collect email addresses on my page", s.on && !full && !stop, "collect", { off: stop || full })}
    ${full ? h`<p>That’s 5,000 people, the most Porch keeps. Download them, then remove some.</p>` : ""}
    ${field("signText", "What are people signing up for?", { value: s.text || `News from ${me.name}`, attrs: 'maxlength="100"', off: stop })}
    ${s.on && !full ? h`<div><p class="lab" style="margin-bottom:10px">Preview</p><div inert style="max-width:420px">${signupForm(me, "")}</div></div>` : ""}
    <section class="stack" style="margin-top:20px"><h2>${say(s.people.length, "person", "people")}</h2>${s.people.length ? btn("Download CSV", "csv", { cls: "pill own" }) : h`<p>Nobody yet. People confirm by email before they show here.</p>`}
      <p class="help">You’re responsible for what you send them. Include your postal address and a way to leave; the CSV has a leave link for each person.</p>
      <ul class="sets" style="margin:0" aria-label="The latest 50">${s.people.slice(0, 50).map((x) => h`<li data-key="${x.email}" class="${ui.leaving === x.email ? "gone" : ""}" data-flip style="display:flex;align-items:center;gap:14px;min-height:60px"><span style="flex:1;min-width:0;color:var(--ink);font-size:16px">${x.email}<br><span>${dSet(x.date)}</span></span>${btn("Remove", `removePerson:${x.email}`, { cls: "txt", attrs: `style="width:auto" aria-label="Remove ${esc(x.email)}"` })}</li>`)}</ul></section>`, true);
};

/* S20, S21: the operator's */
const LISTS = ["Reports", "Fixes to check", "Appeals", "Couldn’t email", "Stuck jobs"];
SCREENS.S20 = () => h`${topline()}<main class="adm nobar"><h1 tabindex="-1">Desk</h1>${db.desk.length ? LISTS.filter((l) => db.desk.some((x) => x.list === l)).map((l) => h`<section class="desk"><h2>${l}</h2><ul>${db.desk.filter((x) => x.list === l).sort((a, b) => a.when - b.when).map((x) => h`<li><a href="#S21?h=${x.handle}"><b>${x.handle}</b><time>${dShort(x.when)}</time><span class="w">${x.what}</span></a></li>`)}</ul></section>`) : h`<p class="best" style="margin-top:30px">Nothing needs you.</p>`}</main>`;
const REASONS = [["scam", "scams and stolen passwords"], ["fake", "pretending to be someone else"], ["child", "content involving a child"], ["copy", "using someone’s work without permission"], ["law", "things against the law"]];
const DESK = [["hold", "Hold this part"], ["warn", "Warn"], ["pause", "Pause page"], ["lift", "Lift"], ["answer", "Answer appeal"], ["give", "Give the paid plan"], ["name", "Give a held name"]];
const mayPause = () => db.notice?.kind === "warn" && db.notice.by <= NOW && !db.fix;
SCREENS.S21 = () => {
  const p = pageOf(route.q.h ?? "noor"), act = ui.act;
  if (!p || p === STANLEY) return h`${topline()}<main class="adm nobar"><p class="back">${to("S20", "Desk")}</p><h1 tabindex="-1">No page has that name.</h1></main>`;
  const n = db.notice, can = { hold: !n, warn: n?.kind !== "warn" && n?.kind !== "paused", pause: mayPause(), lift: !!n, answer: db.appeal && !db.appeal.answer, give: true, name: true };
  const until = plus(365), label = act === "give" ? `Give the paid plan until ${dYear(until)}` : DESK.find(([k]) => k === act)?.[1];
  const parts = [...p.links.map((l) => [l.id, l.name]), ["photo", "The photo"], ["words", "The name and bio"], ["video", "The video"], ["form", "The email form"]];
  const mail = act && deskMail(p, act);
  return h`${topline()}<main class="adm nobar two"><div><p class="back">${to("S20", "Desk")}</p><h1 tabindex="-1" class="wrap">${p.handle}</h1>
    ${n ? h`<p class="ok" style="margin-top:8px">${{ held: `One part held since ${dLong(n.date ?? NOW)}`, warn: `Warned. Pause possible from ${dLong(n.by ?? NOW)}`, paused: `Paused since ${dLong(n.date ?? NOW)}` }[n.kind]}</p>` : ""}
    ${ui.failed ? h`<p class="err" role="alert">Nothing was changed. Try again.</p>` : ""}
    <div class="acts" style="margin-top:20px;gap:10px">${DESK.map(([k, t]) => btn(k === "give" ? `Give the paid plan until ${dSet(until)}` : t, `desk:${k}`, { cls: act === k ? "btn" : "pill", off: !can[k], attrs: `aria-pressed="${act === k}"` }))}</div>
    ${act ? h`<form class="stack" style="margin-top:28px" data-do="deskSend" novalidate>
      ${act === "hold" ? field("part", "Which part", { options: parts, value: parts[0][0] }) : ""}
      ${act === "name" ? field("held", "Held name", { prefix: true, value: "youtube" }) : ""}
      ${field("reason", "Reason", { options: REASONS, value: "scam" })}${field("note", "Note", { area: true, value: ui.f.note ?? "" })}
      ${mail ? h`<div class="letter-out"><p class="soft">This goes to ${p.email}</p><b>${mail.subject}</b>${mail.body.map((x) => h`<p>${x}</p>`)}</div>` : h`<p class="soft">No email goes out for this.</p>`}
      ${btn(label, "", { type: "submit", busy: "Sending", cls: "btn" })}</form>` : ""}
    <section class="desk"><h2>Reports</h2><ul class="plainlist">${db.reports?.length ? db.reports.map((r) => h`<li>${WRONG.find(([k]) => k === r.why)?.[1] ?? r.why}${r.more ? h`<br><span class="soft">${r.more}</span>` : ""}</li>`) : h`<li>None</li>`}</ul></section>
    ${db.appeal ? h`<section><h2>Appeal</h2><p>${db.appeal.text}</p></section>` : ""}
    <section><h2>History</h2><ul class="plainlist">${db.history.length ? db.history.map((x) => h`<li><b>${x.what}</b> · ${dWhen(x.at)}<br><span class="soft">${x.note}</span></li>`) : h`<li>None</li>`}</ul></section></div>
    <div class="side"><div class="phone" role="region" aria-label="The page" tabindex="0"><div inert>${pageBody(p, { preview: true })}</div></div></div></main>`;
};
