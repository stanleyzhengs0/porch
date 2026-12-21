// Everything outside the admin: the pieces both share, then S1 to S7, S12, S19, S22 to S25, S35, S36.
const SCREENS = {}, SHEETS = {};
const at = (h) => `${DOMAIN}/${h}`;
const btn = (label, act, { cls = "btn", busy = "", off = false, type = "button", attrs = "" } = {}) => {
  const on = ui.busy && ui.busy === (act || type);
  return h`<button class="${cls}" type="${type}" ${raw(act ? `data-do="${esc(act)}"` : "")} ${raw(off ? "disabled" : "")} ${raw(on ? `aria-busy="true" aria-disabled="true" style="min-width:${ui.busyW ?? 0}px"` : "")} ${raw(attrs)}>${on && ui.busyWord ? busy || label : label}</button>`;
};
const to = (hash, label, cls = "txt") => h`<a class="${cls}" href="#${hash}">${label}</a>`;
const err = (name) => (ui.err[name] ? h`<p class="err" id="e-${name}" role="alert">${ui.err[name]}</p>` : "");
const val = (name, first = "") => ui.f[name] ?? first ?? "";
function field(name, label, o = {}) {
  const v = val(name, o.value), bad = ui.err[name];
  const a = raw(`id="f-${name}" name="${name}" data-in="${name}" ${bad ? 'aria-invalid="true"' : ""} ${bad || o.help ? `aria-describedby="${bad ? `e-${name}` : ""} ${o.help ? `h-${name}` : ""}"` : ""} ${o.off ? "disabled" : ""} ${o.attrs ?? ""}`);
  return h`<div class="field">
    <label for="f-${name}">${label}</label>
    ${o.options ? h`<select class="in" ${a}>${o.options.map(([k, t]) => h`<option value="${k}" ${raw(k === v ? "selected" : "")}>${t}</option>`)}</select>`
      : o.area ? h`<textarea class="in" ${a}>${v}</textarea>`
      : o.prefix ? h`<div class="addr"><span aria-hidden="true">${DOMAIN}/</span><input ${a} value="${v}" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="off"></div>`
      : h`<input class="in" type="${o.type ?? "text"}" ${a} value="${v}">`}
    ${o.help ? h`<p class="help" id="h-${name}">${o.help}</p>` : ""}${err(name)}${o.after ?? ""}
  </div>`;
}
const toggle = (label, on, act, { off, inline } = {}) => {
  const b = h`<button class="sw" type="button" role="switch" aria-checked="${on ? "true" : "false"}" aria-label="${label}" data-do="${act}" ${raw(off ? "disabled" : "")}></button>`;
  return inline ? b : h`<div class="swrow"><span class="lab" aria-hidden="true">${label}</span>${b}</div>`;
};
const answer = (name, mine) => { const a = checkHandle(val(name, name === "handle" ? db.claim : ""), mine); return a.empty || ui.err[name] ? "" : h`<p class="${a.ok ? "ok" : "err"}" aria-live="polite">${a.ok ?? a.err}</p>`; };
const pin = (p, { scribble, cap } = {}) => h`<div class="pin m1">
  <figure class="polaroid"><div class="slot">${p?.photo ? h`<img src="${p.photo}" alt="${p.alt ?? ""}">` : p?.name ? h`<span class="letter" aria-hidden="true">${[...p.name][0].toUpperCase()}</span>` : ""}</div></figure>
  ${scribble ? h`<span class="scribble" aria-hidden="true">About me${I.arrow}</span>` : ""}${cap ? h`<span class="cap" aria-hidden="true">${cap}</span>` : ""}
</div>`;
const topline = (right = "") => h`<header class="top"><a class="word" href="#S1">Porch</a>${right}</header>`;
const door = (letter, body, right) => h`${topline(right)}<main class="door ${letter === null ? "bare" : ""}">${letter === null ? "" : pin(letter ? { name: letter } : null)}<div class="body">${body}</div></main>`;
const notice = (title, line, more = "", p = null) => h`<main class="notice">${pin(p)}<h1 tabindex="-1">${title}</h1>${line ? h`<p>${line}</p>` : ""}${more}</main>`;

