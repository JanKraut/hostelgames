// Tests for the path prefix in the built HTML (lib/urls.js, used by astro/middleware.js), without a browser.
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { test } from "node:test";
import { prefixUrl, prefixUrls } from "../lib/urls.js";

const P = "/hostelgames/jule/";

test("root-relative addresses get the prefix, others stay", () => {
  assert.equal(prefixUrl("/de/", P), "/hostelgames/jule/de/");
  assert.equal(prefixUrl("/", P), "/hostelgames/jule/");
  assert.equal(prefixUrl("/assets/core/core.css?v=abc", P), "/hostelgames/jule/assets/core/core.css?v=abc");
  assert.equal(prefixUrl("/de/#faq", P), "/hostelgames/jule/de/#faq");
  for (const url of ["https://hostelgames.com/", "mailto:info@example.com", "//cdn.example.com/x.js", "#faq", "?q=1", "strategy/", "data:image/svg+xml,%3Csvg%3E"]) {
    assert.equal(prefixUrl(url, P), url, url);
  }
});

test("every address attribute, nothing else", () => {
  const html = '<a href="/de/" data-href="/de/">x</a><img src="/a.png" srcset="/a.png 1x, /a@2x.png 2x" alt="/a"><link rel="icon" href=\'/favicon.ico\'><form action=/send>';
  assert.equal(
    prefixUrls(html, P),
    '<a href="/hostelgames/jule/de/" data-href="/de/">x</a><img src="/hostelgames/jule/a.png" srcset="/hostelgames/jule/a.png 1x, /hostelgames/jule/a@2x.png 2x" alt="/a"><link rel="icon" href=\'/hostelgames/jule/favicon.ico\'><form action=/hostelgames/jule/send>',
  );
  assert.equal(prefixUrls('<meta http-equiv="refresh" content="0; url=/de/">', P), '<meta http-equiv="refresh" content="0; url=/hostelgames/jule/de/">');
  assert.equal(prefixUrls('<meta property="og:url" content="/de/">', P), '<meta property="og:url" content="/de/">');
});

test("content of script, style, textarea, title and comments stays as written", () => {
  const html = '<script>location.href = "/de/"; if (a<b) x("<a href=\\"/x\\">")</script><style>a[href="/de/"]{}</style><textarea><a href="/x"></textarea><title>/de/</title><!-- <a href="/x"> --><a href="/y">';
  const out = prefixUrls(html, P);
  assert.ok(out.startsWith('<script>location.href = "/de/"; if (a<b) x("<a href=\\"/x\\">")</script><style>a[href="/de/"]{}</style><textarea><a href="/x"></textarea><title>/de/</title><!-- <a href="/x"> -->'));
  assert.ok(out.endsWith('<a href="/hostelgames/jule/y">'));
  // Upper-case end tags still end the raw text.
  assert.equal(prefixUrls('<SCRIPT>"/x"</SCRIPT><a href="/y">', P), '<SCRIPT>"/x"</SCRIPT><a href="/hostelgames/jule/y">');
});

test("a site at the root changes nothing", () => {
  const html = '<a href="/de/">x</a>';
  assert.equal(prefixUrls(html, "/"), html);
  assert.equal(prefixUrls(html, undefined), html);
});

test("query and fragment stay as written, an empty address stays empty", () => {
  assert.equal(prefixUrl("/share/?u=https://hostelgames.com/de/", P), "/hostelgames/jule/share/?u=https://hostelgames.com/de/");
  assert.equal(prefixUrl("/de/#a//b", P), "/hostelgames/jule/de/#a//b");
  assert.equal(prefixUrl("/?x=1", P), "/hostelgames/jule/?x=1");
  assert.equal(prefixUrl("./a/../b?x=//y", P), "b?x=//y");
  assert.equal(prefixUrl("", P), "");
  assert.equal(prefixUrls('<a href="">self</a>', P), '<a href="">self</a>');
});

test("text that changes length in lower case does not move the end of a script", () => {
  const html = `<p>${"İ".repeat(40)}</p><script>"/x"</script><a href="/y">`;
  assert.equal(prefixUrls(html, P), `<p>${"İ".repeat(40)}</p><script>"/x"</script><a href="/hostelgames/jule/y">`);
});
