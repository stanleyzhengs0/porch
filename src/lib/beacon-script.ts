// The page's beacon, inlined into its HTML so it runs as the page arrives: waiting for React to load lost the views and
// clicks of anyone who tapped a link within the first second, which on an in-app browser over cellular is most visitors.
// touch: iPadOS Safari says "Macintosh"; a Mac with a touch screen is an iPad.
// page: whose page this is (STAT-1), from the script's own data-page; without one the hit is the operator's.
export const beaconScript = `(() => {
  const { page } = (document.currentScript || { dataset: {} }).dataset;
  const send = (b) => navigator.sendBeacon("/api/hit", new Blob([JSON.stringify({ ...b, page, ref: document.referrer, touch: navigator.maxTouchPoints > 1 })], { type: "application/json" }));
  // #13: a scan of /qr's code; only the marker then leaves the address bar (utm_* and the hash stay), so a share onward or a reload isn't another scan.
  const q = new URLSearchParams(location.search), qr = q.has("qr");
  if (qr) { q.delete("qr"); history.replaceState(history.state, "", location.pathname + (String(q) && "?" + q) + location.hash); }
  send({ kind: "view", qr });
  const click = (e) => {
    if (e.type === "auxclick" && e.button !== 1) return; // a right-click is "copy link", not a visit
    const a = e.target.closest && e.target.closest("a[data-link]");
    if (a) send({ kind: "click", link: a.dataset.link });
  };
  document.addEventListener("click", click, true);
  document.addEventListener("auxclick", click, true);
})()`;
