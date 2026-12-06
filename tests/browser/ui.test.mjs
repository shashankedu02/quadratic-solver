// Real-browser UI checks. BROWSER=chromium|firefox|webkit picks the engine (default chromium; CHROME_PATH optional).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { dirname, extname, join, normalize } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const pw = createRequire(import.meta.url)("playwright");
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webmanifest": "application/manifest+json", ".png": "image/png" };
let server, base, browser;

before(async () => {
  server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "");
    try {
      const body = await readFile(join(root, path.endsWith("/") ? join(path, "index.html") : path));
      res.writeHead(200, { "content-type": TYPES[extname(path)] ?? "text/html" });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  base = `http://localhost:${server.address().port}/`;
  const engine = process.env.BROWSER ?? "chromium";
  browser = await pw[engine].launch(engine === "chromium" ? { executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] } : {});
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function open(query) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(base + query);
  await page.waitForSelector("#roots");
  return { page, errors };
}

test("typing coefficients updates roots, vertex and the exact line", async () => {
  const { page, errors } = await open("");
  await page.fill("#a", "1");
  await page.fill("#b", "-5");
  await page.fill("#c", "3");
  assert.match(await page.locator("#roots-exact").innerText(), /√13/);
  assert.match(await page.locator("#vertex").innerText(), /2\.5/);
  assert.deepEqual(errors, []);
  await page.close();
});

test("bad input shows an error and does not break the page", async () => {
  const { page, errors } = await open("");
  for (const bad of ["abc", "", "1e999", "1,5", "<img src=x onerror=alert(1)>"]) {
    await page.fill("#b", bad);
    assert.ok((await page.locator("#input-error").innerText()).length > 0, bad);
  }
  await page.fill("#a", "0");
  assert.match(await page.locator("#input-error").innerText(), /a/i);
  assert.equal(await page.locator("img[src=x]").count(), 0, "markup typed into a field must never become an element");
  assert.deepEqual(errors, []);
  await page.close();
});

test("hostile and extreme links fall back safely and never throw", async () => {
  for (const q of ["?a=1&b=1e200&c=1", "?a=0&b=1&c=1", "?a=abc", "?a=1&b=%3Cscript%3E&c=1", "?a=1e308&b=1e308&c=-1e308", "?a=5e-324&b=1&c=1", "?" + "a=1&".repeat(500)]) {
    const { page, errors } = await open(q);
    assert.ok((await page.locator("#roots").innerText()).length > 0, q.slice(0, 40));
    assert.deepEqual(errors, [], q.slice(0, 40));
    await page.close();
  }
});

test("1e200 link shows both real roots, not a wrong repeated root", async () => {
  const { page } = await open("?a=1&b=1e200&c=1");
  const text = await page.locator("#roots").innerText();
  assert.match(text, /10²⁰⁰/);
  assert.doesNotMatch(await page.locator("#roots-note").innerText(), /repeated/i);
  await page.close();
});

test("keyboard: arrow keys in the field step the value; graph accepts arrows without errors", async () => {
  const { page, errors } = await open("?a=1&b=-5&c=6");
  await page.focus("#c");
  await page.keyboard.press("ArrowUp");
  assert.equal(await page.inputValue("#c"), "7");
  await page.focus("#graph");
  for (const k of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Shift+ArrowUp", "F"]) await page.keyboard.press(k);
  assert.deepEqual(errors, []);
  await page.close();
});

test("the page has no horizontal scroll at 320px and exposes labelled controls", async () => {
  const page = await browser.newPage({ viewport: { width: 320, height: 640 } });
  await page.goto(base);
  await page.waitForSelector("#roots");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), "horizontal overflow");
  const unlabelled = await page.evaluate(() => [...document.querySelectorAll("input, button, canvas")].filter((el) => !(el.labels?.length || el.getAttribute("aria-label") || el.textContent.trim() || el.getAttribute("aria-labelledby"))).map((el) => el.outerHTML.slice(0, 80)));
  assert.deepEqual(unlabelled, []);
  await page.close();
});
