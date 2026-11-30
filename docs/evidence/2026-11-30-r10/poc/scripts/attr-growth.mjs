// R10 attribution probe: per-visit growth of document-level listeners
import { chromium } from "@playwright/test";
import fs from "node:fs";
const BASE = "http://127.0.0.1:4390";

async function countDoc(page) {
  const session = await page.context().newCDPSession(page);
  const { result } = await session.send("Runtime.evaluate", { expression: "document" });
  const { listeners } = await session.send("DOMDebugger.getEventListeners", { objectId: result.objectId });
  await session.detach();
  const byType = {};
  for (const l of listeners) byType[l.type] = (byType[l.type] || 0) + 1;
  return byType;
}

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext();
const page = await ctx.newPage();
const seq = [];
await page.goto(BASE + "/", { waitUntil: "networkidle" });
seq.push({ at: "home-initial", counts: await countDoc(page) });
await page.click('a[href*="/archive/"]'); await page.waitForTimeout(1200);
seq.push({ at: "archive (after 1 swup visit)", counts: await countDoc(page) });
await page.goBack(); await page.waitForTimeout(1200);
seq.push({ at: "home (after popstate visit)", counts: await countDoc(page) });
await page.click('a[href*="/archive/"]'); await page.waitForTimeout(1200);
seq.push({ at: "archive 2", counts: await countDoc(page) });

// diff consecutive
for (let i = 1; i < seq.length; i++) {
  const prev = seq[i-1].counts, cur = seq[i].counts;
  const delta = {};
  for (const t of new Set([...Object.keys(prev), ...Object.keys(cur)])) {
    const d = (cur[t] || 0) - (prev[t] || 0);
    if (d !== 0) delta[t] = `${prev[t] || 0}→${cur[t]}`;
  }
  console.log(seq[i].at, JSON.stringify(delta));
}
fs.writeFileSync("/tmp/r10-src/.r10-poc/attr-growth.json", JSON.stringify(seq, null, 2));

// theme toggle probe with correct selector
await page.goto(BASE + "/", { waitUntil: "networkidle" });
const dark0 = await page.evaluate(() => document.documentElement.classList.contains("dark"));
await page.click("#scheme-switch");
await page.waitForTimeout(400);
const dark1 = await page.evaluate(() => ({ dark: document.documentElement.classList.contains("dark"), theme: localStorage.getItem("theme") }));
await page.click('a[href*="/archive/"]'); await page.waitForTimeout(1000);
const dark2 = await page.evaluate(() => ({ dark: document.documentElement.classList.contains("dark"), theme: localStorage.getItem("theme") }));
console.log("theme:", JSON.stringify({ dark0, after_click: dark1, after_nav: dark2 }));
fs.appendFileSync("/tmp/r10-src/.r10-poc/attr-growth.json", "\nTHEME=" + JSON.stringify({ dark0, after_click: dark1, after_nav: dark2 }));

// duplicate fetch check: preload-on-hover vs click
await page.goto(BASE + "/about/", { waitUntil: "networkidle" });
const reqs = [];
page.on("request", r => { if (r.url().includes("/archive/")) reqs.push(r.url()); });
await page.click('a[href*="/archive/"]'); await page.waitForTimeout(1500);
console.log("archive fetch count on click-after-hover:", reqs.length);
await browser.close();