/* S2: the page itself, the same function on the site, in the previews and in the download */
const live = (l) => l.on && !l.held && !(l.from && l.from > NOW) && !(l.to && l.to <= NOW);
function pageBody(p, { preview, links = p.links } = {}) {
  const ls = links.filter(live), hidden = db.notice?.kind === "held" && p === db.me ? db.notice.part : "";
  const who = hidden === "words" ? { name: "", bio: "" } : p, v = p.video?.on && hidden !== "video" ? p.video : null;
  let n = 0; const d = () => raw(`style="--d:${[.2, .28, .36, .44, .52][n++] ?? .6}s"`); // M1: the sixth on arrive together
  const paidFor = p.paid || isPaid(p);
  return h`<div class="ground ${p.theme === "paper" ? "" : `t-${p.theme}`}">
    ${raw(preview ? '<div class="pub">' : `<main class="pub enter ${ui.entered ? "" : "pre"}">`)}
      ${pin(hidden === "photo" ? { name: p.name } : p, { scribble: p.about })}
      <div class="who m1" style="--d:.12s">${preview ? h`<p class="t">${who.name}</p>` : h`<h1 tabindex="-1">${who.name}</h1>`}${who.bio ? h`<p class="bio">${who.bio}</p>` : ""}</div>
      ${v ? h`<div class="video m1 ${ui.playing ? "on" : ""}" ${d()}>
        ${ui.playing ? h`<div class="player" role="img" aria-label="YouTube’s player">${ui.videoGone ? "Video unavailable" : h`<b>${v.title}</b><span>YouTube’s own player</span><i></i>`}</div>` : ""}
        ${ui.noscript ? h`<a class="pill" style="position:absolute;inset:0" href="#out?u=${encodeURIComponent(v.url)}">${v.title}</a>` : h`<button type="button" data-do="play" ${raw(ui.playing ? 'tabindex="-1" aria-hidden="true"' : "")}><b class="wrap">${v.title}</b><span class="play">${I.play}</span><small>Plays from YouTube, which may set cookies.</small></button>`}
      </div>` : ""}
      ${ls.length ? h`<ul class="links">${ls.map((l) => h`<li class="m1" data-key="${l.id}" ${d()}><a href="#out?u=${encodeURIComponent(l.url)}&l=${l.id}" rel="noopener nofollow ugc">${mark(l.url)}<span class="name"><b>${l.name}</b>${l.line ? h`<span>${l.line}</span>` : ""}</span>${I.go}</a></li>`)}</ul>` : ""}
      ${p.signups?.on && hidden !== "form" ? signupForm(p, d()) : ""}
      <nav class="foot" aria-label="Porch">${paidFor ? "" : h`<a class="made" href="#S1">Made with Porch</a>`}<a href="#S19?page=${p.handle}">Report</a><a href="#S23">Privacy</a></nav>
    ${raw(preview ? "</div>" : "</main>")}</div>`;
}
const signupForm = (p, d) => h`<form class="signup m1" ${d} data-do="join" novalidate>
  <h2>${p.signups.text || `News from ${p.name}`}</h2>
  ${ui.joined ? h`<p class="ok" role="status">Check your email to finish.</p>` : h`${field("join", "Your email", { type: "email", attrs: 'autocomplete="email" placeholder="you@example.com"' })}
  ${btn("Sign up", "", { type: "submit", busy: "Sending" })}
  <p>${p.name.split(" ")[0]} will get your address and can email you. You can leave any time. <a href="#S23">Privacy</a></p>`}
</form>`;
const pageOf = (h) => (h === "stanley" ? STANLEY : [db.me, db.other].find((m) => m && m.handle && (m.handle === h || m.old.includes(h))));
SCREENS.S2 = () => {
  const p = pageOf(route.q.h ?? "noor");
  if (!p || (p === db.me && db.gone)) return SCREENS.S25();
  if (p === (db.me ?? db.other) && db.notice?.kind === "paused") return notice("This page is paused", "If it’s yours, sign in to see why.", to("S4", "Sign in", "btn"));
  return h`<div class="site ${p.theme === "paper" ? "" : `t-${p.theme}`}"><button class="share" type="button" aria-label="Share this page" data-do="sharePage">${I.share}</button>${pageBody(p)}</div>`;
};

