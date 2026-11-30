// R10: identify leaking listener handlers via inline script tags added per visit
import { chromium } from "@playwright/test";
import fs from "node:fs";
const BASE = "http://127.0.0.1:4390";

async function inlineScripts(page) {
  return await page.evaluate(() => Array.from(document.querySelectorAll("script:not([src])")).map(s => (s.textContent || "").replace(/\s+/g, " ").trim().slice(0, 150)));
}

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();
await page.goto(BASE + "/", { waitUntil: "networkidle" });
const homeScripts = await inlineScripts(page);
await page.click('a[href*="/archive/"]'); await page.waitForTimeout(1200);
const archiveScripts = await inlineScripts(page);
const homeSet = new Set(homeScripts);
const added = archiveScripts.filter(s => !homeSet.has(s));
console.log("scripts on home:", homeScripts.length, "on archive:", archiveScripts.length, "added:", added.length);
fs.writeFileSync("/tmp/r10-src/.r10-poc/inline-scripts.json", JSON.stringify({ home: homeScripts, archive: archiveScripts, added }, null, 2));
console.log(added.map(s => s.slice(0, 110)).join("\n---\n"));
await browser.close();
