// R2.10 (#69), URL-1: a link's address is https, http, mailto or tel, public, with no username or password.
// linkAddress(typed) in src/lib/link-address.ts: the address to save and to show, or undefined for one no link may have.
// It is the one check, used when saving and when showing, so what it returns passes it again unchanged. It asks no network and no database.
import { test } from "node:test";
import assert from "node:assert/strict";
import { linkAddress } from "./link-address.ts";

const refused: [what: string, typed: string[]][] = [
  ["javascript:", ["javascript:alert(1)", "javascript:80", "javascript://example.com/%0aalert(1)", "javascript:alert(1)//example.com", " javascript:alert(1)", "\u0001javascript:alert(1)"]],
  ["javascript: in disguise", ["JaVa\tscript:alert(1)", "JaVaScRiPt:alert(1)", "java\nscript:alert(1)", "java\r\nscript:alert(1)", "javascript\t:alert(1)"]],
  ["data:", ["data:text/html,<script>alert(1)</script>", "DATA:text/html;base64,PHNjcmlwdD4="]],
  ["file:", ["file:///etc/passwd", "file://example.com/share"]],
  ["vbscript:", ["vbscript:msgbox(1)", "VbScript:msgbox(1)"]],
  ["intent:", ["intent://scan/#Intent;scheme=zxing;end", "intent:#Intent;end"]],
  ["another kind", ["ftp://example.com/", "blob:https://example.com/1", "view-source:https://example.com/", "ws://example.com/"]],
  ["//host", ["//example.com", "//example.com/page", "\\\\example.com", "/\\example.com"]],

  ["localhost", ["http://localhost/", "https://localhost:3000/", "http://LOCALHOST/", "http://localhost./", "http://shop.localhost/", "http://loc%61lhost/", "http://\uff4cocalhost/", "http:localhost", "http:\\\\localhost\\", "localhost", "localhost:3000"]],
  ["a name only its own network knows", ["http://printer.local/", "http://printer.local./", "http://wiki.internal/", "http://intranet/"]],
  ["loopback", ["http://127.0.0.1/", "http://127.255.255.254/", "http://127.0.0.1./", "127.0.0.1", "127.0.0.1:3000/page"]],
  ["loopback in another notation", ["http://127.1/", "http://2130706433/", "http://0x7f000001/", "http://0x7f.0.0.1/", "http://0177.0.0.1/", "http://017700000001/", "http://%31%32%37.0.0.1/", "http://\uff11\uff12\uff17.0.0.1/", "http://127\u30020\u30020\u30021/", "2130706433"]],
  ["0.0.0.0", ["http://0.0.0.0/", "http://0/"]],
  ["private 10.x", ["http://10.0.0.1/", "http://10.255.255.255/", "http://0xa.0.0.1/", "http://012.0.0.1/", "http://167772161/", "http://10.1/"]],
  ["private 172.16 to 172.31", ["http://172.16.0.1/", "http://172.31.255.255/", "http://2886729729/", "http://0xac.0x10.0.1/"]],
  ["private 192.168.x", ["http://192.168.0.1/", "http://192.168.255.255/", "http://3232235521/", "http://0xc0a80001/", "http://192.168.1/", "192.168.0.1/admin"]],
  ["a carrier's own 100.64.x", ["http://100.64.0.1/", "http://100.127.255.255/"]],
  ["link-local 169.254.x", ["http://169.254.169.254/latest/meta-data/", "http://2852039166/", "http://0xa9fea9fe/", "http://0251.0376.0251.0376/"]],
  ["IPv6 loopback and unspecified", ["http://[::1]/", "http://[0:0:0:0:0:0:0:1]/", "http://[0000::0001]:3000/", "http://[::]/", "[::1]"]],
  ["IPv6 link-local", ["http://[fe80::1]/", "http://[FE80::1]/", "http://[febf::1]/", "http://[fe80::1%25en0]/"]],
  ["IPv6 private", ["http://[fc00::1]/", "http://[fd12:3456:789a::1]/"]],
  ["a private IPv4 address inside an IPv6 one", ["http://[::ffff:127.0.0.1]/", "http://[::ffff:7f00:1]/", "http://[::ffff:192.168.0.1]/", "http://[0:0:0:0:0:ffff:a00:1]/", "http://[::ffff:169.254.169.254]/", "http://[::127.0.0.1]/", "http://[64:ff9b::10.0.0.1]/", "http://[2002:7f00:1::]/"]],

  ["user@host", ["https://maya@example.com/", "https://maya:secret@example.com/", "https://:secret@example.com/", "https://example.com@evil.test/", "http:maya@example.com", "maya:secret@example.com"]],
  ["no address at all", ["", "   ", "hello", "hello there", "https://", "/page"]],
];

for (const [what, all] of refused)
  for (const typed of all)
    test(`URL-1: ${what} is refused: ${JSON.stringify(typed)}`, () => assert.equal(linkAddress(typed), undefined));

// Compared as addresses: "https://example.com" and "https://example.com/" are one.
const allowed: [what: string, typed: string, address: string][] = [
  ["https", "https://example.com/page?a=1#b", "https://example.com/page?a=1#b"],
  ["http stays http", "http://example.com/", "http://example.com/"],
  ["mailto", "mailto:maya@example.com", "mailto:maya@example.com"],
  ["tel", "tel:+15555550100", "tel:+15555550100"],
  ["capitals in the kind and host", "HTTPS://Example.COM/Page", "https://example.com/Page"],
  ["spaces around it", "  https://example.com/  ", "https://example.com/"],
  ["a port", "https://example.com:8443/", "https://example.com:8443/"],
  ["an @ in the path", "https://example.com/@maya.clay", "https://example.com/@maya.clay"],
  ["an @ after the ?", "https://example.com/?to=maya@example.com", "https://example.com/?to=maya@example.com"],
  ["another address after the ?", "https://example.com/?next=http://localhost/", "https://example.com/?next=http://localhost/"],
  ["a host with an accent", "https://m\u00fcnchen.example/", "https://m\u00fcnchen.example/"],
  ["a host that only starts like a private one", "https://10.example.com/", "https://10.example.com/"],
  ["a host that only starts like localhost", "https://localhost.example.com/", "https://localhost.example.com/"],
  ["a host that only starts like a private IPv6 one", "https://fd12.example.com/", "https://fd12.example.com/"],
  ["a public number", "http://8.8.8.8/", "http://8.8.8.8/"],
  ["just below 172.16", "http://172.15.255.255/", "http://172.15.255.255/"],
  ["just above 172.31", "http://172.32.0.1/", "http://172.32.0.1/"],
  ["just beside 192.168", "http://192.167.0.1/", "http://192.167.0.1/"],
  ["a bare host and path", "example.com/page?a=1", "https://example.com/page?a=1"],
  ["a bare www host", "www.example.com", "https://www.example.com"],
];

for (const [what, typed, address] of allowed)
  test(`URL-1: ${what} is allowed: ${JSON.stringify(typed)}`, () => {
    const saved = linkAddress(typed);
    assert.ok(saved, "refused");
    assert.equal(new URL(saved).href, new URL(address).href);
    assert.equal(linkAddress(saved), saved, "what was saved doesn't show as it is");
  });

test("URL-1: bare example.com becomes https://example.com", () => assert.match(linkAddress("example.com") ?? "refused", /^https:\/\/example\.com\/?$/));

// Refused, or taken for the email address it is; never a web address with a username in it.
test("URL-1: a bare maya@example.com is never a web address", () => {
  const saved = linkAddress("maya@example.com");
  assert.ok(saved === undefined || saved === "mailto:maya@example.com", saved);
});