const claimField = (name, label, mine) => field(name, label, { prefix: true, value: name === "handle" ? db.claim : "", after: answer(name, mine) });
SCREENS.S1 = () => {
  if (!db.open) return SCREENS.S2closed();
  const r3 = !ui.r2;
  return h`${topline(db.signedIn ? "" : to("S4", "Sign in"))}<main class="home">
    <div class="hero"><div>
      ${ui.deleted ? h`<p class="ok" role="status" style="margin-bottom:18px">Your page is deleted.</p>` : ""}
      <h1 tabindex="-1">The link you own</h1>
      <p class="lead">One page for everything you make. Take it with you whenever you like.</p>
      ${db.signedIn ? h`<p style="margin-top:30px">${to("S8", "Go to your page", "btn")}</p>` : h`<form class="claim" data-do="claim" novalidate>${ui.noscript ? field("handle", "Your name on Porch", { prefix: true }) : claimField("handle", "Your name on Porch")}${btn("Claim it", "", { type: "submit" })}</form>`}
    </div>
    <a class="real" href="#S2?h=stanley">${pin(STANLEY, { cap: "Stanley" })}
      <ul class="minis" aria-hidden="true">${STANLEY.links.map((l) => h`<li>${mark(l.url)}<span class="name"><b>${l.name}</b><span>${l.line}</span></span>${I.go}</li>`)}</ul>
      <span class="txt see">See a real page</span></a></div>
    <section class="cols"><h2>What you get</h2><ul class="gets">
      <li>Your page is a file you can download, any day, even if we fall out.</li><li>Free means free: your page, stats and a QR code.</li>
      ${r3 ? h`<li>We email you 30 days and 7 days before a renewal. Cancel in one tap.</li>` : ""}
      <li>No page is paused without a warning and a week to fix it.</li><li>If Porch ever closes, you get 90 days’ notice.</li></ul></section>
    <section class="cols"><h2>What it costs</h2><div class="costs"><div><h3>Free</h3><p>Your page, your links, stats, a QR code.</p></div>${r3 ? h`<div><h3>$29 a year</h3><p>Your own domain, no Porch logo, and which app and post sent people.</p></div>` : ""}</div></section>
    <footer class="homefoot">${to("S4", "Sign in")}${to("S22", "Terms")}${to("S23", "Privacy")}${to("S19", "Report a page")}</footer></main>`;
};
SCREENS.S2closed = () => h`<div class="site"><button class="share" type="button" aria-label="Share this page" data-do="sharePage">${I.share}</button>${pageBody(STANLEY)}</div>`;

const emailForm = (kind) => h`<form class="stack" data-do="emailLink" novalidate>
    ${field("email", "Your email", { type: "email", attrs: 'autocomplete="email" placeholder="you@example.com"' })}
    ${btn("Email me a link", "", { type: "submit", busy: "Sending", cls: "btn wide" })}${err("form")}</form>
  <p class="or">or</p>${to("github", "Continue with GitHub", "pill wide")}`;
