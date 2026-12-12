import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
const require = createRequire(resolve("package.json"));
const { chromium } = require("@playwright/test");
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  await page.route("**/*", route => route.request().url().startsWith("http://127.0.0.1:4367/") ? route.continue() : route.abort());
  await page.goto("http://127.0.0.1:4367/blog/", {waitUntil:"networkidle"});
  await page.evaluate(() => window.__loadPagefind());
  const urls = await page.evaluate(async () => {
    const matches = await window.pagefind.search("Welcome");
    return Promise.all(matches.results.map(async match => (await match.data()).url));
  });
  assert.ok(urls.includes("/blog/posts/hello/"), JSON.stringify(urls));
  console.log("Pagefind search Welcome:", JSON.stringify(urls));
} finally {
  await browser.close();
}
