import { chromium } from "@playwright/test";
const BASE = "http://127.0.0.1:4391";
const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext(); const page = await ctx.newPage();
async function counts() {
  const s = await page.context().newCDPSession(page);
  const { result } = await s.send("Runtime.evaluate", { expression: "document" });
  const { listeners } = await s.send("DOMDebugger.getEventListeners", { objectId: result.objectId });
  await s.detach();
  const m = {}; for (const l of listeners) m[l.type] = (m[l.type]||0)+1;
  return m;
}
await page.goto(BASE + "/", { waitUntil: "networkidle" });
console.log("home0 click:", (await counts()).click);
await page.click('a[href*="/archive/"]'); await page.waitForTimeout(1000);
console.log("archive1 click:", (await counts()).click);
await page.goBack(); await page.waitForTimeout(1000);
console.log("home1(back) click:", (await counts()).click);
await page.click('a[href*="/archive/"]'); await page.waitForTimeout(1000);
console.log("archive2 click:", (await counts()).click);
await page.goBack(); await page.waitForTimeout(1000);
console.log("home2(back) click:", (await counts()).click);
// fresh forward load of home (not back)
await page.click('a[href="/"]'); await page.waitForTimeout(1000);
console.log("home3(forward link) click:", (await counts()).click, "contentreplace:", (await counts())["swup:content:replace"]);
await browser.close();