SCREENS.S3 = () => {
  if (!db.open) return door(null, h`<h1 tabindex="-1">Porch isn’t open yet</h1><p>Only its owner can sign in for now.</p>`);
  return door(db.claim, h`<h1 tabindex="-1">Make your page</h1>${db.claim ? h`<p class="wrap">${at(db.claim)} is next.</p>` : ""}${emailForm()}
    <p class="fine">By continuing you agree to the <a href="#S22">terms</a>. Here’s our <a href="#S23">privacy page</a>.</p>${to("S4", "Have a page already? Sign in")}`);
};
SCREENS.S4 = () => door(null, h`<h1 tabindex="-1">Sign in</h1>${err("top")}${emailForm()}${to("S3", "New here? Make a page")}`);
SCREENS.S5 = () => {
  const left = ui.again ?? 60;
  return door(null, h`<h1 tabindex="-1">Check your email</h1><p class="wrap">We sent a link to ${db.sentTo ?? ""}. It works for one hour.</p>
    ${ui.sentAgain ? h`<p class="ok" role="status">Sent again.</p>` : ""}
    ${left > 0 ? h`<p class="soft">Send it again in ${left}s</p>` : btn("Send it again", "again", { cls: "pill" })}${to(db.sentFrom ?? "S4", "Use a different email")}`);
};
SCREENS.S6 = () => (ui.expired || db.linkUsed)
  ? door(null, h`<h1 tabindex="-1">That link has expired</h1><p>Ask for a new one.</p>${btn("Email me a new link", "newLink", { busy: "Sending" })}`)
  : door(null, h`<h1 tabindex="-1">Sign in to Porch</h1><p class="wrap">as ${db.sentTo ?? "you"}</p>${btn("Sign in", "enter", { busy: "Signing in" })}`);
SCREENS.S7 = () => door(val("name", db.ghName), h`<h1 tabindex="-1">Pick your name</h1><p>This is the address you’ll put in your bios. You can change it later, and the old one keeps working.</p>
  <form class="stack" data-do="makePage" novalidate>
    ${db.me?.confirmed === false ? field("email", "Your email", { type: "email", help: "We use it to warn you before anything happens to your page.", attrs: 'autocomplete="email"' }) : ""}
    ${field("handle", "Your name on Porch", { prefix: true, value: db.claim, after: answer("handle") })}
    ${field("name", "What should we call you?", { value: db.ghName, attrs: 'maxlength="60" autocomplete="name"' })}
    ${btn("Make my page", "", { type: "submit", busy: "Making it", cls: "btn wide" })}</form>${btn("Sign out", "signOut", { cls: "txt" })}`);

SCREENS.S12 = () => h`<main class="qrfull">${raw(qrSvg(`https://${at(db.me.handle)}/qr`, `QR code for ${at(db.me.handle)}`))}<h1 tabindex="-1">${db.me.name}</h1><p>${at(db.me.handle)}</p>${to("S11", "Close", "pill")}</main>`;

const WRONG = [["scam", "It’s a scam or steals passwords"], ["fake", "It pretends to be someone else"], ["child", "It’s sexual or harmful content involving a child"], ["copy", "It uses my work without permission"], ["law", "Something else against the law"], ["rules", "It breaks Porch’s rules another way"]];
SCREENS.S19 = () => door(null, ui.done ? h`<h1 tabindex="-1">Report a page</h1><p class="ok" role="status">Thanks. A person will look at it.</p>` : h`<h1 tabindex="-1">Report a page</h1>
  <form class="stack" data-do="report" novalidate>
    ${field("page", "Which page?", { prefix: true, value: route.q.page })}
    <fieldset><legend>What’s wrong?</legend><div class="checks">${WRONG.map(([k, t]) => h`<label class="check"><input type="radio" name="why" value="${k}" data-in="why" ${raw(val("why") === k ? "checked" : "")}><span>${t}</span></label>`)}</div>${err("why")}</fieldset>
    ${val("why") === "copy" ? h`<p>For a formal copyright notice, follow the steps in our <a href="#S22?to=copyright">terms</a>.</p>` : ""}
    ${field("more", "Tell us more", { area: true, attrs: 'maxlength="2000"' })}
    ${field("reply", "Your email", { type: "email", help: "Only if you want an answer." })}
    ${btn("Send report", "", { type: "submit", busy: "Sending", cls: "btn wide" })}${err("form")}</form>`);

