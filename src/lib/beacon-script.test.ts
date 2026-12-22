import { test } from "node:test";
import assert from "node:assert/strict";
import { beaconScript } from "./beacon-script.ts";

// The script run against a stand-in page at `href`: the address it leaves in the bar (undefined: left alone).
function addressAfter(href: string) {
  let replaced: string | undefined;
  const page = {
    location: new URL(href),
    history: { state: null, replaceState: (_s: unknown, _t: string, url: string) => (replaced = url) },
    navigator: { sendBeacon: () => true, maxTouchPoints: 0 },
    document: { referrer: "", addEventListener: () => {} },
    Blob: class {},
  };
  new Function(...Object.keys(page), beaconScript)(...Object.values(page));
  return replaced;
}

test("a scan's marker leaves the address bar; every other parameter and the hash stay", () => {
  assert.equal(addressAfter("http://localhost/?qr"), "/");
  assert.equal(addressAfter("http://localhost/?qr&utm_source=bio#links"), "/?utm_source=bio#links");
  assert.equal(addressAfter("http://localhost/?utm_source=bio&qr=1&utm_medium=card"), "/?utm_source=bio&utm_medium=card");
  assert.equal(addressAfter("http://localhost/?utm_source=bio"), undefined);
});
