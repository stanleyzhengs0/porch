// R2.6 (#65): the address a person types, the network the limiter counts, and the PORCH_OPEN switch.
import { test } from "node:test";
import assert from "node:assert/strict";
import { emailAddress, network, signUpOpen } from "./signin.ts";

test("an address is trimmed and lowercased; what isn't one is refused", () => {
  assert.equal(emailAddress("  Maya.Clay+x@Example.COM "), "maya.clay+x@example.com");
  assert.equal(emailAddress("maya\uFF20example.com"), "maya@example.com"); // a full-width @
  for (const bad of [undefined, "", "maya", "maya@", "@example.com", "maya@example", "a@b@c.com", "a b@c.com", "a,b@c.com", "a@c.com,d@e.com", '"a"@c.com', "<a@c.com>", "a@c.com\nbcc:x@y.com", "a@.com", `${"a".repeat(250)}@c.com`])
    assert.equal(emailAddress(bad), undefined, JSON.stringify(bad));
});

test("the network is Vercel's header, never one a visitor can write, and an IPv6 one is its /64", () => {
  const from = (ip: string, vercel = true) => network(new Headers({ "x-vercel-forwarded-for": ip, "x-forwarded-for": "6.6.6.6", "x-real-ip": "6.6.6.6" }), vercel);
  assert.equal(from("192.0.2.1"), "192.0.2.1");
  assert.equal(from("::ffff:192.0.2.1"), "192.0.2.1");
  for (const ip of ["2001:db8:1:2::1", "2001:0DB8:0001:0002:ffff:1:2:3", "2001:db8:1:2:a::"]) assert.equal(from(ip), "2001:db8:1:2::/64", ip);
  assert.equal(from("2001:db8::1"), "2001:db8:0:0::/64");
  assert.notEqual(from("2001:db8:1:3::1"), from("2001:db8:1:2::1"));
  assert.equal(from("192.0.2.1", false), "unknown");
  assert.equal(network(new Headers({ "x-forwarded-for": "6.6.6.6" }), true), "unknown");
});

test("sign-up is open only when PORCH_OPEN is 1", () => {
  const was = process.env.PORCH_OPEN;
  try {
    for (const [v, open] of [["1", true], ["0", false], ["", false], ["false", false]] as const) { process.env.PORCH_OPEN = v; assert.equal(signUpOpen(), open, v); }
    delete process.env.PORCH_OPEN;
    assert.equal(signUpOpen(), false);
  } finally { if (was === undefined) delete process.env.PORCH_OPEN; else process.env.PORCH_OPEN = was; }
});