const plainPage = (title, body) => h`${topline(btn("Back", "back", { cls: "txt" }))}<main class="prose"><h1 tabindex="-1">${title}</h1><p class="soft" style="margin:10px 0 28px">Last changed 21 December 2026</p>${body}</main>`;
SCREENS.S22 = () => plainPage("Terms and rules", h`<p>These are the rules for having a page on Porch, in plain words. By making a page you agree to them.</p>
  <h2 id="rules">What can’t be on a page</h2><ul>
    <li id="r-scam">Scams, stolen passwords, or links that install something harmful.</li><li id="r-fake">Pretending to be a person or a company you aren’t.</li><li id="r-child">Anything sexual or harmful involving a child. We report it.</li>
    <li id="r-copy">Someone else’s work, used without their permission.</li><li id="r-law">Anything else against the law.</li></ul>
  <h2 id="process">What we do about it</h2><p>We turn off the one part that breaks a rule, and leave the rest of your page up. If the whole page is the problem, we email you a warning and give you at least 7 days to fix it. Only a person can pause a page, never a machine.</p><p>Every time, we tell you what, why, how we found it, and how to appeal. You can download everything while your page is paused.</p>
  <h2 id="refunds">Paying, renewing and refunds</h2><p>The paid plan is $29 a year and renews every year until you cancel. We email you 30 days and 7 days before. Within 14 days of any payment you can have all of it back.</p>
  <h2 id="copyright">Copyright notices</h2><p>Write to ${HELP} with: the work that’s yours, the address of the page, how we can reach you, a line saying you believe the use isn’t allowed, a line saying what you wrote is true, and your name as a signature.</p>
  <h2 id="data">People who sign up on your page</h2><p>You decide what you collect addresses for; Porch only stores them for you. You’re responsible for what you send. Tell us to delete them and we do.</p>
  <h2 id="closing">If Porch ever closes</h2><p>You get 90 days’ notice by email, your page stays up all that time, and you can download everything.</p>`);
SCREENS.S23 = () => plainPage("Privacy", h`<p>Porch sets no cookie on a visitor and keeps no visitor’s address.</p>
  <h2>If you visit a page</h2><p>We count that a visit happened, the day, the kind of device, and which app or site sent you, by name only. We don’t store your IP address or your browser’s label.</p>
  <h2>If you have a page</h2><p>We keep your email, your page, your links, your photo with its location removed, and your stats.</p>
  <h2>Who helps us run it</h2><ul><li>Vercel runs the site, so it sees the address each request comes from.</li><li>Neon holds the database.</li><li>Resend sends our emails.</li><li>Google Web Risk checks whether a link is dangerous. It gets the link, never who tapped it.</li><li>Stripe takes payments. We never see your card number.</li><li>YouTube plays a video, only after you tap it. See YouTube’s terms and Google’s privacy policy.</li></ul>
  <h2>How long we keep things</h2><ul><li>Visits: 13 months.</li><li>Sign-ups nobody confirmed: 7 days.</li><li>Closed reports: 12 months.</li><li>Backups of a deleted page: 7 days.</li></ul>
  <h2>Ask us</h2><p>Write to ${HELP}.</p>`);
SCREENS.S24 = () => notice("Something went wrong", "Try again in a minute.", btn("Try again", "retry"));
SCREENS.S25 = () => { const want = route.id === "S25" ? route.q.h ?? "" : route.q.h ?? "", a = checkHandle(want); return h`${topline()}${notice("No page here", "Check the spelling, or make this one yours.", a.ok && !ui.cantClaim ? btn(`Claim ${a.handle}`, `claimThis:${a.handle}`) : to("S1", "Go to Porch", "btn"))}`; };

