// Tests for addresses with the path prefix (lib/urls.js, withPrefix of lib/site.js).
// Run: npm test -w @hostelgames/core
import assert from "node:assert/strict";
import { test } from "node:test";
import { prefixUrl } from "../lib/urls.js";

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

test("query and fragment stay as written, an empty address stays empty", () => {
  assert.equal(prefixUrl("/share/?u=https://hostelgames.com/de/", P), "/hostelgames/jule/share/?u=https://hostelgames.com/de/");
  assert.equal(prefixUrl("/de/#a//b", P), "/hostelgames/jule/de/#a//b");
  assert.equal(prefixUrl("/?x=1", P), "/hostelgames/jule/?x=1");
  assert.equal(prefixUrl("./a/../b?x=//y", P), "b?x=//y");
  assert.equal(prefixUrl("", P), "");
});
