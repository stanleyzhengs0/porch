// R2.10 QA (#69): what link-address.test.ts leaves open. A phone number is never a website, one answer in every browser, what people paste
// from chats and contact apps, and each range and private name the check lists.
import { test } from "node:test";
import assert from "node:assert/strict";
import { linkAddress, platformOf } from "./link-address.ts";

const refused: Record<string, string[]> = {
  "a bare number, which the URL parser reads as an IPv4 address": ["2125551234", "2025550100", "0612345677", "12.50", "1.2.3", "0x7f.1", "2125551234/page", "2125551234:80"],
  // Chrome turns the space into %20 and accepts the host; Node refuses it
  "a host with a space or a % in it": ["Check out example.com", "my shop.com", "https://check%20out%20example.com/", "https://my%20shop.com/"],
  "punctuation copied with the address": ["\u201cexample.com\u201d", "\u2018example.com\u2019", "example.com\u201d", "https://example.com\u201d/", "\u00abexample.com\u00bb", "(example.com", "example.com)", "hello,world.com", "example.com,", "<https://example.com>"],
  "a bad mailto:": ["mailto:", "mailto:maya", "mailto:@example.com", "mailto:maya@", "mailto:maya@localhost", "mailto:maya@127.0.0.1", "mailto:maya@printer.local", "mailto:?subject=Hi"],
  "a bad tel:": ["tel:", "tel:hello", "tel:javascript:alert(1)", "tel:#", "tel:+", "tel:<1>"],
  "a host that ends in two dots": ["example.com..", "https://example.com../", "2125551234..", "12.50.."],
  "quotes around an email address, and other languages' quotes": ["\u201cmaya@example.com\u201d", "maya@example.com\u201d", "mailto:\u201cmaya@example.com\u201d", "\u300cexample.com\u300d", "\u300aexample.com\u300b", "\u2039example.com\u203a", "\u2022example.com"],
  "two phone numbers in one, longer than any number (E.164: 15 digits)": ["tel:2125551234 / 2125555678", "tel:+1234567890123456"],
  "a private name": ["lan", "home", "corp", "intranet", "private", "localdomain", "home.arpa", "internal", "local"].flatMap((end) => [`http://box.${end}/`, `http://box.${end}./`]),
  "IPv4 no website has": ["100.100.0.1", "172.20.0.1", "172.29.0.1", "192.0.0.1", "192.0.2.1", "198.18.0.1", "198.19.255.255", "198.51.100.1", "203.0.113.1", "224.0.0.1", "239.1.1.1", "240.0.0.1", "255.255.255.255"].map((ip) => `http://${ip}/`),
  "IPv6 no website has": ["2001::1", "2001:10::1", "2001:2::1", "2001:db8::1", "2002::1", "3fff::1", "3fff:fff::1", "4000::1", "8000::1", "ff02::1", "100::1"].map((ip) => `http://[${ip}]/`),
};
for (const [what, all] of Object.entries(refused)) for (const typed of all) test(`URL-1: ${what} is refused: ${JSON.stringify(typed)}`, () => assert.equal(linkAddress(typed), undefined));

const saved: [typed: string, address: string][] = [
  // cleaned, not as typed
  ["HTTPS://Example.COM/a b", "https://example.com/a%20b"], ["https://exa\tmple.com/", "https://example.com/"], ["http:example.com", "http://example.com/"],
  ["example.com:8443", "https://example.com:8443/"], ["8.8.8.8", "https://8.8.8.8/"], ["8.8.8.8/dns", "https://8.8.8.8/dns"], ["my_shop.example.com", "https://my_shop.example.com/"],
  ["maya@example.com", "mailto:maya@example.com"], ["mailto:maya@example.com?subject=Hi%20there", "mailto:maya@example.com?subject=Hi%20there"],
  // the dot that ends a sentence
  ["example.com.", "https://example.com/"], ["https://www.youtube.com./@maya", "https://www.youtube.com/@maya"], ["maya@example.com.", "mailto:maya@example.com"],
  // characters nobody sees, from contact apps and chats
  ["\u200bhttps://example.com/", "https://example.com/"], ["\u200ehttps://example.com/page\u200e", "https://example.com/page"], ["\u202atel:+15555550100\u202c", "tel:+15555550100"],
  // phone numbers as people write them
  ["tel:+49 30/123456", "tel:+4930123456"], ["tel: +1 (555) 555-0100", "tel:+1(555)555-0100"], ["tel:+33\u00a01\u00a023\u00a045\u00a067\u00a089", "tel:+33123456789"], ["tel:555\u2011555\u20110100", "tel:555-555-0100"], ["tel:+15555550100;ext=12", "tel:+15555550100;ext=12"], ["tel:+123456789012345;ext=1234", "tel:+123456789012345;ext=1234"], ["tel:+49 (0) 30 / 1234", "tel:+49(0)301234"],
  ["http://[2606:4700:4700::1111]/", "http://[2606:4700:4700::1111]/"],
];
for (const [typed, address] of saved) test(`URL-1: ${JSON.stringify(typed)} is saved as ${address}`, () => {
  assert.equal(linkAddress(typed), address);
  assert.equal(linkAddress(address), address, "what was saved doesn't show as it is");
});

test("URL-1: a very long paste is answered at once", () => {
  const started = performance.now();
  for (const s of [" ", "1", "a.", "\u200b", "%", "tel:1 ", "a@", "\u201c"]) linkAddress(`x${s.repeat(200_000)}x`);
  assert.ok(performance.now() - started < 2000);
});

const short: Record<string, string> = { "https://pin.it/abc": "pinterest", "https://spotify.link/abc": "spotify", "https://lnkd.in/abc": "linkedin", "https://fb.me/maya": "facebook", "https://fb.watch/abc/": "facebook", "https://www.youtube.com./@maya": "youtube" };
for (const [typed, platform] of Object.entries(short)) test(`EDIT-7: ${typed}, as its Share button gives it, is ${platform}`, () => assert.equal(platformOf(linkAddress(typed)!), platform));
for (const typed of ["https://pin.it.evil.test/", "https://evilpin.it/", "https://notfb.me/"]) test(`EDIT-7: ${typed} gets the plain mark`, () => assert.equal(platformOf(linkAddress(typed)!), undefined));