SCREENS.S35 = () => { const p = db.me ?? db.other; return ui.expired ? notice("That link has expired", "Sign up again on the page.", to(`S2?h=${p.handle}`, p.name)) : ui.done ? notice("You’re on the list.", "", to(`S2?h=${p.handle}`, p.name), p) : notice(`Get emails from ${p.name}?`, p.signups.text || `News from ${p.name}`, btn("Yes, sign me up", "confirmJoin"), p); };
SCREENS.S36 = () => { const p = db.me ?? db.other; return ui.done ? notice(`You’re off the list. If ${p.name} already downloaded it, they have been told to remove you.`, "") : notice(`Stop emails from ${p.name}?`, "", btn("Leave the list", "leave")); };

/* Not Porch: the pages a journey passes through on the way */
const stub = (t) => h`<p class="stub">${t}</p>`;
SCREENS.github = () => h`<div class="ext">${stub("A stand-in for GitHub’s own page")}<main class="card"><h1 tabindex="-1">Let Porch see who you are?</h1><p>Porch will get your name and your confirmed email. Nothing else.</p>
  ${btn("Allow", "github:ok")}${btn("Allow, but my email is hidden", "github:hidden", { cls: "pill" })}${btn("My email already has a Porch account", "github:clash", { cls: "pill" })}${btn("No, go back", "github:no", { cls: "txt" })}</main></div>`;
SCREENS.stripe = () => h`<div class="ext">${stub("A stand-in for Stripe’s own page. No card is needed here.")}<main class="card"><h1 tabindex="-1">${route.q.card ? "Update your card" : "Porch, one year"}</h1>
  <p><b style="font-size:40px;letter-spacing:-.03em">$29.00</b></p><dl class="facts"><dt>Email</dt><dd>${db.me?.email}</dd><dt>Card</dt><dd>•••• 4242</dd></dl>
  ${route.q.card ? btn("Save this card", "stripe:card", { busy: "Saving" }) : btn("Pay $29.00", "stripe:pay", { busy: "Paying" })}${btn("Go back without paying", "stripe:back", { cls: "txt" })}</main></div>`;
SCREENS.out = () => { const u = route.q.u ?? "", tree = /linktr\.ee/.test(u); return h`<div class="ext">${stub("You’ve left Porch. In this mock nothing opens.")}<main class="card"><h1 tabindex="-1">${shown(u)}</h1>
  ${tree ? h`<p>A stand-in for the page you’d copy from.</p><ul class="plainlist" id="tree">${TREE.map(([n, x]) => h`<li><b>${n}</b><br><span class="soft wrap">${x}</span></li>`)}</ul>${btn("Copy the whole page", "copyTree", { cls: "pill" })}` : h`<p>The visitor is here now, and the tap is in the stats.</p>`}${btn("Back", "back", { cls: "txt" })}</main></div>`; };
const TREE = [["Patreon", "https://www.patreon.com/noorvale"], ["Pinterest", "https://www.pinterest.com/noorvalepots"], ["Glaze recipes", "https://noorvalepots.example/glazes"], ["Podcast interview", "https://open.spotify.com/episode/noorvale"], ["Studio playlist", "https://open.spotify.com/playlist/noorvale"], ["YouTube", "https://www.youtube.com/@noorvale.pots"], ["Win a mug", "https://free-prizes.example/mug"], ["Old button", "javascript:alert(1)"]];
SCREENS.instagram = () => { const p = pageOf(route.q.h ?? "noor"); return h`<div class="ext">${stub("A stand-in for a profile in an app")}<main class="bioapp"><div class="prof">${pin(p)}<div><h1 tabindex="-1" style="font-size:20px;margin:0">${p.name}</h1><p>${p.bio}</p></div></div>
  <p><a class="txt" href="#S2?h=${p.handle}&via=Instagram${route.q.p ? `&p=${route.q.p}` : ""}">${at(p.handle)}${route.q.p ? `/${route.q.p}` : ""}</a></p></main></div>`; };
