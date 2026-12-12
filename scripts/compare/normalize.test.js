// Tests for how the comparison normalises built files (scripts/compare/normalize.js).
// Run: node --test scripts/compare/normalize.test.js
import assert from "node:assert/strict";
import { test } from "node:test";
import { normalize } from "./normalize.js";

const html = (text, options) => normalize("page.html", Buffer.from(text), options);
const same = (a, b, options) => assert.equal(html(a, options), html(b, options));
const differ = (a, b, options) => assert.notEqual(html(a, options), html(b, options));

test("whitespace a browser does not show does not count", () => {
  same("<div>\n  <p>a</p>\n\n  <p>b</p>\n</div>", "<div><p>a</p><p>b</p></div>");
  same("<p>  one   two\n three </p>", "<p>one two three</p>");
  same("<table>\n<tr><td>1</td></tr>\n</table>\n<p>x</p>", "<table><tr><td>1</td></tr></table><p>x</p>");
  same('<svg viewBox="0 0 1 1">\n  <g>\n    <path d="M0 0"/>\n  </g>\n</svg>', '<svg viewBox="0 0 1 1"><g><path d="M0 0"/></g></svg>');
  same("<ul>\n<!-- items -->\n<li>a</li>\n</ul>", "<ul><!-- items --><li>a</li></ul>");
});

test("a space between inline elements or text counts", () => {
  differ("<p><a>x</a> <a>y</a></p>", "<p><a>x</a><a>y</a></p>");
  differ("<p>see <strong>this</strong></p>", "<p>see<strong>this</strong></p>");
  differ('<p><span>a</span> <svg width="1"></svg></p>', '<p><span>a</span><svg width="1"></svg></p>');
  // Several spaces or a line break are one space.
  same("<p><a>x</a>\n   <a>y</a></p>", "<p><a>x</a> <a>y</a></p>");
});

test("loose: also spaces between inline elements are dropped (to tell such files apart)", () => {
  same("<p><a>x</a> <a>y</a></p>", "<p><a>x</a><a>y</a></p>", { loose: true });
  differ("<p><a>x</a> <a>y</a></p>", "<p><a>x</a> <a>z</a></p>", { loose: true });
});

test("written as it is: pre, textarea, script, style", () => {
  differ("<pre>a  b</pre>", "<pre>a b</pre>");
  differ("<textarea>a\n b</textarea>", "<textarea>a b</textarea>");
  differ("<script>a  =  1</script>", "<script>a = 1</script>");
});

test("attribute order, quotes and asset versions do not count", () => {
  same('<a href="/x" class="b">x</a>', "<a class='b' href=\"/x\">x</a>");
  same('<link rel="stylesheet" href="/a.css?v=0123456789">', '<link rel="stylesheet" href="/a.css?v=abcdef0123">');
  differ('<a href="/x">x</a>', '<a href="/y">x</a>');
});
