// Budgets, so the app stays small and fast. They are generous guards against accidental growth, not records.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { solve } from "../src/quadratic.js";
import { teach } from "../src/teach.js";

const files = ["index.html", "styles.css", ...readdirSync("src").map((f) => `src/${f}`)];

test("shipped code (html + css + js) stays under 120 KB raw and 40 KB gzipped, with no dependencies", () => {
  const raw = files.map((f) => readFileSync(f));
  const total = raw.reduce((n, b) => n + b.length, 0);
  const gz = gzipSync(Buffer.concat(raw)).length;
  console.log(`# shipped: ${total} bytes raw, ${gz} gzipped`);
  assert.ok(total < 120_000, `raw ${total}`);
  assert.ok(gz < 40_000, `gzip ${gz}`);
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  assert.equal(pkg.dependencies, undefined);
});

test("no external requests are made by the page (no http(s) URLs in html, css or src)", () => {
  for (const f of files) {
    const text = readFileSync(f, "utf8");
    const hits = [...text.matchAll(/https?:\/\/[^\s"')]+/g)].map((m) => m[0]).filter((u) => !/w3\.org|github\.com\/shashankedu02\/quadratic-solver/.test(u)) /* the GitHub link is an <a>, not a request */;
    assert.deepEqual(hits, [], f);
  }
});

test("solve is fast: 200,000 solves under 400 ms; teach 2,000 lessons under 1.5 s (typical CI machine ~10x slower than budget)", () => {
  let t = performance.now();
  for (let i = 0; i < 200_000; i++) solve(1 + (i % 7), -(i % 13), (i % 5) - 2);
  const solveMs = performance.now() - t;
  t = performance.now();
  for (let i = 0; i < 2_000; i++) teach(1 + (i % 5), -(i % 11), (i % 7) - 3);
  const teachMs = performance.now() - t;
  console.log(`# 200k solves ${solveMs.toFixed(0)} ms, 2k lessons ${teachMs.toFixed(0)} ms`);
  assert.ok(solveMs < 400, `${solveMs}`);
  assert.ok(teachMs < 1500, `${teachMs}`);
});

test("the page carries a strict Content-Security-Policy: own scripts only, no eval, no plugins, no outside connections", () => {
  const html = readFileSync("index.html", "utf8");
  const policy = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1] ?? "";
  assert.match(policy, /script-src 'self'(;|$)/);
  assert.match(policy, /connect-src 'self'/);
  assert.match(policy, /object-src 'none'/);
  assert.doesNotMatch(policy, /unsafe-eval|script-src[^;]*unsafe-inline|\*/);
  assert.doesNotMatch(html, /<script(?![^>]*\ssrc=)[^>]*>/, "no inline scripts");
});
