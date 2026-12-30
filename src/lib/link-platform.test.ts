// R2.10 (#69), EDIT-7: pasting an address names the platform, by its host alone.
// platformOf(address) in src/lib/link-address.ts takes what linkAddress returned and gives the platform's key, as links.platform and
// src/components/marks.tsx have it, or undefined for the plain mark. The twelve and their keys are the mock's (mocks/app/src/data.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { linkAddress, platformOf } from "./link-address.ts";

function pasted(typed: string) {
  const address = linkAddress(typed);
  assert.ok(address, `${typed} is refused`);
  return platformOf(address);
}

const platforms: Record<string, string[]> = {
  youtube: ["https://www.youtube.com/@maya.clay", "https://youtube.com/watch?v=1", "https://m.youtube.com/@maya.clay", "https://youtu.be/abc", "youtube.com/@maya.clay", "HTTPS://WWW.YouTube.COM/@maya.clay"],
  tiktok: ["https://www.tiktok.com/@maya.clay", "https://vm.tiktok.com/abc/"],
  instagram: ["https://www.instagram.com/maya.clay/", "instagram.com/maya.clay"],
  x: ["https://x.com/mayaclay", "https://twitter.com/mayaclay", "https://mobile.twitter.com/mayaclay"],
  threads: ["https://www.threads.net/@maya.clay", "https://www.threads.com/@maya.clay"],
  facebook: ["https://www.facebook.com/mayaclay", "https://m.facebook.com/mayaclay"],
  linkedin: ["https://www.linkedin.com/in/mayaclay", "https://uk.linkedin.com/in/mayaclay"],
  pinterest: ["https://www.pinterest.com/mayaclay/"],
  spotify: ["https://open.spotify.com/artist/1"],
  twitch: ["https://www.twitch.tv/mayaclay"],
  github: ["https://github.com/mayaclay"],
  patreon: ["https://www.patreon.com/mayaclay"],
};

for (const [platform, addresses] of Object.entries(platforms))
  for (const typed of addresses) test(`EDIT-7: ${typed} is ${platform}`, () => assert.equal(pasted(typed), platform));

const hosts = ["youtube.com", "youtu.be", "tiktok.com", "instagram.com", "x.com", "twitter.com", "threads.net", "threads.com", "facebook.com", "linkedin.com", "pinterest.com", "spotify.com", "twitch.tv", "github.com", "patreon.com"];
const plain = [
  ...hosts.flatMap((host) => [`https://${host}.evil.test/`, `https://www.${host}.evil.test/`, `https://evil-${host}/`, `https://evil${host}/`, `https://${host.replace(".", "-")}.test/`, `https://evil.test/${host}`]),
  "https://evil.test/?to=https://www.youtube.com/", "https://evil.test/#youtube.com", "https://youtube.evil.test/",
  "https://y\u043eutube.com/", // a Cyrillic o
  "https://www.netflix.com/", "https://www.dropbox.com/", // they end in "x.com"
  "https://example.com/", "mailto:maya@youtube.com", "tel:+15555550100",
];

for (const typed of plain) test(`EDIT-7: ${JSON.stringify(typed)} gets the plain mark`, () => assert.equal(pasted(typed), undefined));
