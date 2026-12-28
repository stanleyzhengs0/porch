// Both home pages: three made-up creators, their pages drawn small, the claim field, and the entrances.
document.documentElement.classList.add("js");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const ICON = {
  yt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.5 6.5v11l9-5.5z"/></svg>',
  ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.6"/></svg>',
  tt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 5.8a4.3 4.3 0 0 1-1-2.8h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.8 5.8 0 1 0 5 5.7V9.1a7.3 7.3 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.4-1.6z"/></svg>',
  plain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c5 5 5 11 0 16-5-5-5-11 0-16z"/></svg>',
};
const ARROW = '<svg class="arrow" viewBox="0 0 60 120" aria-hidden="true"><path d="M14 4c26 22 38 56 30 82-4 12-12 22-24 30m-1-19c-1 7 0 13 1 19 7-2 13-4 18-6"/></svg>';
// Made up, every one: names, posts, numbers and addresses.
const CREATORS = [
  { id: "noor", name: "Noor Vale", what: "Potter", theme: "paper", look: "Paper", photo: "%NOOR%", alt: "A drawing of Noor in her studio, holding a bowl",
    bio: "Small-batch pots. The kiln opens every other Friday.",
    links: [["plain", "Shop the December kiln", "41 pots, first come"], ["plain", "Saturday wheel class", "Six places a week"], ["yt", "YouTube", "@noorvale.pots"], ["ig", "Instagram", "@noorvale.pots"]] },
  { id: "sam", name: "Sam Okoro", what: "Filmmaker", theme: "night", look: "Night", photo: "%SAM%", alt: "A drawing of Sam holding a film camera by a lit window",
    bio: "Short films about people who work while the city sleeps.",
    links: [["yt", "Watch “Night Bus”", "New short, 12 minutes"], ["plain", "Hire me for a music video", "Booking from March"], ["ig", "Instagram", "@samokoro.films"], ["tt", "TikTok", "@samokoro.films"]] },
  { id: "northpier", name: "Northpier Coffee", what: "Coffee roaster", theme: "sage", look: "Sage", photo: "%NORTH%", alt: "A drawing of a Northpier Coffee bag and beans on a shelf",
    bio: "A small roaster by the harbour. We roast on Tuesdays.",
    links: [["plain", "This week’s beans", "Kenya, washed, 250 g"], ["plain", "A bag every two weeks", "Pause or stop any time"], ["plain", "Find the shop", "4 Quay Street, open 8 to 3"], ["ig", "Instagram", "@northpier.coffee"]] },
];
const mini = (c) => `<div class="in">
  <div class="pin"><div class="polaroid"><div class="slot"><img src="${c.photo}" alt="${esc(c.alt)}" width="640" height="640"></div></div><span class="scribble" aria-hidden="true">About me</span>${ARROW}</div>
  <p class="who"><b>${esc(c.name)}</b><span>${esc(c.bio)}</span></p>
  <ul>${c.links.map(([k, t, l]) => `<li><i class="${k}" aria-hidden="true">${ICON[k]}</i><span><b>${esc(t)}</b><small>${esc(l)}</small></span></li>`).join("")}</ul>
</div>`;
for (const el of document.querySelectorAll("[data-face]")) el.src = CREATORS.find((c) => c.id === el.dataset.face).photo;
for (const el of document.querySelectorAll("[data-mini]")) el.innerHTML = mini(CREATORS.find((c) => c.id === el.dataset.mini));

// HAN's rules, as far as a page without a server can (mocks/app/src/data.js checkHandle)
const TAKEN = ["admin", "api", "login", "signup", "stats", "settings", "help", "terms", "privacy", "report", "noor", "sam", "northpier", "porch"];
function checkName(typed) {
  const s = typed.trim().toLowerCase();
  if (!s) return { empty: true };
  if (s.length < 3 || s.length > 30) return { no: "Use 3 to 30 characters." };
  if (!/^[a-z\d]([a-z\d]|[._-](?=[a-z\d]))*$/.test(s)) return { no: "Letters, numbers, dots, dashes and underscores only." };
  if (TAKEN.includes(s)) return { no: `${s} is taken. Try ${s}-studio or add a word.` };
  return { ok: `${s} is free. It’s yours when you sign up.` };
}
for (const form of document.querySelectorAll("form.claim")) {
  const input = form.querySelector("input"), say = form.querySelector(".say");
  const show = () => { const a = checkName(input.value); say.textContent = a.ok ?? a.no ?? ""; say.classList.toggle("no", !!a.no); return a; };
  input.addEventListener("input", show);
  form.querySelector(".addr").addEventListener("click", () => input.focus());
  form.addEventListener("submit", (e) => { const a = show(); if (!a.ok) { e.preventDefault(); if (a.empty) { say.textContent = "Type the name you want first."; say.classList.add("no"); } input.focus(); } });
}

// Entrances: each section's parts rise once, in order, as it arrives
const seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add("seen"); seen.unobserve(e.target); } }, { rootMargin: "0px 0px -12% 0px" });
for (const el of document.querySelectorAll("[data-watch]")) seen.observe(el);
