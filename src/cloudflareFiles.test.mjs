// Guards for the Cloudflare Pages files in public/: the security headers stay, no-index stays on the TEST hosts only, and nothing breaks
// Pages' automatic single-page-app routing (that needs NO top-level 404.html and no "/* /index.html 200" rule, which Pages flags as a loop).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const pub = (f) => new URL(`../public/${f}`, import.meta.url);

// _headers: unindented line = URL pattern, indented "Name: value" lines belong to it
function parse(text) {
  const rules = [];
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith("#")) continue;
    if (/^\s/.test(raw)) {
      const m = raw.trim().match(/^([A-Za-z0-9-]+):\s*(.+)$/);
      assert.ok(m && rules.length, `bad header line: ${raw.slice(0, 60)}`);
      rules[rules.length - 1].headers[m[1]] = m[2];
    } else rules.push({ pattern: raw.trim(), headers: {}, len: raw.length });
  }
  return rules;
}

test("_headers: valid shape and inside Cloudflare's limits (100 rules, 2000 characters a line)", () => {
  const text = fs.readFileSync(pub("_headers"), "utf8");
  const rules = parse(text);
  assert.ok(rules.length > 0 && rules.length <= 100);
  for (const line of text.split(/\r?\n/)) assert.ok(line.length <= 2000, line.slice(0, 50));
  for (const r of rules) assert.ok(r.pattern.startsWith("/") || r.pattern.startsWith("https://"), r.pattern); // absolute URLs must be https, no port
});

test("_headers: every host gets the security headers; the same ones vercel.json sends (minus the Vercel-only frame source)", () => {
  const all = parse(fs.readFileSync(pub("_headers"), "utf8")).find((r) => r.pattern === "/*");
  assert.ok(all);
  const vercel = JSON.parse(fs.readFileSync(new URL("../vercel.json", import.meta.url), "utf8")).headers[0].headers;
  for (const h of vercel) {
    const want = h.key === "Content-Security-Policy-Report-Only" ? h.value.replace(" https://vercel.live", "") : h.value;
    assert.equal(all.headers[h.key], want, h.key);
  }
  assert.match(all.headers["Content-Security-Policy-Report-Only"], /script-src 'self' https:\/\/accounts\.google\.com/);
});

test("_headers: no-index applies to the TEST host and *.pages.dev only; the official hosts and every other path stay indexable", () => {
  const rules = parse(fs.readFileSync(pub("_headers"), "utf8"));
  const noindex = rules.filter((r) => /noindex/i.test(r.headers["X-Robots-Tag"] || ""));
  assert.deepEqual(noindex.map((r) => r.pattern).sort(), ["https://:project.pages.dev/*", "https://:version.:project.pages.dev/*", "https://test.lotuscinema.online/*"]);
  assert.ok(!rules.find((r) => r.pattern === "/*").headers["X-Robots-Tag"], "noindex must never be under /*");
  for (const r of rules) assert.ok(!/(^|\/\/)(www\.)?lotuscinema\.online/.test(r.pattern), `official host named: ${r.pattern}`);
  assert.ok(!fs.existsSync(pub("robots.txt")), "a robots.txt would apply to every host, the official site included");
});

test("Pages single-page routing stays automatic: no top-level 404.html, no catch-all rewrite to index.html", () => {
  assert.ok(!fs.existsSync(pub("404.html")));
  assert.ok(!fs.existsSync(new URL("../404.html", import.meta.url)));
  if (fs.existsSync(pub("_redirects"))) assert.ok(!/^\s*\/\*\s+\/index\.html/m.test(fs.readFileSync(pub("_redirects"), "utf8")), "Pages ignores this rule as an infinite loop");
});
